#!/usr/bin/env bash
# Contrôle de démarrage sur un émulateur CI déjà prêt.
# Usage depuis la racine du dépôt : bash tests/mobile.sh chemin/vers/application.apk
set -euo pipefail

if [[ $# != 1 || ! -s "$1" ]]; then
    echo "Indiquez le chemin de l’APK signé." >&2
    exit 2
fi
apk="$1"
pkg=fr.angersloire.carte
out=verification
mkdir -p "$out"
remote="/data/local/tmp/alc-ui-$$.xml"
pid=""
since=""
valid_ui=0
recognized=0

fail() { echo "::error::$*" >&2; exit 1; }
process_id() {
    timeout 6 adb shell pidof -s "$pkg" 2>/dev/null | tr -d '\r\n' || true
}
focus() {
    timeout 10 adb shell dumpsys window 2>/dev/null |
        tr -d '\r' | grep -E 'mCurrentFocus=|mFocusedApp=' || true
}
capture() {
    timeout 12 adb exec-out screencap -p > "$out/accueil.png" || return 1
    python3 - "$out/accueil.png" <<'PY'
from pathlib import Path
import struct, sys
data = Path(sys.argv[1]).read_bytes()
if not data.startswith(b'\x89PNG\r\n\x1a\n') or data[-8:-4] != b'IEND':
    raise SystemExit("PNG incomplet")
w, h = struct.unpack(">II", data[16:24])
if min(w,h) < 100:
    raise SystemExit("Dimensions de capture invalides")
print(f"Capture Android {w} × {h}")
PY
}

finish() {
    status=$?
    trap - EXIT
    set +e
    timeout 6 adb shell rm "$remote" >/dev/null 2>&1
    if [[ -z "$since" ]]; then exit "$status"; fi
    focus > "$out/fenetre.txt"
    if [[ "$status" != 0 ]] && grep -Fq "$pkg/" "$out/fenetre.txt"; then
        capture || true
    fi
    # Fenêtre temporelle de cette exécution. Ne pas effacer le tampon logcat.
    if [[ "$pid" =~ ^[0-9]+$ ]]; then
        timeout 15 adb logcat -b main -b crash -t "$since" --pid="$pid" -v threadtime 'AtlasRender:I' '*:W' \
            > "$out/application.log" 2>> "$out/adb.log"
    fi
    # Le processus peut avoir disparu avant la première lecture de pidof.
    if ! timeout 15 adb logcat -b events -b system -b main -b crash -t "$since" -v threadtime \
        'am_crash:I' 'am_anr:I' 'ActivityManager:E' 'AndroidRuntime:E' 'DEBUG:F' '*:S' \
        2>> "$out/adb.log" | python3 -c '
import re,sys
package=re.escape(sys.argv[1])
event=re.compile(r"(?:\bam_(?:crash|anr)\s*:\s*\[\d+,\d+,|Process:\s*|ANR in\s+|>>>\s*)"+package+r"(?=[,\s]|$)")
for line in sys.stdin:
    if event.search(line):
        print(line.rstrip())
' "$pkg" > "$out/incidents.log"; then
        echo "::error::Lecture de logcat impossible."
        status=1
    fi
    if [[ -s "$out/incidents.log" ]]; then
        echo "::error::Crash ou application sans réponse. Voir verification/incidents.log."
        status=1
    fi
    if [[ "$status" == 0 ]]; then
        echo "Application au premier plan, processus stable, aucun crash ou ANR détecté."
    fi
    exit "$status"
}
trap finish EXIT

timeout 20 adb wait-for-device
[[ "$(timeout 10 adb shell getprop sys.boot_completed | tr -d '\r')" == 1 ]] || fail "Émulateur en cours de démarrage."
timeout 240 adb install -r -t "$apk" 2>&1 | tee "$out/installation.log"
grep -q 'Success' "$out/installation.log" || fail "Échec de l’installation."
since=$(timeout 8 adb shell 'date "+%m-%d %H:%M:%S.000"' | tr -d '\r')
[[ -n "$since" ]] || fail "Horloge de l’émulateur inaccessible."
timeout 75 adb shell am start -W -n "$pkg/fr.angersloire.carte.MainActivity" 2>&1 | tee "$out/demarrage.log"
if grep -Eq 'Error:|Error type|Exception:|Status: timeout' "$out/demarrage.log"; then
    fail "Android n’a pas lancé MainActivity correctement."
fi

# Les animations et certains WebView rendent le premier relevé transitoirement vide.
# Chercher du contenu natif par texte ou description, sans exiger de canevas WebGL.
deadline=$((SECONDS + 95))
while (( SECONDS < deadline )); do
    current=$(process_id)
    if [[ "$current" =~ ^[0-9]+$ ]]; then
        if [[ -n "$pid" && "$current" != "$pid" ]]; then
            fail "Le processus a redémarré pendant le contrôle."
        fi
        pid="$current"
    else
        sleep 2
        continue
    fi
    if timeout 18 adb shell uiautomator dump "$remote" >> "$out/uiautomator.log" 2>&1 &&
       timeout 6 adb exec-out cat "$remote" > "$out/releve.tmp" 2>> "$out/adb.log"; then
        if python3 - "$pkg" "$out" <<'PY'
from pathlib import Path
import sys, unicodedata, xml.etree.ElementTree as ET
pkg, out = sys.argv[1], Path(sys.argv[2])
try:
    raw=(out/"releve.tmp").read_bytes()
    nodes=[n for n in ET.fromstring(raw).iter("node") if n.get("package")==pkg]
except ET.ParseError:
    raise SystemExit(2)
if not nodes:
    raise SystemExit(2)
(out/"accueil.xml").write_bytes(raw)
texts = " ".join(n.get(k,"") for n in nodes for k in ("text","content-desc"))
plain=unicodedata.normalize("NFKD",texts.lower()).encode("ascii","ignore").decode()
seen=[s for s in ("recherch","chercher","itineraire","explorer") if s in plain]
(out/"contenu.txt").write_text(f"{len(nodes)} éléments de {pkg}\nLibellés reconnus : {', '.join(seen)}\n", encoding="utf-8")
raise SystemExit(0 if seen else 1)
PY
        then
            recognized=1
            break
        else
            if [[ $? == 1 ]]; then valid_ui=1; fi
        fi
    fi
    sleep 2
done
# Seul le relevé de l’application est conservé comme pièce de contrôle.
if [[ -f "$out/releve.tmp" ]]; then unlink "$out/releve.tmp"; fi
[[ -n "$pid" ]] || fail "Processus de l’application introuvable."
if (( recognized == 0 )); then
    if (( valid_ui )); then
        fail "L’interface est accessible mais aucun libellé de la carte n’a été trouvé."
    fi
    echo "::warning::UIAutomator indisponible. Le contenu visuel doit être vérifié sur la capture."
    echo "Hiérarchie indisponible. Contrôle du processus et de la fenêtre uniquement." > "$out/contenu.txt"
fi
cat "$out/contenu.txt"
sleep 6
[[ "$(process_id)" == "$pid" ]] || fail "Le processus principal s’est arrêté ou a redémarré."
focus > "$out/fenetre.txt"
grep 'mCurrentFocus=' "$out/fenetre.txt" | grep -F "$pkg/" >/dev/null ||
    fail "L’application n’est plus au premier plan."
capture || fail "La capture du premier écran est invalide."
if [[ -f "$out/accueil.xml" ]]; then
    python3 - "$out/accueil.xml" <<'PY'
import sys,xml.etree.ElementTree as ET
nodes=ET.parse(sys.argv[1]).iter('node')
print('Contenu natif',[(n.get('text') or n.get('content-desc'))[:65] for n in nodes if n.get('text') or n.get('content-desc')][:22])
PY
fi

# Contrôler le contenu de la zone cartographique et le processus après les premiers rendus.
for i in 1 2 3; do
    sleep 7
    [[ "$(process_id)" == "$pid" ]] || fail "Le processus a changé après le premier rendu."
    focus | grep 'mCurrentFocus=' | grep -F "$pkg/" >/dev/null || fail "L’application a quitté le premier plan."
    capture
    if python3 - "$out/accueil.png" <<'PY'
from PIL import Image
import sys
a=Image.open(sys.argv[1]).convert('RGB')
w,h=a.size
img=a.crop((int(w*.05),int(h*.27),int(w*.78),int(h*.7)))
colors=sorted(img.getcolors(img.width*img.height),reverse=True)
print("Zone cartographique",len(colors),"couleurs",colors[:8])
if len(colors)<200 or colors[0][0]/(img.width*img.height)>.78:sys.exit(1)
PY
    then
        visible=1
    else
        visible=0
    fi
done
[[ "$visible" == 1 ]] || fail "La zone cartographique est restée vide."

# Le plan allégé donne aussi une image colorée. Contrôler le moteur détaillé
# après son délai de démarrage, puis mesurer l'effet de la rotation et du nord.
sleep 6
for action in droite nord; do
    timeout 22 adb shell uiautomator dump "$remote"
    timeout 6 adb exec-out cat "$remote" > "$out/$action.xml"
    xy=$(python3 - "$out/$action.xml" "$action" <<'PY'
import re,sys,xml.etree.ElementTree as ET
nodes=list(ET.parse(sys.argv[1]).iter("node"))
def label(n):return (n.get("content-desc","")+" "+n.get("text","")).lower()
for t in ("promenade","atlas complet"):
    assert any(t in label(n) for n in nodes), t+" introuvable"
query="tourner à droite" if sys.argv[2]=="droite" else "orienter au nord"
node=next(n for n in nodes if query in label(n))
x1,y1,x2,y2=map(int,re.findall(r'\d+',node.get("bounds")))
print((x1+x2)//2,(y1+y2)//2)
PY
    )
    adb shell input tap $xy
    sleep 6
    timeout 12 adb exec-out screencap -p > "$out/$action.png"
done
python3 - "$out" <<'PY'
from PIL import Image,ImageChops,ImageStat
from pathlib import Path
import sys
def zone(name):
    im=Image.open(Path(sys.argv[1])/(name+".png")).convert("RGB")
    w,h=im.size
    return im.crop((w//8,h//4,3*w//4,h*3//5))
def delta(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(zone(a),zone(b))).mean)/3
for a,b in [('accueil','droite'),('droite','nord')]:
    d=delta(a,b)
    print("Différence moyenne par canal",a,b,d)
    assert d>2., "La vue est restée immobile"
PY
