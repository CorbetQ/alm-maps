"""RELEVES=/dossier/des/bandes python outils/troncons/comparateur.py après orthos.py et registre.py."""
from reseau import *
from PIL import Image
from io import BytesIO
from base64 import b64encode
import csv
def lire(name):
    with (DOC/(name+'.csv')).open()as f:return list(csv.DictReader(f))
photos=lire('photos')
obj=lire('implantations')
def image(k,q):
    b=BytesIO()
    Image.open(cache/(k+'.png')).save(b,format='WEBP',quality=q,method=3)
    return b64encode(b.getvalue()).decode()
def old(k,o):
    if o['action']!='pied':return []
    p=xy(float(o['longitude_avant']),float(o['latitude_avant']))
    l=segments[k]
    t=l.project(s.Point(p))
    x,y=np.subtract(p,l.interpolate(t).coords[0])
    v=np.subtract(l.interpolate(t+.5).coords[0],l.interpolate(max(0,t-.5)).coords[0])
    return [round(t,2),round((v[0]*y-v[1]*x)/np.linalg.norm(v),2)]
def lines(k,q):
    line=segments[k]
    return dict(n=' → '.join(names[k]),m=round(line.length,2),i=image(k,q),
     p=[[r['fichier'],r['url'],float(r['abscisse_m']),r['auteur'],r['date'],r['licence']]for r in photos if r['type']=='Panoramax'and r['segment']==k],
     a=[[float(r['abscisse_m']),float(r['decalage_droit_m']),r['objet'],r['variante'],r['action'],r['indice'],r['hauteur_m'],r['uid'],r['photo_proche'],r['distance_camera_m'],r['deplacement_m'],old(k,r),r['sur_mat']]for r in obj if r['segment']==k])
def build():
    for q in (88,81,77,67,55):
        dataset={k:lines(k,q)for k in segments}
        data=json.dumps([aliases,dataset],ensure_ascii=False,separators=(',',':'))
        print(q,len(data))
        if len(data)<9900000:
            (cache/'pages.json').write_text(data)
            return data
    raise ValueError('Images trop lourdes')
html="""<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Angers Loire Carte • Contrôle du tramway</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f2f6f5;color:#142e36;font:16px/1.45 system-ui,sans-serif}
main{max-width:1110px;margin:auto;padding:20px 14px}h1{font-size:clamp(24px,5vw,36px);line-height:1.15;letter-spacing:-.03em;margin:4px 0}
small,footer{font-size:14px;color:#405b62}b{color:#006458}section{border:1px solid #cfdfdc;border-radius:20px;background:white;padding:13px;margin:16px 0}
.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
button,select{min-height:44px;background:white;border:1px solid #aec5c4;border-radius:12px;padding:8px 11px;font:inherit;color:inherit;cursor:pointer;min-width:44px;max-width:100%}
button[aria-pressed=true]{color:white;background:#006458;border-color:#006458}
select{flex:1;min-width:235px;text-overflow:ellipsis}
:focus-visible{outline:3px solid #ed732e;outline-offset:2px}
#window{overflow:auto;max-height:62vh;border-radius:12px;margin:12px 0;background:#192d36;position:relative}
#band{position:relative;background:#192d36;margin:auto}
#air{position:absolute;inset:33px 0 0;width:100%;height:calc(100% - 61px)}
#rails{position:absolute;inset:33px 0 28px}
.tick,.camera{color:white;position:absolute;transform:translateX(-50%);font-size:12px;bottom:5px}
.camera{top:3px;bottom:auto;color:#142e36;background:#ddf0ec;text-decoration:none;padding:4px 8px;border-radius:8px}
.dot{position:absolute;padding:0;min-height:0;min-width:0;width:16px;height:16px;transform:translate(-50%,-50%);background:#152c38;border:3px solid #40f4fb;box-shadow:0 0 0 1.4px #071722;border-radius:2px}
.dot.lamp{border-radius:100%;border-color:#ff72d5}.dot.add{background:#40f4fb}.dot.lamp.add{background:#ff72d5}
.dot.chosen,.dot:focus-visible{outline:3px solid #fff;outline-offset:2px;z-index:4}
.dot.old{width:9px;height:9px;background:#ffe472;border-color:#ffe472;pointer-events:none}
#key{display:flex;flex-wrap:wrap;gap:7px 15px;font-size:14px}
#key .dot{display:inline-block;transform:none;position:relative;vertical-align:-2px;margin-right:5px}
a{color:#006155;text-underline-offset:3px}#card{padding:10px 0 0;overflow-wrap:anywhere}
#photos a{display:inline-block;border:1px solid #c6d9d4;padding:9px;border-radius:10px;margin-bottom:4px}
h2{font-size:18px;margin:16px 0 10px}p{margin:7px 0}#label{flex:1;text-align:center;font-weight:650}
@media(max-width:550px){#lines button{flex:1}select{flex-basis:100%}section{padding:10px}main{padding:14px 10px}}
</style>
<main><b>ANGERS LOIRE CARTE</b>
<h1>Le long du tramway</h1>
<small>42 interstations · 503 mâts · 666 lampes</small>
<section><div class="row" id="lines">
<button data-l="A">Ligne A</button><button data-l="B">Ligne B</button><button data-l="C">Ligne C</button>
<select aria-label="Interstation" id="stations"></select></div>
<p id="info"></p>
<div class="row"><button id="minus" aria-label="Dézoomer">−</button><span id="zoom">100 %</span><button id="plus" aria-label="Zoomer">+</button>
<button id="toggle" aria-pressed="true">Masquer les points</button></div>
<div class="row" style="margin-top:8px"><button id="before" aria-pressed="false">Avant</button><button id="after" aria-pressed="true">Après</button><small id="state">Implantations proposées</small></div>
<div tabindex="0" role="region" aria-label="Bande aérienne à faire défiler" id="window">
<div id="band"><img id="air" alt="Orthophotographie déroulée dans le sens du trajet"><div id="rails"></div></div></div>
<div id="key"><span><i class="dot"></i>Mât</span><span><i class="dot lamp"></i>Lampe</span>
<span><i class="dot add"></i>Ajout</span><span><i class="dot old"></i>Ancien pied</span></div>
<p><small>Faites défiler vers la droite. Le bas de la bande correspond au côté droit du trajet. Touchez un point ou utilisez les flèches pour comparer les positions.</small></p>
<div class="row"><button id="prev" aria-label="Objet précédent">←</button><span id="label"></span><button id="next" aria-label="Objet suivant">→</button></div>
<div id="card" aria-live="polite"></div></section>
<h2>Vues de rue · Panoramax</h2>
<div id="photos" class="row"></div>
<footer>Les liens ouvrent les photos en ligne. Certaines prises de vue montrent seulement les abords. Les positions et les formes restent estimées. Les distances sont mesurées depuis le départ du tronçon.
<p>© IGN, BD ORTHO et LiDAR HD sous Licence Ouverte 2.0. Bandes redressées de 42 m de large. © contributeurs OpenStreetMap, ODbL 1.0. Photographies Panoramax sous les licences indiquées à côté des liens.</p></footer></main>
<script>
const [aliases,data]=DATASET
const by=id=>document.getElementById(id)
const select=by('stations'),view=by('window'),band=by('band'),rails=by('rails')
let section,idx=0,zoom=1,markers=[],before=false
const link=(v,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+v[1]+'">'+label+'</a>'
const pct=v=>(v*100/section.m)+'%'
function choose(i,center=true){
 idx=(i+markers.length)%markers.length
 markers.forEach((v,j)=>v.classList.toggle('chosen',idx===j))
 const [x,y,kind,variant,action,why,h,id,file,dist,delta,old,shared]=section.a[idx]
 const pic=section.p.find(v=>v[0]===file)
 by('label').textContent=(idx+1)+' / '+markers.length+' · '+kind+' · '+x+' m'
 const desc={forme:'Silhouette retravaillée',réglage:'Réglage sur le pied existant',ajout:'Ajout estimé',pied:'Pied déplacé de '+delta+' m'}
 by('card').innerHTML='<b>'+desc[action]+'</b> · '+variant+(shared==='1'?' sur mât commun':'')+' · hauteur '+h+' m<br><small>'+why+' · réf. '+id+'</small><p>'+link(pic,'Vue de rue du tronçon ↗')+' · à '+dist+' m</p>'
 if(center){
  const [a,b]=before&&old.length?old:[x,y]
  view.scrollLeft=band.offsetWidth*a/section.m-view.clientWidth/2
  view.scrollTop=33+(band.offsetHeight-61)*(.5+b/42)-view.clientHeight/2
 }
}
function resize(){
 const start=(view.scrollLeft+view.clientWidth/2)/(band.offsetWidth||1)
 const top=(view.scrollTop+view.clientHeight/2)/(band.offsetHeight||1)
 band.style.width=(section.m*6*zoom)+'px'
 band.style.height=(252*zoom+61)+'px'
 view.scrollLeft=start*band.offsetWidth-view.clientWidth/2
 view.scrollTop=top*band.offsetHeight-view.clientHeight/2
 by('zoom').textContent=Math.round(zoom*100)+' %'
 by('minus').disabled=zoom<=.5
 by('plus').disabled=zoom>=3
}
function draw(){
 section=data[aliases[select.value]]
 by('info').textContent=section.n+' · '+Math.round(section.m)+' m · '+section.a.length+' objets'
 by('air').src='data:image/webp;base64,'+section.i
 band.querySelectorAll('a,span').forEach(v=>v.remove())
 rails.replaceChildren()
 resize()
 for(let n=25;n<section.m-5;n+=25){
  const tick=document.createElement('span')
  tick.className='tick';tick.style.left=pct(n);tick.textContent=n+' m';band.append(tick)
 }
 by('photos').innerHTML=section.p.map((p,i)=>{
  const a=document.createElement('a')
  a.className='camera';a.href=p[1];a.target='_blank';a.rel='noopener noreferrer';a.textContent='↗ '+(i+1)
  a.style.left='clamp(22px,'+pct(p[2])+',100% - 22px)'
  a.title='Photo de rue à '+p[2]+' m';band.append(a)
  return link(p,(i+1)+' · '+p[2]+' m · '+p[3]+' · '+p[4]+' · '+p[5]+' ↗')
 }).join('')
 function point(x,y,style,tag){
  const b=document.createElement(tag);b.className='dot '+style
  b.style.left='clamp(9px,'+pct(x)+',100% - 9px)'
  b.style.top=(50+y*100/42)+'%';rails.append(b);return b
 }
 markers=section.a.map(([x,y,type,v,state,w,h,id,file,d,delta,old,shared],i)=>{
  if(old.length)point(old[0],old[1],'old','i')
  const b=point(x,y,(type==='lampe'?'lamp ':'')+(state==='ajout'?'add':''),'button')
  b.title=type+' · '+v+' · '+x+' m';b.setAttribute('aria-label',b.title)
  if(shared==='1')b.style.width=b.style.height='10px'
  b.onclick=()=>choose(i,false);return b
 })
 compare(before)
 choose(0);view.scrollLeft=0
}
function compare(isOld){
 before=isOld
 by('before').setAttribute('aria-pressed',String(before))
 by('after').setAttribute('aria-pressed',String(!before))
 by('state').textContent=before?'Pieds existants, hors ajouts':'Implantations proposées'
 rails.querySelectorAll('.old').forEach(v=>v.hidden=before)
 markers.forEach((v,i)=>{
  const [x,y,t,k,act,w,h,id,file,d,delta,old]=section.a[i]
  v.hidden=before&&act==='ajout'
  const [a,b]=before&&old.length?old:[x,y]
  v.style.left='clamp(9px,'+pct(a)+',100% - 9px)'
  v.style.top=(50+b*100/42)+'%'
 })
}
by('before').onclick=()=>compare(true)
by('after').onclick=()=>compare(false)
function line(l){
 select.replaceChildren()
 for(const [k,v]of Object.entries(aliases))if(k[0]===l)select.add(new Option(k+' · '+data[v].n,k))
 document.querySelectorAll('[data-l]').forEach(v=>v.setAttribute('aria-pressed',String(v.dataset.l===l)))
 draw()
}
document.querySelectorAll('[data-l]').forEach(v=>v.onclick=()=>line(v.dataset.l))
by('prev').onclick=()=>choose(idx-1)
by('next').onclick=()=>choose(idx+1)
by('minus').onclick=()=>{zoom-=.5;resize()}
by('plus').onclick=()=>{zoom+=.5;resize()}
by('toggle').onclick=()=>{rails.hidden=!rails.hidden;by('toggle').textContent=rails.hidden?'Afficher les points':'Masquer les points';by('toggle').setAttribute('aria-pressed',String(!rails.hidden))}
select.onchange=draw
line('A')
</script></html>"""
def export(data):
    page=html.replace('DATASET',data.replace('<','\\u003c'))
    assert len(page.encode())<10000000
    (DOC/'comparateur.html').write_text(page)
if __name__=='__main__':export(build())
