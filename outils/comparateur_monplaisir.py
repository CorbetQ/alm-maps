"""Comparateur Android 15/16 autonome, à générer à la racine du dépôt."""
from pathlib import Path
import sys
import hashlib
import base64,json
d=Path('versions/controles/Monplaisir-3')
a=d/'android'
result=Path(sys.argv[1] if len(sys.argv)>1 else 'verification/Comparateur-Monplaisir.html')
result.parent.mkdir(parents=True,exist_ok=True)
shots=[['depart','Accueil'],['deplacement','Déplacement'],['plan','Plan'],['survol','Survol 3D'],['promenade','Promenade']]
def uri(path):return 'data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
imgs=[dict(t=label,vk=uri(a/'carte'/(name+'.png')),ref=uri(a/'reference'/(name+'.png')))for name,label in shots
      if all((a/m/(name+'.png')).is_file() for m in ['carte','reference'])]
if not imgs:
    raise RuntimeError('Aucune paire de captures Android disponible')
identite=json.loads((d/'calculs'/'identite.json').read_text())
linux=[]
for name,title in [('survol','Survol'),('geste2d','Plan'),('geste3d','Rotation'),('rue','Promenade')]:
    p=d/'linux'/(name+'.png')
    dig=hashlib.sha256(p.read_bytes()).hexdigest()
    assert identite[p.name]=={'alpha02':dig,'alpha03':dig}
    linux.append(dict(t=title,img=uri(p)))
bench=[]
for os in ['15','16']:
 for s in json.loads((a/(os+'.json')).read_text())['scenes']:
  gl,vk=s['webgl'],s['vulkan']
  channels=[gl,vk,vk['direct']]
  for entry in channels:
   frames=sorted(entry['temps_ms'])
   assert len(frames)==48 and frames[23]==entry['p50_ms'] and frames[45]==entry['p95_ms']
  bench.append(dict(os=os,n=s['nom'],w=gl['temps_ms'],v=vk['temps_ms'],d=vk['direct']['temps_ms']))
result.write_text('''<!doctype html><html lang="fr"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Angers Loire Carte · Monplaisir 03</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#122f40;background:#eff4ee;font:16px/1.48 system-ui,sans-serif}
main{width:min(1024px,95%);margin:24px auto}small{font-size:.77rem;letter-spacing:.11em;font-weight:780;color:#116354}
h1{font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.04;letter-spacing:-.04em;margin:10px 0 16px}
h2{font-size:1.2em;line-height:1.1;margin:.1em 0 1em}p{color:#395563;max-width:70ch}
button,select{min-height:44px;background:white;border-radius:12px;border:1px solid #839b97;color:inherit;font:inherit;font-weight:650;font-size:.94rem;padding:6px 11px;cursor:pointer}
button[aria-pressed=true]{color:white;background:#096453;border-color:#096453}button:hover{border-color:#102d41}
nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
section{background:white;border-radius:20px;padding:clamp(14px,2.4vw,25px)}
.grid{display:grid;grid-template-columns: minmax(0,1.12fr) minmax(0,1fr);gap:14px;align-items:start}
a{color:#006651}
figure{margin:0}img{width:100%;height:auto;border-radius:12px;display:block}
figcaption{font-size:.87rem;font-weight:700;margin-bottom:7px}.duo{display:grid;grid-template-columns:1fr 1fr;gap:8px}select{width:100%;margin-bottom:20px}
label{display:block;font-weight:650;margin-bottom:.3em}
#chart{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding-top:18px}
.b{grid-column:span 2;font-size:.92em;display:flex;align-items:baseline;justify-content:space-between;font-variant-numeric:tabular-nums}
.rail{height:12px;background:#edf1f0;border-radius:6px;grid-column:span 2;margin-bottom:13px}
.rail div{height:100%;border-radius:6px}aside{font-size:.95em;color:#395563;border-left:3px solid #008672;padding:.25em .8em;margin:20px 0 8px}footer{padding:18px 0;font-size:.81em;color:#3e5b61}
:focus-visible{outline:3px solid #c65017;outline-offset:3px}
@media(max-width:760px){.grid{grid-template-columns:1fr}}
</style>
<main><small>ANGERS LOIRE CARTE　　 MONPLAISIR 03</small><h1>La carte sur Android</h1>
<p>Deux parcours sur émulateur Android 15 et un banc de mesure sur Android 15 et 16. Ce fichier fonctionne hors ligne.</p>
<div class=grid><section><h2>Comparer les captures</h2><nav aria-label="Choisir la vue" id=vues></nav>
<div class=duo><figure><figcaption>Référence</figcaption><a id=avant target="_blank"><img id=i1></a></figure><figure><figcaption>Vulkan activé</figcaption><a id=apres target="_blank"><img id=i2></a></figure></div>
<p>Touchez une image pour l’agrandir. Les cadrages peuvent varier. Seules les étapes capturées dans les deux modes figurent ici. Le canal Vulkan peut revenir au moteur de secours.</p>
</section>
<section><h2>Temps par image</h2>
<label for=lieu>Scène de contrôle</label><select id=lieu></select>
<nav aria-label="Indicateur" id=percent></nav>
<div aria-live=polite id=chart></div><aside>Le temps le plus court est préférable. Le 95ᵉ centile donne le délai que respectent au moins 95 % des images mesurées.</aside>
<p>Les deux premières séries incluent la lecture complète des pixels. La sortie directe s’arrête à la mise à jour de la texture Android. Ces délais ne mesurent pas la cadence de l’écran.</p>
<p>Chaque série compte 48 poses de 720 × 450 pixels, avec anticrénelage 4×. Les mesures proviennent du rendu logiciel SwiftShader.</p>
</section></div>
<section style="margin-top:14px"><div class=grid>
<div><small>CONTRÔLE SUR ORDINATEUR</small><h2 style="margin-top:12px">Avant et après le portage</h2>
<p>Les quatre captures du parcours sous Chromium et Linux sont identiques entre les versions alpha02 et alpha03. Voici l’image commune aux deux versions, vérifiée par son empreinte SHA-256.</p>
<nav id=host aria-label="Choisir la scène sous Linux"></nav><p>Le contrôle porte sur ces quatre cadrages. L’écart entre WebGL et Vulkan sur Android est mesuré séparément, sur cinq poses par scène.</p>
</div><figure><img id=ordinateur style="max-height:490px;object-fit:contain"></figure></div></section>
<dialog id=zoom style="padding:10px;border:none;border-radius:15px;max-width:96vw"><button id=close>Fermer</button><img id=large style="max-height:80vh;width:auto;max-width:87vw;margin-top:8px;object-fit:contain"></dialog>
<footer>ALM · © OpenStreetMap · IGN · BD TOPO · LiDAR HD · BD ORTHO　·　<a href="https://github.com/CorbetQ/alm-maps/tree/developpement/vulkan/versions/controles/Monplaisir-3">Méthode et résultats</a></footer>
</main><script>
const linux='''+json.dumps(linux,ensure_ascii=False)+'''\nconst shots='''+json.dumps(imgs,ensure_ascii=False)+''',bench='''+json.dumps(bench,ensure_ascii=False)+'''
const $=id=>document.getElementById(id)
function group(id,items,callback){
 const parent=$(id)
 items.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>{
  for(const x of parent.children)x.setAttribute('aria-pressed',String(x===b))
  callback(i)
 };parent.append(b)})
 parent.firstChild.click()
}
group('host',linux.map(x=>x.t),i=>{
 $('ordinateur').src=linux[i].img;$('ordinateur').alt='Vue Linux · '+linux[i].t
})
group('vues',shots.map(x=>x.t),i=>{
 for(const [id,k,label] of [['i1','ref','Référence'],['i2','vk','Vulkan']]){
  const el=$(id);el.src=shots[i][k];el.alt=label+' · '+shots[i].t
  el.parentNode.href='#zoom';el.parentNode.onclick=e=>{e.preventDefault();$('large').src=el.src;$('large').alt=el.alt;$('zoom').showModal()}
 }
})
$('close').onclick=()=>$('zoom').close()
let q=23
bench.forEach((s,i)=>$('lieu').add(new Option('Android '+s.os+' · '+s.n,i)))
function draw(){
 const scene=bench[+$('lieu').value],entries=[['WebGL avec lecture','w','#416689'],['Vulkan avec lecture','v','#657886'],['Vulkan direct','d','#006b61']]
 const value=k=>scene[k].slice().sort((a,b)=>a-b)[q]
 const max=Math.max(...entries.map(e=>value(e[1])))
 $('chart').innerHTML=entries.map(([label,k,c])=>'<div class=b>'+label+'<b>'+value(k).toLocaleString('fr-FR')+' ms</b></div><div class=rail><div style="background:'+c+';width:'+value(k)*100/max+'%"></div></div>').join('')
}
$('lieu').onchange=draw
group('percent',['Médiane','95ᵉ centile'],k=>{q=k?45:23;draw()})
</script></html>''')
