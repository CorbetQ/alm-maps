"""Comparateur autonome Monplaisir 3.5.0. Dépendance de génération : Pillow.

python3 outils/comparateur35.py comparateur.html [--statistiques linux.json]
"""
import argparse
import base64
import hashlib
import io
import json
import math
from pathlib import Path

from PIL import Image, ImageChops


CONTROLES = Path(__file__).resolve().parents[1] / "versions" / "controles"
LINUX = (("survol", "Survol"), ("geste2d", "Plan"),
         ("geste3d", "Rotation 3D"), ("rue", "Promenade"))
ANDROID = (("depart", "Accueil"), ("deplacement", "Déplacement"),
           ("plan", "Plan"), ("survol", "Survol 3D"), ("promenade", "Promenade"))


def pixels(left, right):
    """Compare les échantillons RGBA 8 bits sans recadrage ni interpolation."""
    with Image.open(left) as a, Image.open(right) as b:
        if a.size != b.size:
            return dict(dimensions=[a.size, b.size]), None
        delta = ImageChops.difference(a.convert("RGBA"), b.convert("RGBA"))
    r, g, b, alpha = delta.split()
    maximum = ImageChops.lighter(ImageChops.lighter(r, g), ImageChops.lighter(b, alpha))
    hist = maximum.histogram()
    total = sum(hist)
    changed = total - hist[0]
    error = sum(i * n for band in [r, g, b] for i, n in enumerate(band.histogram()))
    stats = dict(largeur=delta.width, hauteur=delta.height, pixels=total,
                 differents_rgba=changed, ecart_sup_12=sum(hist[13:]),
                 ecart_max=max(i for i, n in enumerate(hist) if n), mae_rgb=error / (total * 3))
    if not changed:
        return stats, None
    # Carte de mesure à trois classes, distincte des captures originales.
    mask = maximum.point([0] + [1] * 12 + [2] * 243)
    mask.putpalette([14, 37, 54, 91, 214, 208, 255, 164, 64])
    output = io.BytesIO()
    mask.save(output, "PNG", bits=2)
    return stats, output.getvalue()


def series(channel, count):
    times = sorted(channel["temps_ms"])
    if count <= 0 or len(times) != count or not all(math.isfinite(x) and x > 0 for x in times):
        raise ValueError("Échantillons de durée invalides")
    values = [times[math.ceil(count * p / 100) - 1] for p in (50, 95)]
    if values != [channel["p50_ms"], channel["p95_ms"]]:
        raise ValueError("Centiles incohérents avec les durées brutes")
    return values


def measures(folder, trial):
    for os in ["15", "16"]:
        path = folder / (os + ".json")
        if not path.is_file():
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("schema") != "alm.promenade.v1" or data.get("etat") != "termine":
            raise ValueError(f"{path} – banc absent ou incomplet")
        device = data["appareil"]
        if str(device["android"]) != os or (not trial and device["version"] != "3.5.0"):
            raise ValueError(f"{path} – appareil ou version inattendus")
        count = data["poses"]
        for scene in data["scenes"]:
            gl, vk = scene["webgl"], scene["vulkan"]
            channels = [series(gl, count), series(vk, count)]
            direct = vk.get("direct")
            texture = None
            if direct and "erreur" not in direct:
                channels.append(series(direct, count))
                poses = direct["par_pose"]
                if not poses or [p["pose"] for p in poses] != data["poses_controle"]:
                    raise ValueError(f"{path} – contrôle de sortie directe invalide")
                texture = sum(p["identiques_pct"] for p in poses) / len(poses)
            q = scene["qualite"]
            if ([x["pose"] for x in q["par_pose"]] != data["poses_controle"]
                    or not 0 <= q["mae_rgb"] <= 255 or not 0 <= q["identiques_pct"] <= 100
                    or not 0 <= q["ecart_sup_12_pct"] <= 100):
                raise ValueError(f"{path} – contrôle RVB invalide")
            yield dict(os=os, scene=scene["nom"], device=device, gl=gl["rendu"],
                       msaa=[gl["msaa"], vk["msaa"]], poses=count, bars=channels,
                       comparable=scene["comparable"] and gl["msaa"] == vk["msaa"],
                       width=data["largeur"], height=data["hauteur"], warmup=data["prechauffage"],
                       controls=len(q["par_pose"]), mae=q["mae_rgb"], same=q["identiques_pct"],
                       over=q["ecart_sup_12_pct"], texture=texture)


def collect(directory, baseline, trial):
    images = {}
    stats = {}

    def add(data):
        key = hashlib.sha256(data).hexdigest()
        if key not in images:
            images[key] = "data:image/png;base64," + base64.b64encode(data).decode("ascii")
        return key

    android = directory / "android"
    groups = []
    for system, steps, before, after in [
        ("Linux", LINUX, baseline, directory / "linux"),
        ("Android 15", ANDROID, android / "reference", android / "carte")
    ]:
        pairs = []
        for name, label in steps:
            filename = name + ".png"
            left, right = before / filename, after / filename
            if not (left.is_file() and right.is_file()):
                continue
            pair = dict(label=label, left=add(left.read_bytes()), right=add(right.read_bytes()))
            if system == "Linux":
                metrics, mask = pixels(left, right)
                stats[filename] = pair["stats"] = metrics
                if mask:
                    pair["mask"] = add(mask)
            pairs.append(pair)
        if pairs:
            groups.append(dict(name=system, pairs=pairs))
    bench = list(measures(android, trial))
    if not groups and not bench:
        raise ValueError(f"Aucune paire de captures ni mesure exploitable dans {directory}")
    return dict(trial=trial, images=images, groups=groups, bench=bench), stats


PAGE = r'''<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Comparer les rendus · Monplaisir 3.5.0 · Angers Loire Carte</title>
<style>
*{box-sizing:border-box} [hidden]{display:none!important}
:root{color-scheme:light dark;--paper:#f0f4f3;--card:#fff;--ink:#112d3b;--muted:#415e68;--line:#c8d6d4;--accent:#006754;--tint:#dff4e9;--bar:#4b6a9c;--vk:#864690;--direct:#087360}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main,header>div{max-width:1180px;margin:auto;padding:0 clamp(12px,3vw,34px)}
header{background:#102e3d;color:#fff}header>div{display:flex;align-items:center;gap:12px;padding-block:15px;flex-wrap:wrap}
header b{font-size:1.04rem;letter-spacing:-.02em}header span{margin-left:auto;color:#a6e6ce;font-weight:650;font-size:.94rem}
h1,h2,h3,p{margin:0}h1{font-size:clamp(1.7rem,4vw,2.4rem);line-height:1.15;letter-spacing:-.04em;margin:28px 0 8px}
h2{font-size:1.27rem;letter-spacing:-.025em}h3{font-size:1.03rem;margin-top:16px}
p,details,footer{font-size:.92rem;color:var(--muted)}p+p{margin-top:8px}a{color:var(--accent)}
.layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(330px,1fr);align-items:start;gap:18px;margin-top:20px}
section{min-width:0;background:var(--card);border-radius:20px;padding:clamp(13px,1.8vw,22px);box-shadow:0 3px 14px #102e3d0a}
section:only-child{grid-column:1/-1;width:min(740px,100%);margin:auto}
nav,.row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:12px 0}
.row{justify-content:space-between;margin:0}.row nav{margin:0}
button,select{cursor:pointer;min-height:44px;background:var(--card);color:var(--ink);font:650 .9rem/1.3 system-ui,sans-serif;border:1px solid var(--line);border-radius:12px;padding:6px 12px}
button:hover,select:hover{border-color:var(--accent)}button[aria-pressed=true]{color:white;background:#006752;border-color:#006752}
#mode button[aria-pressed=true],#metric button[aria-pressed=true]{color:var(--accent);border-color:var(--accent);background:var(--tint)}
label{display:block;color:var(--muted);font-size:.91rem;margin:14px 0 4px}select{width:100%;font-size:1rem}
:focus-visible{outline:3px solid #e27835;outline-offset:3px}
#frames{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
figure{margin:0}figcaption{text-align:center;font-size:.87rem;font-weight:700;margin-bottom:6px}
img{display:block;width:100%;height:auto;border-radius:12px}
.image{display:block;padding:0;cursor:zoom-in;border:none;width:100%}
#frames.mask,#frames.swipe{grid-template-columns:minmax(0,1fr);max-width:380px;margin:auto}
#frames.swipe{position:relative}#frames.swipe figure+figure{position:absolute;inset:0;clip-path:inset(0 0 0 var(--pos))}
.swipe:after{content:"";position:absolute;left:var(--pos);top:0;bottom:0;background:white;width:2px;box-shadow:0 0 3px #0009;pointer-events:none}
.swipe figcaption{display:none}#slider label{display:flex;justify-content:space-between;gap:8px;margin-bottom:0;font-weight:700}
input{display:block;cursor:ew-resize;accent-color:var(--accent);width:100%;height:44px;margin:0}
#legend{display:flex;flex-wrap:wrap;gap:12px;margin:10px 0;font-size:.87rem}
#legend i{display:inline-block;width:12px;height:12px;margin-right:5px;border-radius:3px}
#info{background:var(--paper);border-radius:12px;margin:12px 0;padding:12px;font-variant-numeric:tabular-nums}
#info b{display:block;margin-bottom:4px}#chart,.values{font-variant-numeric:tabular-nums}
.line,.values div{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:.94rem}
.track{background:var(--paper);height:12px;border-radius:9px;margin:6px 0 15px}
.track div{height:100%;border-radius:9px;background:var(--bar)}.track:nth-of-type(4) div{background:var(--vk)}.track:nth-of-type(6) div{background:var(--direct)}
.values{margin:8px 0}.values div{padding:9px 0;border-top:1px solid var(--line)}
#notice,#trial{font-weight:650;background:#ffedc5;color:#603900;border-radius:12px;padding:10px;margin:10px 0}
summary{cursor:pointer;font-weight:650;min-height:44px;padding:11px 0;color:var(--accent)}
details{overflow-wrap:anywhere}dialog{border:none;border-radius:16px;background:var(--card);color:inherit;max-width:98vw;max-height:96vh;padding:12px}
dialog::backdrop{background:#061f30bb}dialog .row{margin-bottom:10px;position:sticky;top:0;background:var(--card)}
dialog img{max-height:78vh;max-width:88vw;width:auto;object-fit:contain}
footer{padding:24px 0 36px}noscript{display:block;padding:20px}
@media(max-width:870px){.layout{grid-template-columns:1fr}section{width:min(710px,100%);margin:auto}header span{margin-left:0}button{padding-inline:10px}}
@media(prefers-color-scheme:dark){:root{--paper:#0e202d;--card:#173341;--ink:#eff9f9;--muted:#c0d3d9;--line:#526e78;--accent:#9ce3ce;--tint:#135142;--bar:#95bbe9;--vk:#dda7e6;--direct:#85d9be}button[aria-pressed=true]{background:#08745f;border-color:#8adcbd}}
</style></head>
<body>
<header><div><svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#087360"/>
<path d="M7 25V12l4-3 4 3v5a9 9 0 0 1 10 0v-5l4-3 4 3v13M7 25q4-3 8 0t9 0t9 0M7 31q4-3 8 0t9 0t9 0" fill="none" stroke="#fff9d6" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>
<b>Angers Loire Carte</b><span>Monplaisir · 3.5.0</span></div></header>
<main><h1>Comparer les rendus</h1>
<p>Les captures et les mesures sont intégrées à cette page. Vous pouvez l’utiliser hors ligne.</p>
<noscript>Activez JavaScript dans votre navigateur pour explorer les résultats.</noscript>
<p id="trial" hidden>Essai du comparateur avec des données de substitution. Ces résultats ne concernent pas la version publiée.</p>
<div class="layout">
<section id="gallery" hidden>
<div class="row"><h2>Vues de contrôle</h2><nav id="system" aria-label="Plateforme"></nav></div>
<nav id="step" aria-label="Point de vue"></nav>
<nav id="mode" aria-label="Disposition"></nav>
<div id="slider" hidden><label for="cut"><span id="first"></span><span id="last"></span></label>
<input id="cut" type="range" min="0" max="100" value="50" aria-label="Part de la première image"></div>
<div id="frames"></div>
<div id="legend" hidden><span><i style="background:#0e2536"></i>Identique</span>
<span><i style="background:#5bd6d0"></i>Écart de 1 à 12</span><span><i style="background:#ffa440"></i>Plus de 12</span></div>
<div id="info" aria-live="polite"><b id="summary"></b><p id="description"></p></div>
<p id="scope"></p><p>Touchez une vue pour l’agrandir. Seules les étapes disponibles dans les deux séries sont présentées.</p>
</section>
<section id="speeds" hidden><h2>Temps par image</h2>
<label for="scene">Promenade sur Android</label><select id="scene"></select>
<nav id="metric" aria-label="Indicateur de durée"></nav>
<div aria-live="polite">
<p id="notice" hidden></p><div id="chart"></div>
<p id="protocol"></p>
<h3>Écarts entre WebGL et Vulkan</h3>
<div class="values"><div>Pixels identiques<b id="same"></b></div>
<div>Écart moyen RVB<b id="mae"></b></div><div>Écart supérieur à 12<b id="over"></b></div></div>
<p id="quality"></p><p id="texture"></p></div>
<details><summary>Appareil et méthode</summary>
<p id="device"></p><p id="driver"></p>
<p>Les deux premières séries incluent la lecture complète des pixels. La cadence de l’écran dépend aussi de la présentation des images.</p>
<p>La médiane correspond au délai atteint par au moins la moitié des images. Au 95ᵉ centile, au moins 95 % des images respectent le délai affiché. Une durée plus courte est préférable.</p>
</details>
</section></div>
<footer>ALM · © OpenStreetMap · IGN · BD TOPO · LiDAR HD · BD ORTHO　·　
<a href="https://github.com/CorbetQ/alm-maps/tree/v3.5.0/versions/controles/Monplaisir-35">Mesures sur GitHub</a></footer>
</main>
<dialog id="zoom" aria-labelledby="caption"><div class="row"><b id="caption"></b><button id="close">Fermer</button></div><img id="large" alt=""></dialog>
<script>
const {groups,bench,images,trial}=__DATA__;
const $=id=>document.getElementById(id)
const text=(id,t)=>$(id).textContent=t
const fmt=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:3})
function create(parent,tag,t,cls){
 const el=document.createElement(tag)
 if(t)el.textContent=t
 if(cls)el.className=cls
 parent.append(el)
 return el
}
function buttons(id,items,choose,selected=0){
 const box=$(id)
 box.replaceChildren()
 items.forEach((value,i)=>{
  const button=create(box,'button',value)
  button.onclick=()=>{
   for(const el of box.children)el.setAttribute('aria-pressed',el===button)
   choose(i)
  }
 })
 box.children[selected].click()
}
$('trial').hidden=!trial
$('close').onclick=()=>$('zoom').close()
function photo(key,label,view){
 const figure=create($('frames'),'figure')
 create(figure,'figcaption',label)
 const button=create(figure,'button','','image')
 const img=create(button,'img')
 img.src=images[key]
 img.alt=label+' · '+view
 button.setAttribute('aria-label','Agrandir · '+img.alt)
 button.onclick=()=>{
  text('caption',img.alt)
  $('large').src=img.src
  $('large').alt=img.alt
  $('zoom').showModal()
 }
}
$('cut').oninput=()=>{
 $('frames').style.setProperty('--pos',$('cut').value+'%')
 $('cut').setAttribute('aria-valuetext',$('cut').value+' % · '+$('first').textContent)
}
let preference=matchMedia('(max-width:560px)').matches?1:0
function gallery(g){
 const group=groups[g],linux=group.name==='Linux'
 const labels=linux?['3.1.0-alpha03','3.5.0']:['Référence','Vulkan demandé']
 text('first',labels[0])
 text('last',labels[1])
 text('scope',linux?'Linux · Comparaison des fichiers PNG décodés, sans redimensionnement. La carte des écarts indique la plus grande différence absolue sur les canaux rouge, vert, bleu et alpha de chaque pixel. Le résultat porte uniquement sur la vue choisie.':'Android 15 · Comparaison de deux parcours sur émulateur avec le canal Vulkan désactivé puis demandé. Un retour au moteur de secours est possible. Les résultats chronométrés proviennent d’un banc séparé.')
 buttons('step',group.pairs.map(x=>x.label),i=>{
  const pair=group.pairs[i],s=pair.stats
  const modes=['Côte à côte']
  if(!s?.dimensions)modes.push('Balayer')
  if(pair.mask)modes.push('Écarts')
  if(!linux){
   text('summary','Deux parcours de la version 3.5.0')
   text('description','Le cadrage et les éléments animés peuvent varier. Aucune mesure pixel à pixel sur ces captures.')
  }else if(s.dimensions){
   text('summary','Formats différents')
   text('description',s.dimensions.map(x=>x.join(' × ')).join(' et ')+' pixels. Comparaison visuelle uniquement.')
  }else{
   const n=s.differents_rgba
   const rate=n/s.pixels*100
   text('summary',n?fmt(n)+' sur '+fmt(s.pixels)+' pixels présentent un écart ('+(rate<.001?'< 0,001':fmt(rate))+' %)':'Les '+fmt(s.pixels)+' pixels sont identiques')
   text('description',s.largeur+' × '+s.hauteur+' px · Écart moyen RVB '+(s.mae_rgb>0&&s.mae_rgb<.001?'< 0,001':fmt(s.mae_rgb))+' sur 255 · Maximum RGBA '+s.ecart_max+' sur 255 · Au-delà de 12 pour '+fmt(s.ecart_sup_12)+' pixel'+(s.ecart_sup_12>1?'s':'')+'.')
  }
  buttons('mode',modes,k=>{
   if(k!==2)preference=k
   $('slider').hidden=k!==1
   $('legend').hidden=k!==2
   $('frames').className=['','swipe','mask'][k]
   $('frames').replaceChildren()
   if(k===2)photo(pair.mask,'Écarts par pixel',pair.label)
   else{
    photo(pair.left,labels[0],pair.label)
    photo(pair.right,labels[1],pair.label)
   }
   $('cut').oninput()
  },Math.min(preference,modes.length-1))
 })
}
if(groups.length){
 $('gallery').hidden=false
 buttons('system',groups.map(x=>x.name),gallery)
}
let percentile=0
function draw(){
 const s=bench[+$('scene').value],d=s.device
 const names=['WebGL avec lecture','Vulkan avec lecture','Vulkan direct']
 const values=s.bars.map(x=>x[percentile]),max=Math.max(...values)
 const chart=$('chart')
 chart.replaceChildren()
 values.forEach((v,i)=>{
  const line=create(chart,'div',names[i],'line')
  create(line,'b',fmt(v)+' ms')
  create(create(chart,'div','','track'),'div').style.width=100*v/max+'%'
 })
 $('notice').hidden=s.comparable
 text('notice','Les conditions de rendu ne sont pas équivalentes. Les durées ne permettent pas de classer les moteurs.')
 text('protocol',(d.emulateurDetecte?'Sur émulateur · ':'')+s.poses+' poses de '+s.width+' × '+s.height+' px après '+s.warmup+' images de préchauffage. Anticrénelage WebGL '+s.msaa[0]+'×, Vulkan '+s.msaa[1]+'×.'+(values.length===2?' Sortie directe indisponible.':' En mode direct, la mesure s’arrête à la mise à jour de la texture Android, sans relecture des pixels.'))
 text('same',fmt(s.same)+' %')
 text('mae',fmt(s.mae)+' / 255')
 text('over',fmt(s.over)+' %')
 text('quality','Moyennes sur '+s.controls+' poses après ajout du même ciel. Le seuil de 12 sur 255 s’applique à la plus grande différence entre les trois canaux de couleur.')
 $('texture').hidden=s.texture===null
 if(s.texture!==null)text('texture','Entre les deux sorties Vulkan, '+fmt(s.texture)+' % des pixels ont la même couleur en moyenne sur ces poses.')
 text('device',(d.emulateurDetecte?'Émulateur · ':'')+d.modele+' · Android '+s.os+' · '+d.abi+' · WebView '+d.webview+' · Application '+d.version)
 text('driver','WebGL · '+s.gl)
}
if(bench.length){
 $('speeds').hidden=false
 bench.forEach((s,i)=>$('scene').add(new Option('Android '+s.os+' · '+s.scene,i)))
 $('scene').onchange=draw
 buttons('metric',['Médiane','95ᵉ centile'],k=>{percentile=k;draw()})
}
</script></body></html>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sortie", type=Path, nargs="?",
                        default=Path("verification/Angers-Loire-Carte-3.5.0-Comparateur.html"))
    parser.add_argument("--dossier", type=Path, default=CONTROLES / "Monplaisir-35")
    parser.add_argument("--reference", type=Path, default=CONTROLES / "Monplaisir-3" / "linux")
    parser.add_argument("--statistiques", type=Path, help="Enregistrer les écarts Linux en JSON")
    parser.add_argument("--essai", action="store_true", help="Signaler explicitement des données de test")
    args = parser.parse_args()
    dataset, stats = collect(args.dossier, args.reference, args.essai)
    payload = json.dumps(dataset, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    args.sortie.parent.mkdir(parents=True, exist_ok=True)
    args.sortie.write_text(PAGE.replace("__DATA__", payload.replace("<", r"\u003c")), encoding="utf-8")
    if args.statistiques:
        args.statistiques.parent.mkdir(parents=True, exist_ok=True)
        args.statistiques.write_text(json.dumps(stats, indent=2) + "\n", encoding="utf-8")
    for group in dataset["groups"]:
        print(group["name"], len(group["pairs"]), "paires")
    print(len(dataset["bench"]), "scènes chronométrées")
    print(args.sortie, args.sortie.stat().st_size, "octets")


if __name__ == "__main__":
    main()
