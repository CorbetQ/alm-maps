"""Crée le comparateur autonome à partir des PNG et mesures publiés par la CI."""
import base64
import json
from pathlib import Path
import math
folder=Path('versions/controles/Monplaisir')
def read(p):return json.loads(p.read_text())
def png(p):return 'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
def measures(pair,method,raw=None):
    if raw is not None:
        a=sorted(raw[method])
        return [raw[method+'_ms'],a[math.ceil(.95*len(a))-1]]
    return [pair[method]['mean_ms'],pair[method]['p95']]
zoom=read(folder/'atlas/zoom.json')
communes=read(folder/'survol/communes.json')
assert len(communes)==len(zoom['centres'])==29
for town,air in zip(zoom['centres'],communes):
    assert town['ville']==air['commune']
    town['survol']=air
scenes=[]
for name,title in [('iceparc','IceParc · jour'),('ralliement','Ralliement · nuit')]:
    p=folder/'promenade'/name
    c=read(p/'comparaison.json')
    scenes.append(dict(title=title,mode="Promenade",base='WebGL',before=png(p/'webgl.png'),
        after=png(p/'vulkan.png'),exact=c['rgb']['exact_pct'],a=measures(c,'webgl'),b=measures(c,'vulkan')))
p=folder/'survol'
for name,title in [('quai','Ronceray'),('chateau','Château d’Angers'),('ice','IceParc'),('nuit','Centre · nuit')]:
    c=next(x for x in read(p/'survol.json') if x['name']==name)
    scenes.append(dict(title=title,mode="Survol",base='JavaScript',before=png(p/(name+'.js.png')),
        after=png(p/(name+'.vk.png')),exact=100*(1-c['pixels']/(c['W']*c['H'])),
        a=measures(None,'js',c),b=measures(None,'vk',c)))
html="""<!DOCTYPE html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>Angers Loire Carte · Comparaison Vulkan</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#142f3e;background:#f2f6f5;font:16px/1.48 system-ui,sans-serif}
main{width:min(1120px,94%);margin:0 auto 2rem}header,section,nav,.legend{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
header{margin:1rem 0 1.4rem}h1{font-size:clamp(1.7rem,4vw,2.4rem);line-height:1.16;letter-spacing:-.04em;margin:.2rem 0}
h2{font-size:1.27rem;letter-spacing:-.02em;margin:.35rem 0 .65rem}
small{font-weight:750;color:#006458;letter-spacing:.085em}p{margin:.5rem 0}
button,select{font:inherit;font-weight:650;min-height:46px;color:inherit;background:white;border:1px solid #9aafab;padding:.52rem .9rem;border-radius:12px;cursor:pointer;max-width:100%}
button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #ba5300;outline-offset:3px}
section{align-items:flex-start}article,aside{background:white;border:1px solid #d5e2e0;border-radius:18px;padding:16px;min-width:0}article{flex:2.2 1 540px}aside{flex:1 1 275px;padding:1.25rem}
#picture{position:relative;overflow:hidden;border-radius:11px;margin:.65rem auto;max-width:100%;isolation:isolate;--pos:50%}
img{display:block;width:100%}#before{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
#rule{position:absolute;inset:0 auto 0 var(--pos);background:#fff;box-shadow:0 0 4px #062e35;width:3px;transform:translateX(-1px)}
#rule:after{content:'↔';color:white;background:#093844;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:3px 9px;border-radius:30px;font-size:21px;border:2px solid white}
input{display:block;margin:0 0 .4rem;width:100%;height:34px;accent-color:#00695e;cursor:ew-resize}
nav{gap:7px;justify-content:center}nav button{font-size:.9rem;flex:1 0 auto;padding:.6rem}button[aria-pressed=true]{background:#12384b;color:white;border-color:#12384b}
#diff{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
#msg{font-size:.92em}#toggle{width:100%;margin-top:12px}
#picture input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
.legend{font-size:.9rem;font-weight:750}.green{color:#00685b}
.track{height:12px;background:#e6eeed;margin:6px 0 1rem;border-radius:8px;overflow:hidden}.track div{height:100%;background:#445f78;border-radius:8px}#barB{background:#007a6c}
#ratio{font-size:1.38rem;line-height:1.3;font-weight:750;letter-spacing:-.025em}
#quality{font-size:1rem;color:#285060}hr{border:none;border-top:1px solid #d3dedc;margin:1.2rem 0}
footer,aside p{color:#425b66;font-size:.92rem}footer{margin-top:1.1rem}a{color:#00665b}
@media(max-width:600px){article{padding:10px}header{gap:10px}select{width:100%}nav button{font-size:.82rem;padding:.45rem}.legend{font-size:.85rem}}
@media(prefers-color-scheme:dark){body{background:#0b1c25;color:#effaf8}article,aside,button,select{background:#162e39;border-color:#546e76}small,.green,a{color:#76e5c4}footer,aside p,#quality{color:#c3dadc}.track{background:#324a52}.track div{background:#9bbbd6}#barB{background:#36bd97}button[aria-pressed=true]{background:#94e6d9;color:#102631}}
.communes{display:block;margin:1.2rem 0 0;padding:1.15rem}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px}
#chooseTown{display:block;margin-top:.7rem;width:100%}.communes p{max-width:66ch;font-size:.95rem}
#ctNew{background:#007a6c}#townGain{font-weight:680}
@media(prefers-color-scheme:dark){#ctNew{background:#36bd97}}
</style>
<main><header><div><small>ANGERS LOIRE CARTE · MONPLAISIR</small><h1>Comparer les rendus</h1></div>
<select id="choose" aria-label="Lieu et mode de vue"></select></header>
<section><article>
<div class="legend"><span id="left">Avant</span><span class="green">Après · Vulkan</span></div>
<div id="picture"><img id="after" alt=""><img id="before" alt=""><canvas id="diff" aria-hidden="true" hidden></canvas><div id="rule"></div><input id="drag" type="range" min="0" max="100" aria-hidden="true" tabindex="-1"></div>
<input id="split" type="range" value="50" aria-label="Part de l’image d’origine affichée">
<nav aria-label="Affichage"><button data-p="100">Avant</button><button data-p="50">Comparer</button><button data-p="0">Après</button></nav>
<button id="toggle" aria-pressed="false">Repérer les différences</button>
<p id="msg" role="status" hidden></p>
</article><aside aria-live="polite"><small id="kind"></small><h2 id="heading"></h2>
<p id="ratio"></p><p id="stat"></p>
<div class="legend"><span id="engine"></span><span id="tA"></span></div><div class="track"><div id="barA"></div></div>
<div class="legend"><span>Vulkan</span><span id="tB"></span></div><div class="track"><div id="barB"></div></div>
<p id="p95"></p><hr><h2>Fidélité visuelle</h2><p id="quality"></p><p id="note"></p>
<hr><small>CONDITIONS DU TEST</small>
<p>Rendu logiciel sur quatre processeurs logiques sous Linux avec SwiftShader. Les barres indiquent le temps de calcul. Une barre courte correspond à un rendu plus rapide.</p>
<p>Ces mesures excluent le transfert entre Android et la page locale. La fluidité sur ton téléphone peut différer.</p>
</aside></section>
<article class="communes">
<small>PLAN 2D · 29 COMMUNES</small>
<h2>Le premier zoom sur la carte</h2>
<div class="cols"><div>
<p>Quand le fond détaillé couvre encore l’écran, on peut éviter de redessiner un second fond sous la carte. Cette optimisation fonctionne aussi sans Vulkan.</p>
<label for="chooseTown"><b>Résultats au centre de la commune</b></label><select id="chooseTown"></select>
</div><div aria-live="polite">
<div class="legend"><span>Ancien calcul</span><span id="ctBefore"></span></div><div class="track"><div id="ctOld"></div></div>
<div class="legend"><span>Fond réutilisé</span><span id="ctAfter"></span></div><div class="track"><div id="ctNew"></div></div>
<p id="townGain"></p><p id="townNote"></p>
<hr><small>CONTRÔLE DU SURVOL 3D</small>
<p id="airTown"></p>
</div></div>
<hr><p>Médianes de rendu Canvas sous Chromium Linux. Cinq essais par méthode et par commune avec un zoom de 23 % et une légère rotation, lecture des pixels incluse. Ce test indépendant mesure le premier dessin du geste.</p>
</article>
<footer>Glisse le curseur ou utilise les flèches du clavier. Les vues avant et après ont le même cadrage. © contributeurs OpenStreetMap · IGN · Angers Loire Métropole · Angers Loire Carte.
<a href="https://github.com/CorbetQ/alm-maps/actions/runs/52346455514">Exécution des tests</a></footer>
</main><script>
const scenes=SCENES, $=s=>document.getElementById(s)
const n=(x,i=1)=>x.toLocaleString('fr-FR',{minimumFractionDigits:i,maximumFractionDigits:i})
const label=(s,t)=>$(s).textContent=t
let sequence=0
function reset(){
 ++sequence
 $('toggle').setAttribute('aria-pressed','false')
 $('diff').hidden=$('msg').hidden=true
 $('toggle').textContent='Repérer les différences'
}
function slide(v){
 reset()
 $('split').value=$('drag').value=v
 $('picture').style.setProperty('--pos',v+'%')
 $('rule').hidden=+v===0||+v===100
 for(const b of document.querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.p===+v)
}
function change(){
 const c=scenes[+$('choose').value],air=c.mode==='Survol',gain=(1-c.b[0]/c.a[0])*100
 label('heading',c.title);label('kind',c.mode.toUpperCase());label('engine',c.base)
 label('left','Avant · '+c.base)
 for(const k of ['before','after']){
  $(k).src=c[k];$(k).alt=c.title+' · '+(k==='before'?c.base:'Vulkan')
 }
 $('picture').style.maxWidth=air?'min(100%, 414px)':'100%'
 label('ratio',n(Math.abs(gain))+' % de temps en '+(gain>0?'moins':'plus'))
 label('stat',air?'Médiane sur 9 calculs de la même vue.':'Moyenne sur 48 positions de caméra.')
 const max=Math.max(c.a[0],c.b[0])
 for(const k of ['A','B']){
  let value=c[k.toLowerCase()][0];label('t'+k,n(value)+' ms');$('bar'+k).style.width=(100*value/max)+'%'
 }
 label('p95','95ᵉ centile · '+n(c.a[1])+' ms avant, '+n(c.b[1])+' ms après.')
 label('quality',n(c.exact,air?5:2)+' % des pixels identiques sur la vue affichée.')
 label('note',air?'Passe des bâtiments détaillés avant l’encrage, les arbres supplémentaires et les noms de rues. La sélection des bâtiments et les masques sont identiques.':'Comparaison de la première pose avec un anticrénelage ×4, à 720 × 450 pixels. Les textures et la géométrie sont communes aux deux moteurs.')
 slide(50)
}
scenes.forEach((s,i)=>$('choose').add(new Option(s.mode+' · '+s.title,i)))
for(const k of ['split','drag'])$(k).oninput=e=>slide(e.target.value)
for(const b of document.querySelectorAll('button'))b.onclick=()=>slide(b.dataset.p)
$('toggle').onclick=async()=>{
 if(!$('diff').hidden){slide(50);return}
 const a=$('before'),b=$('after'),seq=++sequence
 await Promise.all([a.decode(),b.decode()])
 if(seq!==sequence)return
 const d=$('diff'),w=d.width=a.naturalWidth,h=d.height=a.naturalHeight
 const ctx=d.getContext('2d',{willReadFrequently:true})
 function pixels(el){
  ctx.clearRect(0,0,w,h);ctx.drawImage(el,0,0)
  return ctx.getImageData(0,0,w,h)
 }
 const prev=pixels(a),data=pixels(b).data
 let count=0,worst=0
 const hits=[]
 for(let i=0;i<data.length;i+=4){
  const rgb=prev.data,err=Math.max(Math.abs(rgb[i]-data[i]),Math.abs(rgb[i+1]-data[i+1]),Math.abs(rgb[i+2]-data[i+2]))
  worst=Math.max(worst,err)
  if(err>0){
   count++
   if(hits.length<100)hits.push(i/4)
   rgb[i]=255;rgb[i+1]=err>12?63:208;rgb[i+2]=err>12?125:16
  }else{
   const grey=(rgb[i]*.3+rgb[i+1]*.6+rgb[i+2]*.1)*.43
   rgb[i]=grey;rgb[i+1]=grey+8;rgb[i+2]=grey+18
  }
  rgb[i+3]=255
 }
 ctx.putImageData(prev,0,0)
 if(count<=100){
  ctx.strokeStyle='#ffcf21';ctx.lineWidth=2
  for(const p of hits){ctx.beginPath();ctx.arc(p%w,Math.floor(p/w),8,0,Math.PI*2);ctx.stroke()}
 }
 $('toggle').setAttribute('aria-pressed','true')
 $('toggle').textContent='Revenir à la comparaison'
 $('rule').hidden=true
 for(const b of document.querySelectorAll('[data-p]'))b.setAttribute('aria-pressed','false')
 label('msg',count?n(count,0)+' pixel'+(count>1?'s':'')+' avec écart RVB sur '+n(w*h,0)+'. Maximum de '+worst+'/255. En jaune, écarts de 1 à 12. En rose, au-delà. Les cercles aident à localiser les points isolés.':'Les couleurs des deux images sont identiques.')
 $('msg').hidden=d.hidden=false
}
$('choose').onchange=change;change()
const zoom=ZOOMDATA
$('chooseTown').add(new Option('Ensemble des 29 centres','-1'))
zoom.centres.forEach((s,i)=>$('chooseTown').add(new Option(s.ville,i)))
function city(){
 const c=zoom.centres[+$('chooseTown').value]
 const group=c?[c]:zoom.centres
 const total=k=>group.reduce((sum,row)=>sum+row.survol[k],0)
 const count=group.reduce((sum,row)=>sum+row.survol.width*row.survol.height,0)
 const text=total('pixels')===0?'Couleurs identiques sur ':total('pixels')===1?'Un pixel différent sur ':n(total('pixels'),0)+' pixels différents sur '
 label('airTown',text+n(count,0)+' pour '+n(total('triangles'),0)+' triangles de détail. '+(total('selection')+total('masque')===0?'Sélection et masques identiques. ':'')+'Test séparé avec Vulkan Lavapipe et JavaScript.')
 const med=k=>c?[...c[k]].sort((a,b)=>a-b)[Math.floor(c[k].length/2)]:zoom[k].p50
 const a=med('before'),b=med('after')
 label('ctBefore',n(a)+' ms');label('ctAfter',n(b)+' ms')
 $('ctOld').style.width=100*a/Math.max(a,b)+'%'
 $('ctNew').style.width=100*b/Math.max(a,b)+'%'
 label('townGain',n(Math.abs(1-b/a)*100)+' % de temps en '+(a>=b?'moins':'plus'))
 label('townNote',c?'Sur le dernier essai, '+n(c.diff,0)+' pixels diffèrent sur '+n(c.w*c.h,0)+'.':
   'Sur les 145 mesures par méthode, le 95ᵉ centile passe de '+n(zoom.before.p95)+' à '+n(zoom.after.p95)+' ms.')
}
$('chooseTown').onchange=city;city()
</script></html>"""
(folder/'Comparateur.html').write_text(html.replace('ZOOMDATA',json.dumps(zoom,ensure_ascii=False)).replace('SCENES',json.dumps(scenes,separators=(',',':'),ensure_ascii=False)))
