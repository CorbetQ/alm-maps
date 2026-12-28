"""Crée un HTML autonome à partir de deux séries de vues, sans dépendance distante."""
from pathlib import Path
import base64, json,sys
D=Path(sys.argv[1])
root=Path(__file__).resolve().parents[2]
doc=root/'docs/bellebeille'
ref=json.load(open(root/'docs/observations/references.json'))
examples=[
 ('kopa','Stade Raymond-Kopa','Angers','Quatre tribunes distinctes, rangées de sièges et auvents.',''),
 ('lac','Stade Josette et Roger Mikulak','Angers · Lac de Maine','Couloirs de la piste, lignes de jeu et tribune orientée.',''),
 ('dome','Piscine Tournesol','Trélazé','Le bandeau vitré et les panneaux rayonnants distinguent le dôme du bâtiment attenant.',''),
 ('aqua','AquaVita','Angers','Huit couloirs, plots de départ et tracé sinueux des toboggans.',''),
 ('clinique','Clinique Saint-Léonard','Trélazé','Le modèle de surface permet de séparer cinq hauteurs de terrasses.',''),
 ('forum','Campus Saint-Serge','Angers','Huit niveaux mesurés. Les baies en retrait commencent sur la dalle inférieure.',''),
 ('baune2','Mairie déléguée de Bauné','Loire-Authion','L’horloge, les volets et le fronton sont reportés sur le corps haut.','035'),
 ('mairie','Mairie déléguée de Pruillé','Longuenée-en-Anjou','Sas vitré, fronton clair et aile basse.','041'),
 ('jumelles','Château de la Perrière','Avrillé','Lucarnes, grandes souches de cheminée et travées sur le parc.','057'),
 ('mines','Musée du Génie','Angers','Paroi courbe ocre et parement nervuré bleu nuit.','094'),
 ('menthe','Espace Menthe-Pastille','Avrillé','Vitrage et encadrements vert menthe documentés sur le parvis.','144'),
 ('sirops','Giffard Sirops','Saint-Léger-de-Linières','Adaptation illustrée du feuillage de la résille.','145'),
 ('ange','Siège de l’ADEME','Angers','Embrasure rouge, façade-rideau et cadre en métal.','156'),
 ('logistique','Plateforme Leroy Merlin','Saint-Léger-de-Linières','Bardage sombre et quais de livraison. Le nombre de portes reste approximatif.','204'),
 ('hyper','Hyper U','Avrillé','Nervures de la verrière et poteaux sur le parvis.','208'),
 ('market','Carrefour Market','Avrillé','Vitrage sur deux rangées, enseigne latérale et casquette grise.','228'),
 ('delibes','Parc André-Délibes','Verrières-en-Anjou','Platelage continu et garde-corps à trois lisses sur les deux bras de la passerelle.','106'),
 ('grelories','Étang des Grélories','Longuenée-en-Anjou','Pergola, haies et roseaux. La position des bancs est interprétée.','111')]
def photo(k,t):return 'data:image/jpeg;base64,'+base64.b64encode((D/t/(k+'.jpg')).read_bytes()).decode()
data=[]
for k,n,c,h,l in examples:
 r=next((x for x in ref.values() if x['fiche']==l),{})
 links=[(p['source'],p['url'])for p in r.get('photos',[])]
 if r:
  links.append(('Vue IGN',r['orthophotographie']['url']))
  c=r['commune']
 if not links:
  links=[('Dossier sportif' if k not in ('clinique','forum') else 'Dossier des toitures','https://github.com/CorbetQ/alm-maps/tree/v2.2.0/docs/'+('bellebeille' if k in ('clinique','forum')else 'sports'))]
 data.append((n,c,h,links,photo(k,'avant'),photo(k,'apres')))
page="""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Angers Loire Carte | Comparer les maquettes</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:18px 4%;max-width:1180px;background:#f7faf6;color:#122f34;font:100%/1.53 system-ui,sans-serif}
header,nav,.legend{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
header{color:#006458;font-weight:760;border-bottom:1px solid #bbd4cc;padding:.4em 0 .85em}
h1{font-size:clamp(1.6em,4vw,2.4em);margin:.42em 0 .2em;line-height:1.15}
nav{display:grid;grid-template-columns:52px 1fr 52px;margin:16px 0}
select,button{font:inherit;font-weight:650;min-width:0;width:100%;height:48px;color:inherit;background:#fff;border:1px solid #689088;border-radius:12px;padding:0 10px}
button{color:white;background:#006458;border:0;font-size:1.4em}button:hover{background:#003e36}
section{position:relative;overflow:hidden;border-radius:14px;cursor:col-resize;touch-action:pan-y;--split:40%}
img{display:block;width:100%;height:auto;user-select:none;pointer-events:none}
#left{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--split)) 0 0)}
i{position:absolute;top:0;bottom:0;left:var(--split);background:white;width:3px;box-shadow:0 0 3px #0029}
i:after{content:'↔';position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;font-size:1.25em;border-radius:28px;padding:4px 10px;color:#045950;font-weight:bold}
.legend{font-size:.92em;font-weight:700;margin:5px 0}
input{display:block;height:42px;width:100%;margin:0;accent-color:#006458}a{color:#005a50;font-weight:650;display:inline-block;padding:8px 18px 8px 0}
small{display:block;color:#38565a;margin-top:1em}p{margin:.75em 0}#desc{margin:0 0 12px}
*:focus-visible{outline:3px solid #bf5902;outline-offset:3px}
</style></head>
<body><header><span>Angers Loire Carte</span><span id="counter"></span></header>
<nav aria-label="Choisir le lieu"><button aria-label="Lieu précédent" id="prev">‹</button><select aria-label="Lieu" id="choice"></select><button aria-label="Lieu suivant" id="next">›</button></nav>
<main><div aria-live="polite"><strong id="city"></strong><h1 id="name"></h1><p id="desc"></p></div>
<section id="compare"><img id="right" alt=""><img id="left" alt=""><i aria-hidden="true"></i></section>
<div class="legend"><span>Avant · 2.1.0</span><span>Après · Belle-Beille</span></div>
<input type="range" min="0" max="100" value="40" aria-label="Proportion de la version précédente" id="slider">
<div id="links"></div>
<small>Faites glisser le trait ou utilisez les flèches du clavier sur le curseur. Les deux images sont des captures du moteur de carte au même cadrage. Les références externes nécessitent Internet. Les dimensions fines et les couleurs sont interprétées.</small>
<small>© contributeurs OpenStreetMap · IGN BD TOPO, LiDAR HD et BD ORTHO · Data ES · ALM</small></main>
<script>
const sites=DATA
const $=id=>document.getElementById(id),select=$('choice'),input=$('slider'),stage=$('compare')
sites.forEach(([n],i)=>select.add(new Option(n,i)))
function show(i){
 i=(i+sites.length)%sites.length
 select.value=i
 const [n,c,h,s,b,a]=sites[i]
 $('counter').textContent=(i+1)+' / '+sites.length
 $('name').textContent=n;$('city').textContent=c;$('desc').textContent=h
 $('left').src=b;$('right').src=a
 $('left').alt=n+' avant correction';$('right').alt=n+' dans Belle-Beille'
 $('links').replaceChildren()
 for(const [t,u]of s){const link=document.createElement('a');link.textContent=t+' ↗';link.href=u;link.target='_blank';link.rel='noopener noreferrer';$('links').append(link)}
}
function move(e){
 const r=stage.getBoundingClientRect()
 input.value=(e.clientX-r.left)*100/r.width
 input.oninput()
}
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);move(e)}
stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))move(e)}
input.oninput=()=>{stage.style.setProperty('--split',input.value+'%');input.setAttribute('aria-valuetext',input.value+' % avant')}
select.onchange=()=>show(+select.value)
$('prev').onclick=()=>show(+select.value-1)
$('next').onclick=()=>show(+select.value+1)
show(0);input.oninput()
</script></body></html>"""
(doc/'comparateur.html').write_text(page.replace('=DATA','=\n'+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'\n'))
