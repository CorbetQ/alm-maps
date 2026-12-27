#!/usr/bin/env bash
# Ubuntu 24.04, Python 3.11+, curl. L'index Android est produit hors ligne après le téléchargement.
set -euo pipefail
export PYTHONUTF8=1
root=$(cd "$(dirname "$0")/.." && pwd)
data_dir="${DATA_DIR:-$root/.donnees}"
mkdir -p "$data_dir"
data_dir=$(cd "$data_dir" && pwd)
work=$(mktemp -d "$data_dir/irigo.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
output="$root/app/src/main/assets/irigo.bin"
cache="$data_dir/irigo.gtfs.zip"
source_url='https://chouette.enroute.mobi/api/v1/datas/Irigo/gtfs.zip'
mkdir -p "$(dirname "$output")"

# Les données sont lues en mémoire, aucun nom de fichier du ZIP n'est extrait sur disque.
prepare() {
    local src=$1
    python3 - "$src" "$work/source.zip" <<'PY' || return 1
import csv
import hashlib
import io
import sys
import zipfile
from pathlib import Path, PurePosixPath

src, target = map(Path, sys.argv[1:])
if not 0 < src.stat().st_size <= 100_000_000:
    sys.exit("Archive GTFS absente ou trop volumineuse.")
print("SHA-256 du flux GTFS reçu", hashlib.sha256(src.read_bytes()).hexdigest())
wanted = {"routes", "stops", "trips", "stop_times", "calendar", "calendar_dates", "shapes", "feed_info"}
contents = {}
with zipfile.ZipFile(src) as z:
    if sum(f.file_size for f in z.infolist()) > 512_000_000:
        sys.exit("Archive GTFS trop volumineuse après décompression.")
    for info in z.infolist():
        name = PurePosixPath(info.filename).name
        if name not in {k + ".txt" for k in wanted}:
            continue
        if name in contents:
            sys.exit("Table GTFS en double.")
        contents[name] = z.read(info)

for fname in ("routes.txt","stops.txt","trips.txt","stop_times.txt","feed_info.txt","shapes.txt"):
    if not contents.get(fname):
        sys.exit("Table GTFS manquante : " + fname)
if not (contents.get("calendar.txt") or contents.get("calendar_dates.txt")):
    sys.exit("Calendrier GTFS absent.")
contents.setdefault("calendar.txt", b"service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\n")
contents.setdefault("calendar_dates.txt", b"service_id,date,exception_type\n")
def rows(name):
    return csv.DictReader(io.StringIO(contents[name].decode("utf-8-sig"), newline=""))
trams = {r["route_id"] for r in rows("routes.txt") if r["route_type"] == "0"}
if not {"A", "B", "C"}.issubset(trams):
    sys.exit("Le flux ne contient pas les trois lignes de tramway Irigo attendues.")
with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=1) as z:
    for name in sorted(contents):
        z.writestr(name, contents[name])
PY
    python3 "$root/outils/irigo.py" "$work/source.zip" "$work/irigo.bin" || return 1
    python3 - "$src" "$work/irigo.bin" <<'PY' || return 1
import datetime, hashlib, struct, sys
from pathlib import Path
src, path = map(Path, sys.argv[1:])
data = path.read_bytes()
if not 10_000 < len(data) < 80_000_000:
    sys.exit("Taille de l’index Irigo anormale.")
magic, epoch, days, stops = struct.unpack_from(">IIHH", data)
if magic != 0x49524732 or not 8 <= days <= 365 or stops < 100:
    sys.exit("En-tête de l’index Irigo invalide.")
first = datetime.date(1970,1,1) + datetime.timedelta(days=epoch)
last = first + datetime.timedelta(days=days-1)
print(f"Horaires Irigo théoriques du {first} au {last} pour {stops} points d’arrêt.")
if not first <= datetime.date.today() <= last:
    print("::warning::La date de compilation est hors du calendrier Irigo. L’application affichera des exemples datés.")
if hashlib.sha256(src.read_bytes()).hexdigest() == "fc4d687d0b7911d4d5b51b27deef936df836c11cbe935401d95f0e8f29736585":
    if hashlib.sha256(data).hexdigest() != "7b41daf3d53222e52530e3703094a476d9492b0801d89e7babdc1eae729e745f":
        sys.exit("L’index ne correspond pas à la référence Irigo du 10 décembre 2026.")
PY
}

if [[ -n "${IRIGO_ZIP:-}" ]]; then
    echo "Lecture du flux Irigo fourni localement."
    prepare "$IRIGO_ZIP"
elif curl -fLsS --proto '=https' --proto-redir '=https' --max-redirs 5 \
        --retry 3 --retry-delay 4 --connect-timeout 20 --max-time 150 \
        --max-filesize 100000000 "$source_url" -o "$work/frais.zip" && prepare "$work/frais.zip"; then
    mv -f "$work/frais.zip" "$cache"
elif [[ -s "$cache" ]]; then
    echo "::warning::Le flux Irigo courant est indisponible ou incompatible. Utilisation du dernier GTFS en cache après vérification."
    prepare "$cache"
else
    echo "::error::Aucun GTFS Irigo valide. Réessayer ou fournir une archive officielle via IRIGO_ZIP." >&2
    exit 1
fi

install -m 0644 "$work/irigo.bin" "$output"
sha256sum "$output"
