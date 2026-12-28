import {variante} from './variantes.js'
import {lecture} from './architecture.js'
import {etatToit} from './etat-toits.js'
import {promenade} from './marche.js'
import {initialLight,navSetup} from './navigation.js'
import icons from './icons/index.js'
import {Atlas,plane,wgs,heightColors} from './atlas.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const esc=v=>String(v??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const norm=v=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
const fmt=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})
const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]||''}</svg>`
const link=(url,txt)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(txt)}</a>`
all('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const cats={
 all:['Tous','Tous','', '#00685d'],
 chateau:['Châteaux','Château','castle','#dc712e'],
 parc:['Parcs','Parc','trees','#35955c'],
 culture:['Culture','Culture','landmark','#835cc4'],
 patrimoine:['Patrimoine','Patrimoine','church','#cc5262'],
 administration:['Administrations','Administration','building-2','#337ad2'],
 loisirs:['Loisirs','Loisirs','ferris-wheel','#098fa3']
}
let access,station,map,places,credits,rues,cities,stats,cat='all',fav=false,sort='suggest',selected=null,filtered=[],hover=null,previousList=0,zoomBack=null,query='',mark=null
const q=$('#query'),list=$('#list'),panel=$('#panel'),detail=$('#detail'),modal=$('#modal'),mobile=()=>matchMedia('(max-width:760px)').matches
let saves=new Set(),storageNotice=false
try{
 const stored=JSON.parse(localStorage.getItem('angers-saved')||'[]')
 if(Array.isArray(stored))saves=new Set(stored.filter(id=>typeof id==='string'))
}catch{}
let timeout
function notice(msg){
 let e=$('#toast');clearTimeout(timeout);e.textContent=msg;e.hidden=false
 timeout=setTimeout(()=>e.hidden=true,3700)
}
const book=p=>`<button class="ico save" data-save="${p.id}" aria-pressed="${saves.has(p.id)}" aria-label="Favori · ${esc(p.name)}" title="${saves.has(p.id)?'Retirer des favoris':'Ajouter aux favoris'}">${icon('bookmark',19)}</button>`
function save(id){
 const from=document.activeElement,wasInList=list.contains(from)
 const pos=all('#list [data-save]').indexOf(from),top=list.scrollTop
 if(saves.has(id))saves.delete(id)
 else saves.add(id)
 try{localStorage.setItem('angers-saved',JSON.stringify([...saves]))}
 catch{if(!storageNotice){storageNotice=true;notice('Favoris conservés pendant cette visite uniquement.')}}
 for(const b of all('[data-save="'+id+'"]')){
  b.setAttribute('aria-pressed',String(saves.has(id)))
  b.title=saves.has(id)?'Retirer des favoris':'Ajouter aux favoris'
 }
 if(fav){
  renderList()
  list.scrollTop=top
  if(wasInList){
   const rows=all('#list [data-save]')
   ;(rows[Math.min(pos,rows.length-1)]||list.querySelector('[data-reset]')||q).focus()
  }
 }
}
function filters(){
 const nav=$('#filters')
 if(!nav.childElementCount)nav.innerHTML=Object.entries(cats).map(([id,[label,,i,color]])=>`<button class="chip" style="--accent:${color}" data-cat="${id}">${i?icon(i,16):''}${label}</button>`).join('')
 for(const el of nav.querySelectorAll('[data-cat]'))el.setAttribute('aria-pressed',String(cat===el.dataset.cat))
}
const dist=p=>Math.hypot(p.X-map.X,p.Y-map.Y)
const metric=m=>m<1000?Math.round(m)+' m':fmt(m/1000)+' km'
const distance=p=>metric(Math.hypot(p.X-selected.X,p.Y-selected.Y))+' à vol d’oiseau'
function accessPoint(p){
 const a=access?.[p.id]
 return a?.approach|| (a?.lon?[a.lon,a.lat]:null)
}
function walkLink(start,end){
 const points=[accessPoint(start),accessPoint(end)]
 if(!points.every(Boolean))return ''
 const route=points.map(([lon,lat])=>lat+','+lon).join(';')
 const metres=access?.[start.id]?.walking?.metres?.[end.id]
 const label=metres?'Environ '+metric(Math.round(metres/10)*10)+' à pied':'Itinéraire à pied'
 return `<a class="walk-link" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&amp;route=${encodeURIComponent(route)}" aria-label="${label} vers ${esc(end.name)} sur OpenStreetMap, nouvel onglet">${icon('route',16)}${label} ${icon('external-link',13)}</a>`
}
function row(p,near=false,accessMatch=false){
 const [,label,i,color]=cats[p.category],img=credits?.[p.id]
 const distanceLine=near?distance(p):p.commune
 const info=accessMatch?access?.[p.id]?.access:''
 return `<article class="row" data-id="${p.id}" style="--accent:${color}">
 <button class="opener" data-open="${p.id}">${img?`<img class="thumb" alt="" src="images/${esc(img.file)}" loading="lazy">`:`<span class="thumb">${icon(i,30)}</span>`}
 <span class="copy"><strong>${esc(p.name)}</strong><span class="meta"><span><em></em>${label}</span><b>·</b>${esc(distanceLine)}</span>${!near&&sort==='distance'?`<small>${metric(dist(p))} à vol d’oiseau du centre de la carte</small>`:''}</span></button>${book(p)}
 ${info?`<p class="access-match"><strong>Accès</strong> ${esc(info)}</p>`:''}
 ${near?walkLink(selected,p):''}</article>`
}

// Les noms propres restent prioritaires, y compris si un autre tri est actif.
// Les termes des notes d’accès servent à retrouver un texte, sans attribuer un label PMR.
const termsForPlace={
 'chateau-angers':'castle fortress angers castle fortress of angers',
 'gare':'gare sncf st laud train station railway station',
 'cathedrale':'cathedral church saint maurice',
 'hotel-ville':'mairie angers city hall town hall',
 'jardin-plantes':'botanical garden botanical gardens',
 'terra-botanica':'theme park',
 'beaux-arts':'museum of fine arts fine arts museum',
 'galerie-david':'gallery sculpture',
 'lac-maine':'lake lake maine beach'
}
let placeIndex,roadOffset=0
const roadPage=10
const keywords=s=>s.split(' ').filter(Boolean)
function buildIndex(){
 if(placeIndex)return
 placeIndex=places.map(p=>{
  const name=norm(p.name),labels=norm(p.search||[p.name,p.commune,p.address,cats[p.category][0]].join(' '))
  const extra=[termsForPlace[p.id]||'']
  if(/\bchateau\b/.test(name))extra.push('castle castles')
  if(/\bmuse(e|um)\b/.test(name))extra.push('museum museums')
  if(/\beglise\b/.test(name))extra.push('church')
  if(/\bmairie\b/.test(name))extra.push('town hall city hall')
  if(/\btheatre\b/.test(name))extra.push('theater')
  if(p.category==='parc')extra.push('park parks garden')
  const aliases=extra.join(' '),accessText=norm(access?.[p.id]?.access||'')
  const base=labels+' '+aliases
  return {p,name,aliases,base,accessText,words:keywords(name)}
 })
 for(const c of cities)c.search=norm(c.name)
 for(const r of rues)r.roadName=norm(r[0])
}
// Distance d’édition au plus égale à un, y compris une inversion adjacente.
function nearbyWord(a,b){
 if(a===b)return true
 if(a.length<4||b.length<4||Math.abs(a.length-b.length)>1)return false
 if(a.length>b.length)return nearbyWord(b,a)
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length<b.length)return a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
const matches=(hay,terms)=>terms.every(t=>t.length<3?(' '+hay+' ').includes(' '+t+' '):hay.includes(t))
const rank=(name,term)=>name===term?0:name.startsWith(term+' ')?1:name.startsWith(term)?2:(' '+name+' ').includes(' '+term+' ')?3:name.includes(term)?4:6
const totalText=(n,noun,plural=noun+'s')=>fmt(n)+' '+(n>1?plural:noun)
function suggestion(v){
 const city=!!v.name
 return `<button class="suggestion" ${city?'data-city="'+v.code+'"':'data-road="'+v.id+'"'}>${icon(city?'map':'map-pin',18)}<span><strong>${esc(v.name||v[0])}</strong><small>${esc(city?'Commune':cities[v[1]].name)}</small></span>${icon('chevron-right',17)}</button>`
}
function searchResults(){
 const terms=keywords(query),general=query&&!fav&&cat==='all'
 const eligible=placeIndex.filter(({p})=>(cat==='all'||p.category===cat)&&(!fav||saves.has(p.id)))
 const placesFound=[],inNotes=new Set()
 for(const item of eligible){
  const {p,base,name,aliases,accessText}=item
  const byName=!query||matches(base,terms)
  if(!byName&&!matches(base+' '+accessText,terms))continue
  if(!byName)inNotes.add(p.id)
  const score=!query?6:Math.min(rank(name,query),aliases.includes(query)?2:6)
  placesFound.push({p,score})
 }
 const communes=general?cities.filter(c=>matches(c.search,terms)):[]
 const roads=general&&query.length>=2?rues.filter(r=>matches(r.search,terms)):[]
 let spelling=false
 if(query&&!placesFound.length&&!communes.length&&!roads.length){
  for(const {p,words} of eligible)if(terms.every(t=>words.some(w=>nearbyWord(t,w))))placesFound.push({p,score:7})
  spelling=!!placesFound.length
 }
 const order=(a,b)=>a.score-b.score
 placesFound.sort((a,b)=>{
  if(a.score===0||b.score===0)return order(a,b)
  if(sort==='name')return a.p.name.localeCompare(b.p.name,'fr')
  if(sort==='distance')return dist(a.p)-dist(b.p)
  return order(a,b)
 })
 filtered=placesFound.map(o=>o.p)
 communes.sort((a,b)=>rank(a.search,query)-rank(b.search,query)||a.name.localeCompare(b.name,'fr'))
 roads.sort((a,b)=>rank(a.roadName,query)-rank(b.roadName,query)||a[0].localeCompare(b[0],'fr')||cities[a[1]].name.localeCompare(cities[b[1]].name,'fr'))
 if(roadOffset>=roads.length)roadOffset=0
 const groups=[]
 if(filtered.length){
  const name=totalText(filtered.length,'lieu','lieux')
  const hint=spelling?`<p class="spelling">Orthographe proche de « ${esc(q.value.trim())} »</p>`:''
  const note=inNotes.size?'<p class="search-caution">Les mentions d’accès incluent les restrictions. Vérifiez les conditions auprès du lieu.</p>':''
  groups.push({rank:placesFound[0].score,label:name,type:'places',body:hint+note+filtered.map(p=>row(p,false,inNotes.has(p.id))).join('')})
 }
 if(communes.length)groups.push({rank:rank(communes[0].search,query),label:totalText(communes.length,'commune'),type:'communes',body:communes.map(suggestion).join('')})
 if(roads.length){
  const end=Math.min(roadOffset+roadPage,roads.length),n=totalText(roads.length,'voie')
  let pager=roads.length>roadPage?`<div class="road-page"><button data-page="-1" aria-label="Voies précédentes" ${roadOffset?'':'disabled'}>${icon('chevron-left',18)}</button><span>${roadOffset+1} à ${end} sur ${fmt(roads.length)}</span><button data-page="1" aria-label="Voies suivantes" ${end<roads.length?'':'disabled'}>${icon('chevron-right',18)}</button></div>`:''
  groups.push({rank:rank(roads[0].roadName,query),label:n,type:'roads',body:roads.slice(roadOffset,end).map(suggestion).join('')+pager})
 }
 groups.sort((a,b)=>a.rank-b.rank)
 return {groups,count:filtered.length+communes.length+roads.length,spelling}
}
function renderList(){
 const active=list.contains(document.activeElement)?document.activeElement:null
 const before=active?.dataset.open||active?.dataset.save
 const anchor=active?list.scrollTop:0
 hover=null
 const previousQuery=query
 query=norm(q.value)
 if(previousQuery!==query)roadOffset=0
 $('#clear').hidden=!q.value
 $('#favorites').setAttribute('aria-pressed',String(fav))
 $('#favorites').title=fav?'Voir tous les lieux':'Mes favoris'
 $('#explore h1').textContent=fav?'Mes favoris':query?'Résultats':'Lieux d’intérêt'
 $('#sort span').textContent=sort==='suggest'?'Trier':sort==='name'?'A – Z':'Proximité'
 $('#sort').setAttribute('aria-label',$('#sort span').textContent+' · Choisir l’ordre des lieux')
 buildIndex()
 const {groups,count,spelling}=searchResults()
 const nb=$('#nb')
 nb.removeAttribute('aria-live');nb.setAttribute('aria-hidden','true')
 nb.textContent=count
 let status=$('#result-status')
 if(!status){
  status=document.createElement('span');status.id='result-status';status.className='places-sr'
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true')
  list.before(status)
 }
 const html=groups.map(g=>query?`<section class="search-group" aria-labelledby="results-${g.type}"><h2 id="results-${g.type}">${g.label}</h2>${g.body}</section>`:g.body).join('')
 list.innerHTML=html||`<div class="empty">${icon(fav?'bookmark':'search',30)}<strong>${fav&&!saves.size?'Aucun favori pour le moment':'Aucun résultat'}</strong><p>${fav&&!saves.size?'Utilisez le signet sur une fiche pour la retrouver ici.':'Essayez un autre nom ou une autre catégorie.'}</p><button class="primary" data-reset>Voir tous les lieux</button></div>`
 let description=groups.map(g=>g.label).join(', ')||'Aucun résultat'
 if(query){
  const first=list.querySelector('.suggestion,.opener')
  if(first){
   first.classList.add('first-result')
   const text=first.querySelector('strong').textContent
   description+=(spelling?'. Suggestion proche, ':'. Entrée pour ouvrir ')+text
   const arrow=document.createElement('span')
   arrow.className='enter-key';arrow.setAttribute('aria-hidden','true');arrow.textContent='Entrée ↵'
   first.append(arrow)
  }
 }
 if(status.textContent!==description)status.textContent=description
 list.scrollTop=anchor
 if(before){
  const key=active.dataset.open?'data-open':'data-save'
  list.querySelector('['+key+'="'+before+'"]')?.focus()
 }
 map?.redraw()
}
function resetList(){
 cat='all';fav=false;q.value='';mark=null;roadOffset=0;filters();renderList()
}
let listOrigin=null,wallOrigin=null
const pageTitle=document.title
const placeHash=id=>'#lieu='+encodeURIComponent(id)
// Catalogue V9. Each frame stores a local target (m east/south), clockwise
// bearing from north, tilt from vertical and a projected extent in metres.
// Facades use the measured outward normals and a mid-height offset. The park
// targets are specific features, not administrative centroids. Quays with a
// large stagger use the furnished platform rather than the gap in between.
const skyFrames=Object.freeze({
 "chateau-angers":[-353.8,3,308.6,35,194,149],
 "beaux-arts":[17.5,102.4,63.8,42,79,48],
 "cathedrale":[0.4,-58.4,156,42,91,92],
 "hotel-ville":[513.9,-134.7,322.8,36,66,34],
 "pignerolle":[6119.4,14.9,51.4,40,89,67],
 "galerie-david":[-50.1,103.8,286.1,36,51,33],
 "plessis-mace":[-9096,-8330.6,281.6,36,135,99],
 "maison-adam":[70,-44.5,17.2,35,34,32],
 "grand-theatre":[193.8,-95.3,238.7,39,74,45],
 "saint-jean":[-195.8,-896.3,269.2,42,76,46],
 "saint-martin":[228.4,115.4,241.1,36,44,33],
 "quai":[-738.3,-298,134.1,42,125,75],
 "verdun":[-254.3,-362.3,23,39,180,96],
 "jean-bouin":[1822.1,1052.1,187.3,31,214,139],
 "iceparc":[449.9,-1105.3,48.4,39,147,111],
 "prefecture":[140.3,164.4,197.3,42,97,58],
 "palais-justice":[865.5,-82.7,132.6,42,120,72],
 "museum":[651.9,-401.7,28.4,36,44,33],
 "pince":[221.3,-226.7,245.1,36,42,33],
 "plessis-bourre":[799.9,-14590.3,197.8,38,137,102],
 "chateau-pleines":[2204.7,4989.5,230.5,36,42,33],
 "ardoise":[4952.7,2573.3,26.6,36,42,33],
 "arena":[5869.6,3053.8,196.9,42,82,50],
 "behuard":[-6656.1,10038.3,202.8,36,42,33],
 "savennieres":[-7660.8,9685.6,17.2,36,42,33],
 "villeveque":[9674.4,-10151.6,251.2,36,42,33],
 "chateau-molle":[-6208,-8097.3,308.7,36,42,33],
 "musee-genie":[-750.9,1419.8,281.8,36,68,41],
 "ronceray":[-488.2,-611.8,203.8,36,42,33],
 "trinite":[-451.6,-560.7,17.9,39,64,39],
 "chateau-monceaux":[-2976.5,-15852.9,174,36,42,33],
 "congres":[699.1,-495.7,17,42,126,76],
 "expositions":[4369.6,-3114.8,21.4,42,135,149],
 "chateau-ecouflant":[3334.2,-4017.2,2.5,36,42,33],
 "moulin-garde":[-2157.5,-4386.6,149.3,39,42,30],
 "briollay":[3414.4,-10496,27,36,42,33],
 "mairie-49271":[-14284.3,-6164.1,183.4,36,42,33],
 "mairie-49055":[-1038.1,-6901.7,82.2,36,42,33],
 "mairie-49326":[12919.7,-3561.5,279.2,36,42,33],
 "mairie-49306":[-11208.8,4273.7,219.8,36,43,33],
 "mairie-49294":[-9286.2,-1382.5,320.1,36,42,33],
 "mairie-49338":[2425.4,11783,103.2,36,42,33],
 "mairie-49307":[17788.5,6805.9,359.3,36,42,33],
 "chateau-motte":[7078.4,-5456.8,86.3,31,105,92],
 "chateau-bois":[356,-12010.4,200.5,36,56,33],
 "berthiere":[9683.9,-5056.6,353.6,36,42,33],
 "petit-anjou":[-7698.9,1577.9,211,37,85,52],
 "roche-murs":[816.3,7398.8,66.3,43,45,32],
 "moulin-villeveque":[9941.3,-10330.4,283.2,36,42,33],
 "aquavita":[-933.2,-2638,285.7,38,136,108],
 "gare":[-188.3,611,156.6,41,155,88],
 "confluences":[216.6,-1157.9,3,44,188,110],
 "ralliement":[240.6,-130.3,141.4,36,93,68],
 "dolmen":[12102.7,-11032,140.3,27,30,23],
 "saint-mathurin":[17674.7,6720.7,8.4,36,61,37],
 "ponts-ce":[2072.9,4494.5,190.7,36,46,33],
 "ponts-dumnacus":[2365.9,5433.4,69,39,164,94],
 "chateau-bouvet":[3562.4,-1531,192.7,36,44,33],
 "la-baumette":[-2432.7,2162.1,45.1,36,42,33],
 "grenier":[-308.7,-882.4,279.1,36,57,35],
 "loire-odyssee":[17553.1,6697.9,9.3,36,42,33],
 "chateau-perriere":[-1878.2,-4362.3,314.6,36,63,38],
 "ecluse-belfroy":[-3000.4,-7116.3,351,41,107,76],
 "theatre-dames":[2162.4,5156.9,336.7,36,42,33],
 "ecuries":[6022.1,2832.9,233.1,36,61,37],
 "saint-blaise":[15340.1,-132.9,222,36,42,33],
 "mairie-49241":[9224.4,-3440.8,197.7,36,42,33],
 "mairie-49329":[-7673.4,9666.4,13.9,36,42,33],
 "mairie-49028":[-6695.5,10096.1,333.9,36,42,33],
 "mairie-49339":[340.3,-12108.5,12.4,36,42,33],
 "mairie-49323":[6324.3,-5576,308.2,36,55,33],
 "mairie-49267":[4433.2,157.1,263.5,36,55,33],
 "mairie-49020":[-5763,-464.2,314.5,36,57,33],
 "mairie-49246":[2283,5047.1,80.3,36,42,33],
 "mairie-49129":[1866.5,-6501.2,340.4,36,42,33],
 "mairie-49223":[1347.1,7936.3,114.6,36,50,33],
 "mairie-49353":[6628.1,2667.5,107.1,36,63,38],
 "mairie-49135":[-2942,-11230.1,218.4,36,42,33],
 "mairie-49377":[9933.1,-10144.4,178.1,36,42,33],
 "mairie-49048":[3540.4,-10429.4,214.5,36,42,33],
 "mairie-49278":[-129,5211.9,25.8,36,42,33],
 "mairie-49035":[-4097,5341.3,190.2,36,42,33],
 "mairie-49200":[-8781.3,-10055.6,168.4,36,42,33],
 "mairie-49214":[-4114.4,-6703.5,339.3,36,42,33],
 "mairie-49298":[-11602.2,1216.5,189.4,36,42,33],
 "mairie-49130":[-510.2,-16207.9,212.5,36,42,33],
 "mairie-49015":[-2675.3,-3926.4,147.7,36,42,33],
 "administration-n511110148":[15433,-61.8,75,36,47,33],
 "sante-n762703217":[-2477,-1683.3,190,36,42,33],
 "campus-n1038274604":[336.3,-985.5,228.1,42,135,83],
 "gare-n1333795164":[1698.7,344.1,262.5,37,84,60],
 "campus-n1339485090":[369.4,-970.3,196.1,42,135,83],
 "administration-n1739222945":[10229.1,-10910.1,185.6,36,42,33],
 "administration-n2263191454":[9018.7,5615.1,14.9,36,42,33],
 "gare-n3946841117":[17825.2,6437.6,76.7,37,84,60],
 "gare-n4924545943":[-7511.4,9854.4,75.2,37,84,60],
 "administration-n5501558242":[2081.2,-1852,12.4,36,42,33],
 "gare-n6271161685":[6462.2,1924.9,128.3,37,84,60],
 "sante-n7798140617":[3160.2,1601.9,123.9,42,135,104],
 "sante-n7798140618":[3111,1558.3,321.6,42,135,104],
 "gare-n9954222019":[5423.1,-11586.6,17.2,37,84,60],
 "gare-n9980728796":[11625.5,3966.7,76.7,37,84,60],
 "campus-n10789654443":[-928.6,-985.9,210,36,84,40],
 "administration-n11174813901":[12364.1,5504.1,250.9,36,42,33],
 "administration-n12630364759":[-3264.6,-697.3,272.5,36,42,33],
 "administration-n13435234213":[-597.7,2706,199.4,36,59,35],
 "administration-n13435261768":[-382.7,-2446,169.1,39,52,33],
 "campus-w49602097":[-3396.1,-1238.1,182.4,42,135,85],
 "campus-w49602114":[-3560.5,-1267.3,2.6,42,101,61],
 "administration-w99996238":[17600.3,6728.5,186.6,36,42,33],
 "administration-w149801930":[-8632,-5467.9,197.9,36,42,33],
 "administration-w154305819":[-7795,1340.6,352.9,36,42,33],
 "administration-w171069280":[11780.7,1474.8,328.9,36,42,33],
 "administration-w192977824":[-8159.8,-11908.4,149.8,36,42,33],
 "administration-w202414292":[10772.5,2725.4,268.5,36,42,33],
 "campus-w216168362":[-314.2,-1119.7,37.4,36,58,35],
 "campus-w216172012":[342.3,-2027.4,234.9,42,97,59],
 "administration-w235180324":[17785.2,-3149.6,78,36,42,33],
 "administration-w237710701":[8719.9,-5791.3,17,36,42,33],
 "campus-w261660562":[-3632.6,-1103.2,214.5,42,124,75],
 "sante-w388657695":[-690.5,5422.8,160,36,89,33],
 "sante-w527953551":[3832.3,-1946,313.4,42,81,49],
 "sante-w553211645":[-48.8,-1527.4,157.4,39,135,83],
 "sante-w564131781":[1166.6,2791.3,116.5,42,84,51],
 "campus-r14630720":[2311.3,3044.2,112.2,42,71,43],
 "sante-w1414716663":[-128.7,-1843.9,230.8,42,124,75],
 "campus-w1561096044":[-3588,-1036.4,207.3,36,47,33],
 "campus-w129112154":[833,1199.9,116,36,42,33],
 "campus-w182148194":[328.1,-2607.4,131.2,39,103,62],
 "campus-w684256951":[-3435.3,-697.8,304.6,42,135,91],
 "campus-r13131197":[627.7,828.8,245.5,39,106,38],
 "campus-w989692758":[-323.2,-631.9,284.3,42,135,89],
 "quartier-1":[-2958.7,668.4,193,43,157,110],
 "quartier-2":[-2983.5,-846.5,272.1,43,157,110],
 "quartier-3":[-864.7,-483.7,64.3,43,157,110],
 "quartier-4":[-367.2,-2329.8,62.3,43,157,110],
 "quartier-5":[2052.4,-2006.8,75.7,43,157,110],
 "quartier-6":[2363.3,-760.1,303.1,43,157,110],
 "quartier-7":[1208,1334.4,24.2,43,157,110],
 "quartier-8":[-703.1,2372.5,290.4,43,157,110],
 "quartier-9":[203.5,17.1,202,43,157,110],
 "quartier-10":[438.9,-796,15.7,43,157,110],
 "eco-scania-france":[2708.3,-2731.7,335.1,38,137,94],
 "eco-valeo-vision":[3037.1,-3386.7,315.9,38,137,92],
 "eco-hitachi-astemo":[4189.9,-516.3,161.4,38,137,93],
 "eco-cointreau":[3458.3,-946.6,83.2,38,137,94],
 "eco-giffard":[-1746.2,-3811,153.2,38,85,59],
 "eco-giffard-sirops":[-10556,-54.3,226.9,38,118,84],
 "eco-zach-system":[-4418.3,-5487.2,294.9,38,75,53],
 "eco-kolmi-hopen":[4527.2,-904.1,128,38,137,93],
 "eco-dhl-services-logistiques":[4718.7,-959.2,92,38,137,95],
 "eco-action-logistics-france":[8069.3,-4756.8,111.1,38,137,96],
 "eco-framatome":[-4958.5,-6626.8,261.3,38,100,69],
 "eco-msd-sante-animale":[-4922.1,972.6,70,38,128,89],
 "eco-eolane":[1569.5,2820.1,337.6,38,133,90],
 "eco-atelier-saint-laurent":[502.5,2730.2,4,38,137,92],
 "eco-farmea":[367.8,3145.3,17.2,38,103,73],
 "eco-inter-cosmetique":[777,3048.1,60.1,38,137,93],
 "eco-biowatts":[-103.5,3042.4,9.8,43,62,52],
 "eco-chaufferie-de-monplaisir":[1906.2,-2616,133.3,38,74,55],
 "eco-chaufferie-des-hauts-de-saint-aubin":[-837.8,-3019.1,119.7,38,62,46],
 "eco-bouvet-atelier-dextrusion":[-9372.6,-10473.5,17.3,38,93,64],
 "eco-rousseau-constructeur-bois":[-9027,-7955.8,173.5,38,62,46],
 "eco-slts-metal-solutions":[-9083.9,-873.3,100,38,70,48],
 "eco-parker-meggitt-artus":[-2052.7,-2185.2,213.1,38,112,75],
 "eco-credit-mutuel-danjou":[23.2,-548.3,99.2,38,88,64],
 "eco-cnp-assurances":[236.1,-852.8,50.4,43,137,99],
 "eco-assurance-maladie-cpam":[1188.9,173.2,188.7,38,137,92],
 "eco-angers-loire-habitat":[1304,-10.7,282.6,38,62,47],
 "eco-cite-administrative-lafayette":[352.7,725,337,38,62,46],
 "eco-ademe":[-3454.4,1375.2,270.1,38,73,53],
 "eco-atos-bull":[-4007.7,-127.9,58.9,38,137,94],
 "eco-bureaux-de-lattre":[1141.1,2260.7,265.4,38,62,46],
 "eco-le-carre-dorgemont":[919.1,2989.8,62.8,38,62,47],
 "eco-fiducial-informatique":[677.1,1781.4,58,38,62,46],
 "eco-meteo-france":[-4480.9,-918,73.5,38,62,46],
 "eco-technocampus-electronique-et-iot":[4674,-2792.2,123.1,38,102,69],
 "eco-inovalys":[-3815.1,-1435.3,126.5,38,86,58],
 "eco-arborescence":[142.8,-766.8,231.1,38,62,46],
 "eco-chu-dangers":[-362.6,-1378.4,130,43,137,99],
 "eco-latoll":[-5223.8,-1683.2,102.6,38,137,95],
 "eco-grand-maine":[-3052.3,116.8,158.2,38,137,94],
 "eco-fleur-deau":[26.5,-195.6,58.8,38,89,65],
 "eco-rive-sud":[1981.3,7953.1,332.1,38,137,93],
 "eco-la-galerie-espace-anjou":[2410.1,339.5,12.1,38,137,96],
 "eco-salle-athletis":[2095.3,3236.1,6.6,38,108,74],
 "eco-la-baleine-bleue":[5225.7,-378.2,189.4,38,86,59],
 "eco-piscine-camille-muffat":[-4651,-7316.9,209.3,38,62,46],
 "eco-piscine-jean-bouin":[1788.6,1196.7,274.7,38,108,76],
 "eco-hippodrome-deventard":[3635.5,-2871.9,283.8,38,62,46],
 "jardin-plantes":[805.4,-534,156,32,65,48],
 "terra-botanica":[-1007,-3468.7,51,42,118,87],
 "jardin-mail":[703.2,-25.3,138,32,68,50],
 "lac-maine":[-2775.5,1183,113,32,100,74],
 "balzac":[-1713.8,83.9,36,32,85,63],
 "arboretum":[945.9,2122.4,231,32,50,37],
 "pirouettes":[4781,1649.8,111,32,58,43],
 "petit-serrant":[-4753.5,6480,351,32,50,37],
 "jardin-presbytere":[-281.7,5481.7,188,32,54,40],
 "parc-prieure":[-5939.6,-300.3,260,32,50,37],
 "sablieres":[3016.9,-7158.9,186,32,103,76],
 "monplaisir":[-1749.9,-761.3,96,32,50,37],
 "saint-nicolas":[-2311.2,-1319,246,32,50,37],
 "hutreau":[-209.9,3893.3,311,32,50,37],
 "mediterraneen":[-1994.9,5847.4,301,32,65,48],
 "parc-brassens":[-2450.4,-2378.9,61,32,84,62],
 "parc-mitterrand":[-4348.3,-6770,335,32,58,43],
 "parc-pignerolle":[6067.1,32.9,86,32,117,87],
 "poumons-verts":[-3411.9,-4070,91,32,54,40],
 "jaudette":[5203.1,931,74,32,50,37],
 "jeu-de-paume":[2314.2,5092.9,11,32,46,34],
 "parc-delibes":[7075.6,-5489.6,66,32,61,45],
 "grelories":[-8658.3,-10081.2,290,32,79,59],
 "desjardins":[1626.3,-1086.2,6,32,58,43],
 "bellefontaine":[1194,3.1,156,32,50,37],
 "saint-serge":[590.7,-1280.2,138,32,50,37],
 "parc-jau":[1651.8,7825.8,268,32,50,37],
 "parc-haras":[288.8,533.2,79,32,50,37],
 "tram-roseraie":[78.5,2907.1,146,37,55,38],
 "tram-jean-vilar":[-549.9,2785.8,310,37,55,38],
 "tram-jean-xxiii":[-590.3,2376.6,275,37,55,38],
 "tram-bamako":[-103.2,1980.3,276,37,55,38],
 "tram-strasbourg":[72.78,1433.12,247.0,29,144,55],
 "tram-la-fayette":[22.3,1015,293,37,55,38],
 "tram-les-gares":[-32.1,609.8,233,37,79,55],
 "tram-foch-haras":[182.1,353,282,37,55,38],
 "tram-foch-maison-bleue":[401.1,111.9,282,37,55,38],
 "tram-hotel-de-ville":[623.3,-191.2,269,37,55,38],
 "tram-centre-de-congres":[666.8,-466.4,183,37,55,38],
 "tram-st-serge-universite":[322.4,-688.3,183,37,55,38],
 "tram-berges-de-maine":[410.6,-1053.5,183,37,55,38],
 "tram-chu-hopital":[73.4,-1278.4,265,37,55,38],
 "tram-capucins":[-8.3,-1888,271,37,55,38],
 "tram-jean-moulin":[218.1,-2288.1,256,37,55,38],
 "tram-hauts-de-st-aubin":[-420,-2471.8,153,37,55,38],
 "tram-verneau":[-922.5,-2502.7,156,37,55,38],
 "tram-terra-botanica":[-1487.5,-2694.1,115,37,55,38],
 "tram-plateau-mayenne":[-1885.1,-2872.8,212,37,55,38],
 "tram-bois-du-roy":[-2118.6,-3306.6,212,37,55,38],
 "tram-acacias":[-2359.9,-3755.2,212,37,55,38],
 "tram-st-gilles":[-2579.19,-4054.6,218.8,29,95,39],
 "tram-bascule":[-2756.5,-4317.1,193,37,55,38],
 "tram-avrille-ardenne":[-3089.1,-4629.4,193,37,55,38],
 "tram-monplaisir":[2118.2,-2110.6,115,37,57,38],
 "tram-europe":[2100.6,-1851.4,55,37,61,42],
 "tram-allonneau-dunant":[2125.6,-1540.4,55,37,70,46],
 "tram-brisepotiere":[2016.7,-947.1,113,37,55,38],
 "tram-deux-croix":[1963.1,-568.7,141,37,55,38],
 "tram-montaigne":[1672.2,87.4,181,37,60,41],
 "tram-conservatoire":[1263.1,-155.5,180,37,55,38],
 "tram-moliere":[-43.1,-451.3,101,37,55,38],
 "tram-doutre-maine":[-423.3,-462.8,106,37,57,38],
 "tram-le-quai":[-863.4,-256,101,37,70,46],
 "tram-farcy":[-1685,-372.2,204,37,55,38],
 "tram-elysee":[-2288.2,-399.3,148,37,66,38],
 "tram-patton":[-2827.6,-375,147,37,55,38],
 "tram-la-barre":[-3299.9,-353.6,147,37,55,38],
 "tram-beaussier":[-3328.4,-723.8,254,37,55,38],
 "tram-belle-beille-campus":[-3627.9,-887.7,169,37,55,38],
 "tram-ralliement":[254.9,-128.2,206,37,61,42]
})
const hasFrame=id=>Object.prototype.hasOwnProperty.call(skyFrames,id)
const skyLinks=id=>hasFrame(id)?`<a class="visites" href="catalogue.html#${esc(id)}">Voir la fiche avant / après <span aria-hidden="true">→</span></a>
 <nav class="sky-links" aria-label="Explorer le lieu">
 <a href="./?ciel=${encodeURIComponent(id)}">${icon('layers-3',17)}Vue du ciel</a>
 <a href="./?rue=visite-${encodeURIComponent(id)}">Explorer à pied</a>
 </nav>`:''
let skyFrame=null,skyResize=null
function skyCamera(id,w,h){
 if(!hasFrame(id))return null
 const [x,y,az,tilt,width,height]=skyFrames[id],rad=Math.PI/180
 // Leave room for controls on the right, the mode switch and the scale.
 const side=Math.min(136,w*.29),vertical=Math.min(236,h*.53)
 const scale=Math.min(17,(w-side)/width,(h-vertical)/height)
 return [wgs([x,y]),Math.max(1.05,scale),((540-az)%360-180)*rad,tilt*rad]
}
function atSkyTarget(){
 return skyFrame&&!selected&&Math.hypot(map.X-skyFrame[0],map.Y-skyFrame[1])<.5
}
function exitSky(){
 if(!skyFrame)return
 skyFrame=null
 skyResize?.disconnect();skyResize=null
 $('#sky-strip')?.remove()
 $('#explore .visites').hidden=false
 if(!selected)document.title=pageTitle
 const url=new URL(window.location.href)
 url.searchParams.delete('ciel');url.searchParams.delete('vue')
 try{window.history.replaceState(window.history.state,'',url.href)}catch{}
}
function skyProjection(flat){
 if(!skyFrame)return
 const url=new URL(window.location.href)
 if(flat)url.searchParams.set('vue','plan')
 else url.searchParams.delete('vue')
 try{window.history.replaceState(window.history.state,'',url.href)}catch{}
}
function visitSky(id){
 if(!hasFrame(id)){notice('Vue introuvable. Choisissez un lieu dans le catalogue.');return}
 const name=Array.from($('#w-lieux').options).find(o=>o.value==='visite-'+id)?.textContent||'Fiche du lieu'
 const nav=document.createElement('nav')
 nav.id='sky-strip'
 nav.setAttribute('aria-label','Vue du ciel · '+name)
 nav.innerHTML=`<a href="catalogue.html#${esc(id)}" aria-label="Voir la fiche · ${esc(name)}" title="Fiche · ${esc(name)}">${icon('file-text',17)}<span>${esc(name)}</span></a>
 <button type="button" aria-label="Recentrer la vue du ciel" title="Recentrer la vue du ciel">${icon('focus',18)}</button>
 <a href="./?rue=visite-${encodeURIComponent(id)}">À pied <span aria-hidden="true">↗</span></a>`
 const catalogue=$('#explore .visites')
 catalogue.hidden=true
 catalogue.after(nav)
 let fitted
 function frame(instant){
  finishWall(false);map.transit?.close();closePop();inspect(null);endCompare()
  $('#legend').hidden=true
  map.workTarget=null;map.lastPhoto=null;map.exaggeration=1
  map.detail()
  Object.assign(map.layers,{photo:false,cutaway:false,relief:true,heights:false,buildings:true,roofs:true,trees:true,streets:true,furniture:true,contact:true,textures:true,trams:true})
  skyFrame=skyFrames[id]
  document.title=name+' · Vue du ciel · '+pageTitle
  panel.classList.remove('expanded')
  const view=skyCamera(id,map.w,map.h)
  if(new URL(window.location.href).searchParams.get('vue')==='plan')view[3]=0
  fitted=view[1]
  map.fly(...view,instant)
 }
 nav.querySelector('button').onclick=()=>frame(false)
 frame(true)
 // Refit on rotation only while the visitor still uses the original framing.
 if(typeof ResizeObserver!=='undefined'){
  skyResize=new ResizeObserver(()=>{
   if(!atSkyTarget()||map.moving||Math.abs(map.s-fitted)>.001||!map.w||!map.h)return
   const [coords,scale]=skyCamera(id,map.w,map.h)
   if(Math.abs(scale-fitted)<.001)return
   fitted=scale
   map.fly(coords,scale,map.angle,map.pitch,true)
  })
  skyResize.observe(map.el)
 }
}
function clearPlaceURL(){
 document.title=skyFrame?$('#sky-strip').getAttribute('aria-label')+' · '+pageTitle:pageTitle
 if(!window.location.hash.startsWith('#lieu='))return
 try{window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search)}
 catch{window.location.hash=''}
}
function restorePlaceURL(){
 if(!map)return
 const h=window.location.hash
 if(h.startsWith('#lieu=')){
  const id=h.slice(6)
  if(places.some(p=>p.id===id)){
   if(selected?.id!==id)openPlace(id,false)
  }else{
   if(selected)back()
   clearPlaceURL()
   notice('Ce lieu est introuvable. Retrouvez-le dans la liste.')
  }
 }else if(!h&&selected)back()
}
async function copyPlace(id){
 const url=new URL(window.location.href)
 url.searchParams.delete('ciel');url.searchParams.delete('vue')
 url.hash=placeHash(id)
 try{
  await navigator.clipboard.writeText(url.href)
  notice('Lien de la fiche copié.')
 }catch{
  showDialog(`<h2>Partager la fiche</h2><label>Copiez ce lien<input id="place-url" type="text" readonly value="${esc(url.href)}"></label>`,true)
  const field=$('#place-url');field.focus();field.select()
 }
}
function back(restore=true){
 finishWall(false)
 map?.transit?.close()
 if(!selected)return
 clearPlaceURL()
 selected=null;mark=null;hover=null;detail.hidden=true;$('#explore').hidden=false
 list.scrollTop=previousList;panel.classList.remove('card')
 if(restore){
  if(zoomBack)map.fly(...zoomBack)
  if(mobile())panel.classList.add('expanded')
  const target=listOrigin?.isConnected&&!listOrigin.closest('[hidden]')?listOrigin:q
  target.focus({preventScroll:true})
 }
 listOrigin=null
 map.redraw()
}
function openPlace(id,remember=true){
 finishWall(false)
 map?.transit?.close()
 if(map?.streetCompare)endCompare()
 const p=places.find(e=>e.id===id)
 if(!p)return
 if(!selected){
  listOrigin=list.contains(document.activeElement)?document.activeElement:list.querySelector('[data-open="'+id+'"]')||q
  previousList=list.scrollTop
  zoomBack=[wgs([map.X,map.Y]),map.s,map.angle,map.pitch]
 }
 document.title=p.name+' · '+pageTitle
 if(remember&&window.location.hash!==placeHash(id)){
  try{window.history.pushState(window.history.state,'',placeHash(id))}catch{window.location.hash=placeHash(id)}
 }
 selected=p;mark=null;inspect(null);closePop();hover=null
 panel.classList.add('card');panel.classList.remove('expanded');document.body.classList.remove('collapsed')
 const info=access?.[id],img=credits?.[id],[,label,i,color]=cats[p.category]
 const point=accessPoint(p),action=info?.approach?'Voir le chemin sur la carte':id==='villeveque'?'Voir la porte secondaire':'Voir l’entrée sur la carte'
 const earlier=places.filter(x=>x.id!==id).sort((a,b)=>Math.hypot(a.X-p.X,a.Y-p.Y)-Math.hypot(b.X-p.X,b.Y-p.Y)).slice(0,4)
 detail.innerHTML=`<div class="detail-head"><button id="back">${icon('chevron-left',18)}Lieux d’intérêt</button>${book(p)}</div>
 <div class="detail-body">
 ${img?`<img src="images/${esc(img.file)}" alt="${esc(p.name)}" class="hero">`:''}
 <div class="inner">
 <div class="meta" style="--accent:${color}"><span>${icon(i,17)}${label}</span><b>·</b>${esc(p.commune)}</div>
 <h2 tabindex="-1">${esc(p.name)}</h2>
 <p>${esc(p.description)}</p>
 ${skyLinks(p.id)}
 <div class="address">${icon('map-pin',19)}<span>${esc(p.address?p.address+', ':'')}${esc(p.commune)}<small>${p.lat.toFixed(5)}° N, ${Math.abs(p.lon).toFixed(5)}° O</small></span></div>
 <div class="actions"><button id="recenter" class="primary">${icon('focus',18)}Recentrer</button>${p.url?`<a href="${esc(p.url)}" rel="noopener noreferrer" target="_blank">En savoir plus ${icon('external-link',16)}</a>`:''}</div>
 <div class="place-tools">
 <button id="share-place">${icon('link',17)}Copier le lien</button>
 <button id="front" hidden>${icon('building-2',17)}Façade en 3D</button></div>
 ${info?`<div class="visit"><h3>Accès au site</h3><p>${esc(info.access)}</p>
 ${point?`<button id="entry" aria-pressed="false">${icon('map-pin',17)}${action}</button><small hidden id="access-point">${point[1].toFixed(6)}° N, ${Math.abs(point[0]).toFixed(6)}° O · ${link(info.entryUrl||info.approachUrl||info.url,'Repère OpenStreetMap')}</small>`:''}
 <small>${link(info.url,'Source')} · Vérification documentaire du ${new Date(info.checked+'T12:00:00Z').toLocaleDateString('fr-FR')}</small></div>`:'<div class="visit"><h3>Accès au site</h3><p>Les conditions d’accès sont indisponibles.</p></div>'}
 ${img?`<small class="credit">Photo · ${link(img.url,img.author)} · ${img.licenseUrl?link(img.licenseUrl,img.license):esc(img.license)}</small>`:''}
 <h3>À proximité</h3>
 ${point&&earlier.some(accessPoint)?'<small class="walk-info">Les distances à pied relient les accès repérés. Estimations <a href="https://routing.openstreetmap.de/" target="_blank" rel="noopener noreferrer">OSRM · FOSSGIS</a> du 26/12/2026, © OpenStreetMap. Vérifiez les obstacles et les pentes.</small>':''}
 ${earlier.map(x=>row(x,true)).join('')}
 </div></div>`
 $('#explore').hidden=true;detail.hidden=false;detail.scrollTop=0
 $('#back').onclick=()=>back()
 $('#share-place').onclick=()=>copyPlace(id)
 $('#detail h2').focus({preventScroll:true})
 map.layers.pins=true
 const angle=id==='cathedrale'?-1.03:id==='chateau-angers'?.40:map.angle
 const tilt=map.pitch>0&&['chateau-angers','cathedrale'].includes(id)?.91:map.pitch
 const center=()=>{
  mark=null
  $('#entry')?.setAttribute('aria-pressed','false')
  if(point)$('#access-point').hidden=true
  map.fly([p.lon,p.lat],['lac-maine','pirouettes','terra-botanica','balzac','saint-nicolas','sablieres'].includes(id)?.82:p.category==='parc'?1.55:mobile()?1.85:id==='cathedrale'?3.45:id==='chateau-angers'?2.9:2.55,angle,tilt)
 }
 syncWallButton()
 $('#front').onclick=()=>goWall(wallFor(id))
 $('#recenter').onclick=()=>{finishWall(false);panel.classList.remove('expanded');center()}
 if(point)$('#entry').onclick=()=>{
  finishWall(false);panel.classList.remove('expanded')
  if($('#entry').getAttribute('aria-pressed')==='true'){center();return}
  mark=point
  $('#entry').setAttribute('aria-pressed','true');$('#access-point').hidden=false
  map.fly(mark,Math.max(map.s,3.8),map.angle,0)
  notice((info.approach?'Chemin piéton · ':id==='villeveque'?'Porte secondaire · ':'Entrée repérée · ')+p.name)
 }
 center()
}
let wallBack
function syncWallButton(){
 if(!selected||!map?.model?.materials)return
 const b=$('#front')
 if(b?.hidden&&wallFor(selected.id))b.hidden=false
}
const wallFor=id=>Object.values(map?.model.materials?.meta||{}).find(o=>o.place===id)
const wallName=meta=>places.find(p=>p.id===meta.place)?.name||meta.label
function finishWall(restore=true){
 if(!map?.wall)return
 const prev=wallBack
 map.wall=null;$('#facade-card').hidden=true
 Object.assign(map.layers,prev.layers)
 $('#legend').hidden=!map.layers.heights
 $('#environment').hidden=!!map.layers.heights
 if(restore){
  map.fly(...prev.view)
  const origin=wallOrigin?.isConnected&&!wallOrigin.closest('[hidden]')?wallOrigin:$('#canvas')
  origin.focus({preventScroll:true})
 }
 wallOrigin=null
 map.redraw()
}
function goWall(meta){
 if(!meta)return
 map.transit?.close();closePop();inspect(null);$('#legend').hidden=true
 if(!map.wall)wallOrigin=document.activeElement===$('#front')?$('#front'):matchMedia('(max-width:1020px)').matches?$('#compact-tools'):$('#facades')
 if(!map.wall)wallBack={layers:{...map.layers},view:[wgs([map.X,map.Y]),map.s,map.angle,map.pitch]}
 const f=map.model.materials.data.sites[meta.building]
 map.wall=f.id
 $('#facade-card').hidden=false
 const series=Object.values(map.model.materials.meta).filter(o=>o.building)
 const title=$('#facade-card strong')
 title.parentElement.setAttribute('aria-live','polite')
 title.parentElement.setAttribute('aria-atomic','true')
 title.textContent=wallName(meta)
 $('#facade-card small').textContent=(series.indexOf(meta)+1)+' sur '+series.length+' · Photo stylisée'
 if(!$('#facade-card').contains(document.activeElement))$('#next-wall').focus({preventScroll:true})
 $('#environment').hidden=true
 panel.classList.remove('expanded')
 const theta=-Math.atan2(f.v,f.u),tilt=meta.place==='cathedrale'?.92:1.04
 const height=meta.hm*(meta.place==='cathedrale'?1.54:1.22)
 const side=mobile()?map.w*.75:map.w*.83
 const s=Math.max(2,Math.min(33,side/(f.l*1.35),(map.h-150)/(height*1.28)))
 const d=height*Math.tan(tilt)*.42
 const cx=f.x+f.u*f.l*.5-Math.sin(theta)*d,cy=f.y+f.v*f.l*.5-Math.cos(theta)*d
 Object.assign(map.layers,{trees:false,labels:false,buildings:true,relief:true,roofs:true,photo:false,heights:false,textures:true})
 map.fly(wgs([cx,cy]),s,theta,tilt)
}
function walls(){
 const atlas=map.model.materials
 if(!atlas)return notice('Les textures sont encore en chargement.')
 const walls=Object.values(atlas.meta).filter(o=>o.building)
 showDialog(`<h2>Les façades en 3D</h2><p>Choisissez une façade pour la voir de face. La carte simplifie les couleurs de la photo et masque les arbres et les bâtiments situés devant le monument.</p><div class="wall-grid">${walls.map((t,i)=>`<button data-wall="${t.building}"><img alt="" src="images/${credits[t.place]?.file||credits['chateau-angers'].file}"><strong>${i+1}. ${esc(wallName(t))}</strong></button>`).join('')}</div><small>Les autres bâtiments utilisent des motifs réutilisables. <a href="data/textures/sources.md" target="_blank" rel="noopener">Crédits des photos</a></small>`)
 for(const b of all('[data-wall]'))b.onclick=()=>{modal.close();goWall(walls.find(o=>o.building===+b.dataset.wall))}
}
function nextWall(step){
 const list=Object.values(map.model.materials.meta).filter(o=>o.building)
 const i=list.findIndex(o=>o.building===map.wall)
 goWall(list[(i+step+list.length)%list.length])
}
function inspect(obj){
 const el=$('#building');el.hidden=!obj
 if(!map)return
 map.selected=obj?.id;map.redraw()
 if(!obj)return
 closePop();const p=obj.p,city=map.at(obj.X,obj.Y)
 const v=variante(obj.id)
 if(v){
  const label=v.osm?'OpenStreetMap · '+v.osm:'IGN BD TOPO® · '+v.id
  const usage=v.osm?p.n:v.kind
  const spec=[['Maquette','Blender · '+v.key],['Emprise',fmt(p.m2)+' m²'],[v.osm?'Hauteur estimée (P90)':'Hauteur BD TOPO',fmt(p.h)+' m'],['Toit indicatif',fmt(v.peak)+' m NGF'],['Usage',p.u]]
  el.innerHTML=`<button class="ico" aria-label="Fermer">${icon('x',17)}</button><h3>${icon('box',18)} ${esc(usage)}</h3><small>${esc(city?.name)} · ${esc(label)}</small><dl>${spec.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl><small>Reconstitution interprétée d’après les vues IGN. Les dimensions et les détails de façade restent indicatifs.</small>`
  el.querySelector('button').onclick=()=>{inspect(null);$('#canvas').focus({preventScroll:true})}
  return
 }
 const source=map.rendered3D?({estime:'Géométrie estimée · BD TOPO',regional:'Maillage MNS LiDAR HD',lidar:'Maillage LiDAR HD',surface:'Surface LiDAR · 1 m',hip:'Pentes estimées',flat:'Volume simplifié'}[obj.method]):'Emprise 2D'
 const g=lecture(obj)
 const spec=[['Modèle',source],['Toiture',obj.method==='estime'?'Profil déduit, sans maillage LiDAR':etatToit(obj.id)],['Dessin du toit',map.rendered3D&&obj.profile?({flat:'Plat ajusté',u:'Deux pans',v:'Deux pans',hip:'À croupes'})[obj.profile]:null],['Façade',map.layers.textures&&map.rendered3D?(map.model.materials?.data.sites[obj.id]?'Photo localisée':g?.kit?'Style estimé · '+g.kit.nom:'Motif type'):null],['Hauteur IGN',fmt(p.h)+' m'+(p.estim?' (estimée)':'')],[obj.method==='estime'?'Point haut estimé':'Point haut du toit',map.rendered3D&&obj.peak?fmt(Math.round(obj.peak*10)/10)+' m NGF':null],['Emprise',fmt(p.m2)+' m²'],['Usage',p.u],['Niveaux, RDC inclus',p.e],['Altitude min. du sol',p.a?fmt(p.a)+' m':null],['Précision altimétrique',p.p?fmt(p.p)+' m':null]]
 el.innerHTML=`<button class="ico" aria-label="Fermer">${icon('x',17)}</button><h3>${icon('box',18)} ${esc(p.n==='Indifférenciée'?'Bâtiment':p.n)}</h3><small>${esc(city?.name)} · IGN BD TOPO®</small><dl>${spec.filter(v=>v[1]).map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${p.estim?'<small>Médiane des hauteurs pour cet usage.</small>':''}`
 el.querySelector('button').onclick=()=>{inspect(null);$('#canvas').focus({preventScroll:true})}
}
let pinEls={}
function preparePins(){
 for(const p of places){
  const [,label,i,color]=cats[p.category],e=document.createElement('button')
  e.type='button';e.className='pin';e.style.setProperty('--pin',color);e.dataset.open=p.id
  e.setAttribute('aria-label',p.name+', '+label);e.hidden=true
  e.innerHTML=`<span class="drop">${icon(i,20)}</span><span class="pin-label">${esc(p.name)}</span>`
  $('#markers').append(e);pinEls[p.id]=e
 }
}
function drawPins(pending){
 syncWallButton();map.announce?.()
 const boost=$('#relief-factor')
 boost.hidden=map.exaggeration===1||!map.layers.relief||map.pitch<.005
 if(!boost.hidden)boost.textContent='Relief × '+fmt(map.exaggeration)

 const {w,h,s,angle,pitch,layers}=map
 streetStatus()
 $('#structures span').textContent=layers.cutaway?'Coupe active':'Ouvrages'
 $('#structures').classList.toggle('section-on',layers.cutaway)
 $('#structures').title=layers.cutaway?'Ponts et voirie · Désactiver la coupe dans le menu':'Explorer les ponts, tunnels et échangeurs'
 const step=map.model.getStep(map.X,map.Y),height=map.model.get(map.X,map.Y)
 $('#map').classList.toggle('aerial',layers.photo)
 $('#relief span').textContent=step?'LiDAR HD · '+fmt(Math.round(height*10)/10)+' m':'Relief LiDAR HD'
 $('#relief').title=step?'Altitude du sol au centre en m NGF · Grille de '+step+' m':'Relief LiDAR HD'
 $('#relief').setAttribute('aria-label',$('#relief span').textContent+' · altitude du sol au centre')
 $('#environment').hidden=!!map?.wall||!$('#building').hidden||!$('#legend').hidden||!$('#water-window').hidden
 if(sort==='distance'&&!map.moving&&!selected&&(map.orderedX!==map.X||map.orderedY!==map.Y)){map.orderedX=map.X;map.orderedY=map.Y;renderList()}
 const city=map.at(map.X,map.Y)
 $('#cities span').textContent=s<.037?'Métropole':city?.name||'Communes'
 $('#north span').style.transform='rotate('+angle+'rad)'
 $('#volume').setAttribute('aria-pressed',String(pitch>.02));$('#flat').setAttribute('aria-pressed',String(pitch<=.02))
 $('#status').hidden=!pending||map.moving
 const message=layers.photo||pitch>.005?'Chargement du relief…':'Chargement de la carte…'
 if($('#status').textContent!==message)$('#status').textContent=message
 const len=[10,20,50,100,200,500,1000,2000,5000,10000].filter(n=>n*s<=105).pop()||10
 $('#scale').style.width=len*s+'px';$('#scale').textContent=len>=1000?len/1000+' km':len+' m'
 const pad=mobile()?46:54,boxes=[mobile()?[8,58,338,105]:[10,70,400,120]],placed=[],shown=new Set()
 let focus=places.find(p=>p.id===hover)||selected
 const framed=atSkyTarget()
 if(framed)boxes.push([w*.25,h*.34,w*.75,h*.66])
 if(layers.pins&&!map.wall&&!map.streetCompare){
  const pool=focus?[focus,...filtered.filter(p=>p!==focus)]:filtered
  for(const p of pool){
   const [x,y]=map.screen(p.X,p.Y),active=p===focus
   if(mark&&selected&&active)continue
   if(framed&&!active&&Math.abs(x-w/2)<w*.32&&Math.abs(y-h/2)<h*.33)continue
   if(x< -14||y<0||x>w+14||y>h+44)continue
   if(!active&&(x<16||y<40||x>w-16||y>h+8))continue
   if(document.body.classList.contains('natif')&&x>w-92&&y<350)continue
   if(!active&&x<(mobile()?300:514)&&y>h-91)continue
   if(!active&&((x>w-75&&y>h-(mobile()?245:390))||(y<(mobile()?130:151)&&(x<304||x>w-240))))continue
   if(!active&&placed.some(k=>Math.hypot(x-k.x,y-k.y)<pad+(k.active?14:0)))continue
   const e=pinEls[p.id]
   e.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
   e.hidden=false
   e.classList.toggle('chosen',active)
   shown.add(p.id);placed.push({x,y,p,e,active})
   boxes.push([x-22,y-45,x+22,y+3])
  }
 }
 for(const p of places)if(!shown.has(p.id)&&!pinEls[p.id].hidden)pinEls[p.id].hidden=true
 let captions=0
 for(const {x,y,p,e,active} of placed){
  const width=p.name.length*3.48+10
  const allowed=active||(!focus&&s>=.14&&((captions<3&&['chateau-angers','jardin-plantes','cathedrale','quai','saint-jean'].includes(p.id))||(filtered.length<10&&captions<4)))
  let ok=allowed&&(active||x>width+5&&x<w-width-4&&y<h-28&&!boxes.some(([l,t,r,b])=>x+width>l&&x-width<r&&y+28>t&&y+5<b))
  e.classList.toggle('caption',ok)
  if(ok){captions++;boxes.push([x-width,y+2,x+width,y+28])}
 }
 const poi=$('#target')
 if(mark){const [x,y]=map.screen(...plane(mark));poi.style.transform='translate('+x+'px,'+y+'px)';poi.hidden=false}
 else poi.hidden=true
 if(map.workTarget){
  const [x,y]=map.screen(...map.workTarget)
  if(Math.abs(x-w*.5)<w*.1&&Math.abs(y-h*.5)<h*.1)boxes.push([w*.26,h*.39,w*.74,h*.61])
  else if(!map.moving)map.workTarget=null
 }
 return boxes
}
function goCity(code){
 exitSky()
 const c=cities.find(c=>c.code===code)
 $('#canvas').focus({preventScroll:true})
 back(false);resetList();closePop();inspect(null);panel.classList.remove('expanded')
 if(!c){map.layers.photo=false;map.fit()}
 else{map.fly(c.center,code==='49007'?.59:.51);notice(c.name+' · '+fmt(stats.communes[c.name])+' objets bâtis')}
}
function closePop(restore=false){
 const name=!$('#city-window').hidden?'#cities':!$('#layer-window').hidden?($('#sols').getAttribute('aria-expanded')==='true'?'#sols':$('#structures').getAttribute('aria-expanded')==='true'?'#structures':'#layers'):!$('#water-window').hidden?'#water':!$('#movement').hidden?'#navigator':''
 $('#movement').hidden=true
 $('#structures').setAttribute('aria-expanded','false');$('#sols').setAttribute('aria-expanded','false')
 $('#navigator').setAttribute('aria-expanded','false')
 $('#city-window').hidden=$('#layer-window').hidden=$('#water-window').hidden=true
 $('#water').setAttribute('aria-expanded','false')
 $('#environment').hidden=!!map?.wall||!$('#building').hidden||!$('#legend').hidden
 $('#cities').setAttribute('aria-expanded','false');$('#layers').setAttribute('aria-expanded','false')
 if(restore===true&&name)map.returnTo?.(name)
}
function cityPop(){
 const win=$('#city-window'),opened=!win.hidden;closePop();if(opened)return
 win.hidden=false;$('#cities').setAttribute('aria-expanded','true')
 win.innerHTML=`<h3>Les 29 communes</h3><input type="search" placeholder="Filtrer les communes" aria-label="Filtrer les communes"><div><button data-city="alm">${icon('scan',18)}Toute la métropole</button>${cities.slice().sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(c=>`<button data-city="${c.code}">${esc(c.name)}</button>`).join('')}</div>`
 let input=win.querySelector('input');input.focus()
 input.oninput=()=>win.querySelectorAll('[data-city]').forEach(e=>e.hidden=!norm(e.textContent).includes(norm(input.value)))
 input.onkeydown=e=>{if(e.key==='Enter')win.querySelector('[data-city]:not([hidden])')?.click()
 }
 win.insertAdjacentHTML('beforeend',`<button class="exit" aria-label="Fermer les communes">${icon('x',18)}</button>`)
 win.querySelector('.exit').onclick=()=>{closePop(true)}
}
// Named views keep the two bores of the A11 and the D323 grade separations
// discoverable even on a small screen. Angles in degrees, scale at 1160 px.
const walksByBridge={"andard":"7926,2528.7,80","eperviere":"3156,-4531.6,124","beaucouze":"-5128,-2750,173","ecouflant":"2400,-2895,158","angers":"1391,-2312,352","segre":"855,-2517,136","pruniers":"-3165,2839.1,114"}
const worksViews=[
 ["andard", "Route d’Andard", "Trélazé · Double voie ferrée", -0.44917845, 47.44736657, 8.06, 21, 36],
 ["eperviere", "Viaduc de l’Épervière", "Boulevard de l’Épervière · Arches en pierre", -0.51268733, 47.51053431, 8.53, 49, 38],
 ["beaucouze", "Échangeur de Beaucouzé", "A11 et D 775 · Giratoire sur deux ponts", -0.62294746, 47.49413219, 5.61, 36, 37],
 ["ecouflant", "L’Océane à Écouflant", "A11 · Au-dessus des voies ferrées", -0.52290669, 47.49564962, 6.64, 349, 38],
 ["angers", "Bretelles de l’A11 à Angers", "Chemin en contrebas de l’autoroute", -0.53658123, 47.49102535, 7.9, 353, 38],
 ["segre", "Pont de Segré", "Ancienne voie ferrée · Treillis métallique", -0.54321252, 47.4922735, 6.0, 334, 52],
 ["pruniers", "Pont de Pruniers", "Bouchemaine · Passerelle sur la Maine", -0.59627612, 47.44425697, 5.72, 358, 50],

 ['berges','Berges au pied du château','D 323 · Quais de Maine',-.55926,47.47168,2.4,-37,53],
 ['verdun','Pont de Verdun','Angers · Piles et arches',-.55841,47.47323,7.8,-44,62],
 ['ligny','Quai de Ligny','D 323 · Entrée du souterrain',-.55818,47.47243,7.5,-43,58],
 ['maine','Sous le quai René-Bazin','D 323 · Vue en coupe',-.55722,47.47307,3.8,31,26,true],
 ['basse','Trémie de la Basse-Chaîne','D 323 · Boulevard de Gaulle',-.56225,47.47003,5.1,-58,51],
 ['arts','Pont des Arts et Métiers','Voies du tramway',-.5574,47.47410,6.3,25,54],
 ['confluences','Pont Confluences','Arche du tramway',-.55220,47.48033,3.45,-23,62],
 ['viaduc','Viaduc de la Maine','A11 · Au nord d’Angers',-.54461,47.49177,1.56,24,55],
 ['tunnel','Angers–Avrillé, tête est','A11 · Tranchée couverte',-.57024,47.49394,8,66,59],
 ['coupe','Sous la couverture','A11 · Vue en coupe',-.57024,47.49394,5,21,28,true],
 ['ouest','Angers–Avrillé, tête ouest','A11 · Portails décalés',-.59118,47.49062,5.5,-87,61],
 ['rocade','Trémie d’Estienne d’Orves','Accès à la rocade',-.52155,47.45933,3.5,-84,53],
 ['echangeur','Jonction A11 et A87','Bretelles et voies rapides',-.50164,47.50315,.88,10,38],
 ['troussebouc','Échangeur de Troussebouc','A11 · D 963',-.68789,47.4655,.97,-11,47],
 ['dumnacus','Pont Dumnacus','Les Ponts-de-Cé · Loire',-.52359,47.42114,3,-80,57],
 ['suspendu','Pont de Bouchemaine','Pont suspendu sur la Maine',-.608526,47.420348,4,-30,62]
]
const tourSols=[{"id":"saintaubin","title":"Hauts de Saint-Aubin","caption":"Ligne aérienne et traversée piétonne","x":-1178,"y":-2557,"wgs":[-0.5706546,47.4929649],"scale":23,"angle":-25,"pitch":54},{"id":"feux","title":"Place Monprofit","caption":"Feux, traversées et flèches","x":-941,"y":-490,"wgs":[-0.5675051,47.4744016],"scale":19,"angle":11,"pitch":49},{"id":"catenaire","title":"Caténaires · Angers","caption":"Mâts, traverses et fils porteurs","x":1496,"y":412,"wgs":[-0.5351194,47.4662988],"scale":21,"angle":12,"pitch":55},{"id":"trente","title":"Rue Beaurepaire · Angers","caption":"Rappel de vitesse sur la chaussée","x":-395,"y":-493,"wgs":[-0.5602492,47.4744285],"scale":20,"angle":7,"pitch":28},{"id":"damier","title":"Carrefour Monprofit","caption":"Damier blanc de la voie réservée","x":-914,"y":-469,"wgs":[-0.5671463,47.4742129],"scale":18,"angle":8,"pitch":35},{"id":"lac","title":"Tramway · Angers","caption":"Fil de contact et éclairage public","x":22,"y":-1934,"wgs":[-0.5547076,47.4873705],"scale":23,"angle":-58,"pitch":56},{"id":"chevrons","title":"A87 · Saint-Barthélemy-d’Anjou","caption":"Chevrons et hachures de séparation","x":3022,"y":219,"wgs":[-0.5148402,47.4680327],"scale":13,"angle":-15,"pitch":21},{"id":"abris","title":"Place du Ralliement","caption":"Abris de tramway et parement en pierre","x":248,"y":-128,"wgs":[-0.5517043,47.4711498],"scale":19,"angle":4,"pitch":50},{"id":"m065","title":"Place Monprofit · Angers","x":-947,"y":-485,"scale":7.25,"caption":"Marquages directionnels et passages zébrés","wgs":[-0.5675848,47.4743566],"pitch":28,"angle":-12},{"id":"ralliement","title":"Place du Ralliement","caption":"Dallage, bassins et tramway","x":240,"y":-130,"scale":6,"pitch":33},{"id":"m004","title":"Rue du Maine × rue de Buffon · Angers","x":452,"y":-684,"scale":10.4,"caption":"Quatre traversées et bande d’arrêt","wgs":[-0.5489933,47.4761441]},{"id":"pilori","title":"Place du Pilori","caption":"Pavage et rues piétonnes","x":395,"y":-360,"scale":16,"pitch":7,"angle":30,"wgs":[-0.5497508,47.4732338]},{"id":"mairie","title":"Rue du Mail · Angers","x":586,"y":-158,"scale":11,"caption":"Passage au droit de la mairie","wgs":[-0.5472126,47.4714193]},{"id":"kennedy","title":"Place du Président-Kennedy","caption":"Statue du roi René et parvis","x":-242,"y":88,"scale":8,"pitch":26},{"id":"m019","title":"A87 · Saint-Barthélemy-d’Anjou","x":3033,"y":205,"scale":7,"caption":"Hachures et jonction de bretelles","wgs":[-0.514694,47.4681584]},{"id":"avrille","title":"D 775 · Avrillé","caption":"Voies et bretelles séparées","x":-5076,"y":-2772,"scale":5,"angle":-12,"pitch":24},{"id":"m100","title":"A11 · secteur de Troussebouc","x":-9961,"y":277,"scale":6,"caption":"Large chaussée à files multiples","wgs":[-0.6873733,47.4675116]},{"id":"m018","title":"Moulin Marcille · Les Ponts-de-Cé","x":3384,"y":3600,"scale":3.25,"caption":"Giratoires et échangeur","wgs":[-0.5100295,47.4376507]},{"id":"a11","title":"Hauts-Saint-Aubin · Angers","x":-1181,"y":-2557,"scale":8,"caption":"Bande cyclable et passage zébré","wgs":[-0.5706945,47.4929649]},{"id":"basse","title":"Basse-Chaîne · Angers","x":-545,"y":-18,"scale":8,"caption":"Carrefour, traversée et trémie","wgs":[-0.5622426,47.4701617]},{"id":"rue-m004-cross","title":"Rue du Maine et rue de Buffon","caption":"Bandes piétonnes, ligne d’arrêt et espace réservé aux vélos.","x":458.71,"y":-681.06,"scale":10,"angle":-36,"hidden":true},{"id":"rue-mairie-cross","title":"Rue du Mail","caption":"Passage piéton à l’angle de l’hôtel de ville.","x":585.17,"y":-158.51,"scale":10,"angle":-290,"hidden":true},{"id":"rue-carnot-cross","title":"Quai Félix-Faure","caption":"Passages obliques, îlot et pictogramme vélo.","x":133.81,"y":-827.66,"scale":10,"angle":-31,"hidden":true},{"id":"rue-basse-cross","title":"Pont de la Basse-Chaîne","caption":"Flèches de direction, passage et piste cyclable. Une ligne jaune est visible sur le cliché.","x":-545.18,"y":-17.89,"scale":10,"angle":-297,"hidden":true},{"id":"rue-a11-cross","title":"Avenue des Hauts-Saint-Aubin","caption":"Passage piéton et bande cyclable.","x":-1180.65,"y":-2556.94,"scale":10,"angle":-152,"hidden":true},{"id":"rue-a11","title":"A11 · Entrée est","caption":"Lignes de rive et changement de file à l’entrée de la tranchée couverte.","x":-1149.36,"y":-2669.77,"scale":10,"angle":-244,"hidden":true},{"id":"rue-m005","title":"Bretelle de la D 775","caption":"Zébras et lignes de rive à la jonction des bretelles.","x":-5101.42,"y":-2786.76,"scale":10,"angle":-352,"hidden":true},{"id":"rue-m034","title":"Chemin du Champ des Martyrs","caption":"Pictogramme vélo et intersection avec le tramway.","x":-1711.46,"y":-2527.32,"scale":10,"angle":-52,"hidden":true},{"id":"rue-m011","title":"Jonction A11 et A87","caption":"Bande continue et pointillés sous les tabliers.","x":3940.82,"y":-3600.5,"scale":10,"angle":-270,"hidden":true},{"id":"rue-m019","title":"A87 · Bretelle","caption":"Zone hachurée et balises souples à la jonction des voies.","x":3033.08,"y":204.56,"scale":10,"angle":-33,"hidden":true},{"id":"c49007","title":"Angers","caption":"Vue locale de la voirie","x":432,"y":-648,"scale":4.2,"hidden":true},{"id":"c49015","title":"Avrillé","caption":"Vue locale de la voirie","x":-5076,"y":-2772,"scale":4.2,"hidden":true},{"id":"c49020","title":"Beaucouzé","caption":"Vue locale de la voirie","x":-4644,"y":-396,"scale":4.2,"hidden":true},{"id":"c49035","title":"Bouchemaine","caption":"Vue locale de la voirie","x":-4392,"y":2196,"scale":4.2,"hidden":true},{"id":"c49048","title":"Briollay","caption":"Vue locale de la voirie","x":3780,"y":-10620,"scale":4.2,"hidden":true},{"id":"c49028","title":"Béhuard","caption":"Vue locale de la voirie","x":-7236,"y":10404,"scale":4.2,"hidden":true},{"id":"c49055","title":"Cantenay-Épinard","caption":"Vue locale de la voirie","x":-540,"y":-6948,"scale":4.2,"hidden":true},{"id":"c49135","title":"Feneu","caption":"Vue locale de la voirie","x":-3132,"y":-10620,"scale":4.2,"hidden":true},{"id":"c49241","title":"Le Plessis-Grammoire","caption":"Vue locale de la voirie","x":9504,"y":-2772,"scale":4.2,"hidden":true},{"id":"c49246","title":"Les Ponts-de-Cé","caption":"Vue locale de la voirie","x":3384,"y":3600,"scale":4.2,"hidden":true},{"id":"c49307","title":"Loire-Authion","caption":"Vue locale de la voirie","x":14976,"y":-576,"scale":4.2,"hidden":true},{"id":"c49200","title":"Longuenée-en-Anjou","caption":"Vue locale de la voirie","x":-9216,"y":-10836,"scale":4.2,"hidden":true},{"id":"c49214","title":"Montreuil-Juigné","caption":"Vue locale de la voirie","x":-4248,"y":-6516,"scale":4.2,"hidden":true},{"id":"c49223","title":"Mûrs-Erigné","caption":"Vue locale de la voirie","x":864,"y":8712,"scale":4.2,"hidden":true},{"id":"c49377","title":"Rives-du-Loir-en-Anjou","caption":"Vue locale de la voirie","x":9468,"y":-5472,"scale":4.2,"hidden":true},{"id":"c49267","title":"Saint-Barthélemy-d'Anjou","caption":"Vue locale de la voirie","x":3024,"y":216,"scale":4.2,"hidden":true},{"id":"c49271","title":"Saint-Clément-de-la-Place","caption":"Vue locale de la voirie","x":-14292,"y":-6660,"scale":4.2,"hidden":true},{"id":"c49294","title":"Saint-Lambert-la-Potherie","caption":"Vue locale de la voirie","x":-10656,"y":-288,"scale":4.2,"hidden":true},{"id":"c49298","title":"Saint-Léger-de-Linières","caption":"Vue locale de la voirie","x":-7776,"y":1332,"scale":4.2,"hidden":true},{"id":"c49306","title":"Saint-Martin-du-Fouilloux","caption":"Vue locale de la voirie","x":-10872,"y":3564,"scale":4.2,"hidden":true},{"id":"c49278","title":"Sainte-Gemmes-sur-Loire","caption":"Vue locale de la voirie","x":180,"y":2916,"scale":4.2,"hidden":true},{"id":"c49326","title":"Sarrigné","caption":"Vue locale de la voirie","x":12780,"y":-3564,"scale":4.2,"hidden":true},{"id":"c49329","title":"Savennières","caption":"Vue locale de la voirie","x":-7560,"y":9864,"scale":4.2,"hidden":true},{"id":"c49338","title":"Soulaines-sur-Aubance","caption":"Vue locale de la voirie","x":2268,"y":14292,"scale":4.2,"hidden":true},{"id":"c49339","title":"Soulaire-et-Bourg","caption":"Vue locale de la voirie","x":180,"y":-11268,"scale":4.2,"hidden":true},{"id":"c49353","title":"Trélazé","caption":"Vue locale de la voirie","x":3024,"y":1692,"scale":4.2,"hidden":true},{"id":"c49323","title":"Verrières-en-Anjou","caption":"Vue locale de la voirie","x":4284,"y":-2736,"scale":4.2,"hidden":true},{"id":"c49129","title":"Écouflant","caption":"Vue locale de la voirie","x":3960,"y":-3600,"scale":4.2,"hidden":true},{"id":"c49130","title":"Écuillé","caption":"Vue locale de la voirie","x":-684,"y":-16848,"scale":4.2,"hidden":true},{"id":"controle-m065","title":"Place Monprofit","scale":15,"angle":0,"pitch":20,"caption":"Le damier de la voie réservée se distingue des bandes piétonnes parallèles. Son motif traverse le carrefour.","x":-910.42,"y":-480.23,"wgs":[-0.5670987,47.4743138],"hidden":true},{"id":"controle-m064","title":"Rue Beaurepaire","scale":15,"angle":0,"pitch":20,"caption":"Le nombre 30 est peint dans un cercle à proximité des rails. Le marquage circulaire est également lisible sur la vue aérienne.","x":-403.58,"y":-491.93,"wgs":[-0.5603632,47.4744189],"hidden":true},{"id":"controle-m019","title":"Bretelle de l’échangeur","scale":15,"angle":0,"pitch":20,"caption":"Les hachures obliques séparent la bretelle de la voie principale. Le cliché montre aussi des balises souples.","x":3032.03,"y":210.82,"wgs":[-0.5147069,47.4681061],"hidden":true},{"id":"controle-m054","title":"Carrefour des 3 Sœurs","scale":15,"angle":0,"pitch":20,"caption":"L’entrée du giratoire porte une ligne discontinue de cédez-le-passage. Une traversée matérialisée la précède près de l’îlot.","x":11055.83,"y":537.08,"wgs":[-0.4080773,47.4651751],"hidden":true},{"id":"controle-m021","title":"Boulevard Robert d’Arbrissel","scale":15,"angle":0,"pitch":20,"caption":"Un passage piéton étroit coupe l’accès au stationnement. La plateforme du tram longe la chaussée de l’autre côté.","x":120.83,"y":2914.12,"wgs":[-0.5533943,47.4438155],"hidden":true},{"id":"controle-a11","title":"Avenue des Hauts Saint-Aubin","scale":15,"angle":0,"pitch":20,"caption":"Les bandes du passage s’arrêtent sur le refuge voisin de la plateforme du tram. Le cliché confirme la présence de feux dans ce secteur.","x":-1180.78,"y":-2557.53,"wgs":[-0.5706916,47.4929697],"hidden":true},{"id":"controle-m031","title":"Pont à Trélazé","scale":15,"angle":0,"pitch":20,"caption":"Deux lignes blanches continues délimitent un séparateur étroit sur le pont. Des balises se distinguent au niveau de la chaussée.","x":3017.93,"y":1715.62,"wgs":[-0.5148943,47.4545861],"hidden":true},{"id":"controle-basse","title":"Boulevard du Général de Gaulle","scale":15,"angle":0,"pitch":20,"caption":"Une succession de bandes blanches traverse le boulevard au pied du château. Le refuge sépare les chaussées.","x":-503.33,"y":24.92,"wgs":[-0.5616888,47.4697761],"hidden":true}]
const surfaceMode=()=>map.layers.groundPhoto?'photo':map.layers.recorded?'peinture':'dessin'
const streetShots=[{"id":"controle-m065","title":"Place Monprofit","caption":"Le damier de la voie réservée se distingue des bandes piétonnes parallèles. Son motif traverse le carrefour.","author":"mw014","url":"https://panoramax.ign.fr/#pic=2b2ba484-a1e0-44f9-8c5e-6446646bca5e","file":"controle-m065.jpg","date":"2026-06-20"},{"id":"controle-m064","title":"Rue Beaurepaire","caption":"Le nombre 30 est peint dans un cercle à proximité des rails. Le marquage circulaire est également lisible sur la vue aérienne.","author":"mw014","url":"https://panoramax.ign.fr/#pic=97d29612-8c1c-40e5-9641-f6e9e63e2bc9","file":"controle-m064.jpg","date":"2026-05-08"},{"id":"controle-m019","title":"Bretelle de l’échangeur","caption":"Les hachures obliques séparent la bretelle de la voie principale. Le cliché montre aussi des balises souples.","author":"mw014","url":"https://panoramax.ign.fr/#pic=db54506c-3912-4d4a-924f-5e20c11346b6","file":"controle-m019.jpg","date":"2026-05-08"},{"id":"controle-m054","title":"Carrefour des 3 Sœurs","caption":"L’entrée du giratoire porte une ligne discontinue de cédez-le-passage. Une traversée matérialisée la précède près de l’îlot.","author":"mw014","url":"https://panoramax.ign.fr/#pic=192cc368-c1eb-4f12-b058-8556b0c09dfd","file":"controle-m054.jpg","date":"2026-10-21"},{"id":"controle-m021","title":"Boulevard Robert d’Arbrissel","caption":"Un passage piéton étroit coupe l’accès au stationnement. La plateforme du tram longe la chaussée de l’autre côté.","author":"mw014","url":"https://panoramax.ign.fr/#pic=c0efd1da-7094-469e-a3c7-52572464ddf3","file":"controle-m021.jpg","date":"2026-07-09"},{"id":"controle-a11","title":"Avenue des Hauts Saint-Aubin","caption":"Les bandes du passage s’arrêtent sur le refuge voisin de la plateforme du tram. Le cliché confirme la présence de feux dans ce secteur.","author":"mw014","url":"https://panoramax.ign.fr/#pic=97db770f-70c8-40d4-84fc-0c6e0a457b3f","file":"controle-a11.jpg","date":"2026-05-08"},{"id":"controle-m031","title":"Pont à Trélazé","caption":"Deux lignes blanches continues délimitent un séparateur étroit sur le pont. Des balises se distinguent au niveau de la chaussée.","author":"mw014","url":"https://panoramax.ign.fr/#pic=74368fe9-7725-4c44-8299-1e14218f090b","file":"controle-m031.jpg","date":"2026-08-19"},{"id":"controle-basse","title":"Boulevard du Général de Gaulle","caption":"Une succession de bandes blanches traverse le boulevard au pied du château. Le refuge sépare les chaussées.","author":"mw014","url":"https://panoramax.ign.fr/#pic=dc3e48e4-d4a8-47fa-9cb2-ce1eebd29529","file":"controle-basse.jpg","date":"2026-06-20"}]
function infoSol(){
 const l=map.layers,o=map.streets,info=o.info
 if(l.photo)return 'Vue aérienne complète'
 if(!l.streets)return 'Détails de voirie masqués'
 if(l.light||map.s<1.55)return 'Zoomez sur une rue'
 if(l.groundPhoto&&map.s<2.8||l.recorded&&map.s<1.8)return 'Zoomez pour voir la texture'
 if(o.pending||map.moving)return 'Chargement des sols…'
 if(l.groundPhoto)return info?.ortho?'Photo IGN au centre':o.online?'Recherche de la photo…':'Photo indisponible au centre'
 if(!info)return 'Détail indisponible au centre'
 if(info.extracted)return l.recorded?'Traces IGN détectées':'Dessin et traces IGN'
 return l.recorded?'Hors des relevés IGN':'Dessin cartographique'
}
function streetStatus(){
 const strip=$('#compare-surface'),open=$('#sols').getAttribute('aria-expanded')==='true'
 strip.hidden=!map.streetCompare||map.layers.photo||!!map.wall
 if(strip.hidden&&!open)return
 const mode=surfaceMode(),msg=infoSol()
 for(const b of document.querySelectorAll('[data-ground]'))b.setAttribute('aria-pressed',String(b.dataset.ground===mode))
 const badge=$('#coverage-street')
 if(msg!==badge.textContent)badge.textContent=msg
 if(!open)return
 const road=map.streets.info?.road
 const orig=k=>k==='ALM'?'ALM–IGN':['OSM','width'].includes(k)?'OSM':'estimation'
 let attr=''
 if(road){
  const n=road.n||1
  attr=`<strong>${esc(road.name||road.ref||'Chaussée la plus proche')}</strong>${n} voie${n>1?'s':''} (${orig(road.nn)}) · ${fmt(road.w)} m (${orig(road.wn)})<br>`
 }else if(map.s>1.55&&!map.moving)attr='<strong>Aucune chaussée à moins de 24 m</strong>'
 const node=$('#street-card')
 if(node){
  const n=map.streets.info?.items
  node.innerHTML=attr+esc(msg)+(n&&map.s>=1.8&&!map.moving&&map.layers.streets&&!map.layers.photo?'<br>'+n+' équipement'+(n>1?'s':'')+' à moins de 35 m du centre':'')
 }
}
function endCompare(){
 map.streetCompare=false
 Object.assign(map.layers,{groundPhoto:false,recorded:false,bikes:false})
 $('#compare-surface').hidden=true
 const u=new URL(window.location.href)
 if(u.searchParams.has('sol')){
  u.searchParams.delete('sol');u.searchParams.delete('fond')
  try{window.history.replaceState(window.history.state,'',u.href)}catch{}
 }
}
function setMode(mode,zoom=true){
 map.detail();map.lastPhoto=null;map.streetCompare=true
 Object.assign(map.layers,{photo:false,streets:true,groundPhoto:mode==='photo',recorded:mode==='peinture'})
 const target=mode==='photo'?4.8:mode==='peinture'?4.2:3.3
 if(zoom&&map.s<(mode==='photo'?2.8:1.8))map.change({scale:target})
 else map.redraw()
}
function visitStreet(id,entry=false,mode='dessin'){
 const view=tourSols.find(v=>v.id===id)
 if(!view)return
 exitSky();back(false);inspect(null);closePop();panel.classList.remove('expanded')
 map.workTarget=null;map.exaggeration=1
 Object.assign(map.layers,{cutaway:false,relief:true,heights:false,bikes:false})
 $('#legend').hidden=true
 setMode(mode,false)
 const s=Math.max(mode==='photo'?3.15:2.1,view.scale*Math.max(.58,Math.min(map.w/1060,map.h/610,1.3)))
 map.fly(wgs([view.x,view.y]),s,(view.angle||0)*Math.PI/180,(view.pitch||0)*Math.PI/180,entry)
 if(!entry)map.returnTo('#sols')
 notice(view.title+' · '+view.caption)
}
function streetPop(){
 closePop();finishWall(false);inspect(null)
 const win=$('#layer-window')
 win.setAttribute('aria-label','Sols et voies')
 win.hidden=false;$('#sols').setAttribute('aria-expanded','true')
 win.innerHTML=`<h3>Sols et voies</h3><button class="exit" aria-label="Fermer les sols et voies">${icon('x',18)}</button>
 <button id="open-walk" aria-haspopup="dialog">Marcher ici en 3D ↗</button><a class="pref" href="comparaison.html">Comparer les 29 communes</a><div id="street-card"></div>
 <div class="surface-switch" role="group" aria-label="Rendu de la voirie">${groundButtons()}</div>
 <small>Le dessin complète les traces détectées sur 998 vues IGN. « Traces » ne garde que ces détections pour la peinture au sol. « Photo » projette le cliché sur les surfaces au sol.</small>
 <button data-layer="streets" aria-pressed="${map.layers.streets}">Sols détaillés<span></span></button>
 <button data-layer="furniture" aria-pressed="${map.layers.furniture}">Mobilier et feux<span></span></button>
 <button data-layer="contact" aria-pressed="${map.layers.contact}">Lignes aériennes<span></span></button>
 <button data-layer="bikes" aria-pressed="${map.layers.bikes}">Réseau vélo ALM<span></span></button>
 <small id="cycle-key" ${map.layers.bikes?'':'hidden'}><b>Violet</b> voie partagée · <b>Bleu</b> bande · <b>Vert</b> autre aménagement</small>
 <details class="street-shots"><summary>Comparer avec 8 photos de rue</summary>
 ${streetShots.map(v=>`<figure><button data-street-shot="${v.id}"><img width="260" height="130" loading="lazy" src="data/rue/${v.file}" alt=""><strong>${esc(v.title)} · Voir sur la carte</strong></button><figcaption>${esc(v.caption)} <a href="${esc(v.url)}" target="_blank" rel="noopener">Panoramax · ${esc(v.author)} · ${v.date}</a></figcaption></figure>`).join('')}</details>
 <a class="pref" href="rapport-v8.pdf" target="_blank" rel="noopener">Vue piétonne · Compte rendu PDF</a>
 <a class="pref" href="sols-v6.html" target="_blank" rel="noopener">Couverture des 29 communes et photos</a>
 <label for="sol-ville">Accès par commune</label>
 <div id="select-town"><select id="sol-ville">${tourSols.filter(v=>v.id.startsWith('c4')).sort((a,b)=>a.title.localeCompare(b.title,'fr')).map(v=>`<option value="${v.id}">${esc(v.title)}</option>`).join('')}</select><button id="town-open">Voir</button></div>
 <h4 class="layer-label">Lieux à explorer</h4>
 ${tourSols.filter(v=>!v.hidden).map(v=>`<button data-sol="${v.id}"><img src="data/vues/sol-${v.id}.webp" width="57" height="51" alt=""><span><strong>${esc(v.title)}</strong><small>${esc(v.caption)}</small></span></button>`).join('')}`
 const sync=()=>{
  for(const b of win.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',String(map.layers[b.dataset.layer]))
  $('#cycle-key').hidden=!map.layers.bikes
  streetStatus()
 }
 win.scrollTop=0
 win.querySelector('.exit').onclick=()=>closePop(true)
 const city=$('#sol-ville'),at=map.at(map.X,map.Y)
 const here=[...city.options].find(v=>v.textContent===at?.name)
 if(here)here.selected=true
 $('#town-open').onclick=()=>visitStreet(city.value,false,surfaceMode())
 for(const b of win.querySelectorAll('[data-street-shot]'))b.onclick=()=>visitStreet(b.dataset.streetShot)
 for(const b of win.querySelectorAll('[data-sol]'))b.onclick=()=>visitStreet(b.dataset.sol)
 for(const b of win.querySelectorAll('[data-ground]'))b.onclick=()=>{setMode(b.dataset.ground);closePop(true)}
 for(const b of win.querySelectorAll('[data-layer]'))b.onclick=()=>{
  const k=b.dataset.layer,on=!map.layers[k]
  map.layers[k]=on
  if(k==='streets'&&!on)endCompare()
  if(on){map.detail();map.layers.streets=true;map.layers.photo=false;if(map.s<(k==='bikes'?.76:2.4))map.change({scale:k==='bikes'?2.4:5.5})}
  sync();map.redraw()
 }
 sync();win.querySelector('[data-ground]').focus({preventScroll:true})
}
function groundButtons(){
 return '<button data-ground="dessin">Dessin</button><button data-ground="peinture" title="Marquages extraits des vues IGN">Traces</button><button data-ground="photo">Photo IGN</button>'
}
function groundEvents(){
 const bar=$('#compare-surface')
 bar.innerHTML=`<span id="coverage-street" role="status"></span><div class="surface-switch" role="group" aria-label="Comparer les sols">${groundButtons()}<button id="leave-ground" aria-label="Fermer le comparateur">${icon('x',17)}</button></div>`
 $('#leave-ground').onclick=()=>{endCompare();map.redraw();map.returnTo('#sols')}
 for(const b of bar.querySelectorAll('[data-ground]'))b.onclick=()=>setMode(b.dataset.ground)
 $('#sols').onclick=()=>$('#sols').getAttribute('aria-expanded')==='true'?closePop(true):streetPop()
}

function visitWork(id,arrival=false){
 const v=worksViews.find(row=>row[0]===id)
 if(!v)return
 exitSky();endCompare()
 const [,title,note,x,y,zoom,angle,pitch,cutaway=false]=v
 const vertical=arrival&&new URLSearchParams(window.location.search).get('vue')==='plan'
 back(false);inspect(null);closePop();panel.classList.remove('expanded')
 map.detail();map.exaggeration=1
 Object.assign(map.layers,{cutaway,photo:false,relief:true,heights:false})
 $('#legend').hidden=true
 map.lastPhoto=null
 map.fly([x,y],zoom*Math.min(1.2,Math.max(.39,Math.min(map.w/1160,map.h/670))),angle*Math.PI/180,vertical?0:pitch*Math.PI/180,arrival)
 map.workTarget=plane([x,y])
 if(!arrival)map.returnTo('#structures')
 notice(title+' · '+note)
}
function worksPop(){
 closePop();finishWall(false);inspect(null)
 const win=$('#layer-window')
 win.setAttribute('aria-label','Ponts et voirie')
 win.hidden=false;$('#structures').setAttribute('aria-expanded','true')
 win.innerHTML=`<h3>Ponts et voirie</h3><button class="exit" aria-label="Fermer les ouvrages">${icon('x',18)}</button>
 <button data-layer="cutaway" aria-pressed="${map.layers.cutaway}">Coupe des tunnels<span></span></button>
 <small>La coupe ouvre le terrain le long des tubes. Les bords orange signalent la partie souterraine. Les profondeurs sont indicatives.</small>
 <h4 class="layer-label">Ponts et viaducs</h4>
 ${worksViews.map(([id,title,sub])=>`${id==='berges'?'<h4 class="layer-label">Autres vues et souterrains</h4>':''}<button data-structure="${id}"><img width="54" height="48" alt="" src="data/vues/ouvrage-${id}.webp"><span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span></button>${walksByBridge[id]?`<a class="bridge-walk" href="./?rue=${walksByBridge[id]}" aria-label="Explorer en promenade · ${esc(title)}">${icon('route',16)}${id==='segre'||id==='pruniers'?'Sur la passerelle':'Sous le pont'}</a>`:''}`).join('')}
 <a class="pref" href="rapport-v5.html" target="_blank" rel="noopener">Voir les comparaisons</a><a class="pref" href="rapport-v5.pdf" target="_blank" rel="noopener">Rapport illustré (PDF)</a>`
 win.scrollTop=0
 win.querySelector('.exit').onclick=()=>closePop(true)
 const toggle=win.querySelector('[data-layer]')
 toggle.onclick=()=>{
  map.detail();map.layers.cutaway=!map.layers.cutaway
  toggle.setAttribute('aria-pressed',String(map.layers.cutaway))
  map.redraw()
 }
 for(const b of win.querySelectorAll('[data-structure]'))b.onclick=()=>visitWork(b.dataset.structure)
 toggle.focus({preventScroll:true})
}


function layerPop(){
 const win=$('#layer-window'),opened=!win.hidden&&$('#layers').getAttribute('aria-expanded')==='true';closePop();if(opened)return
 inspect(null);win.setAttribute('aria-label','Couches de la carte');win.hidden=false;$('#layers').setAttribute('aria-expanded','true')
 const groups=[
  ['Bâtiments et toits',[['buildings','Bâtiments','box'],['roofs','Toitures détaillées','house'],['smooth','Toits régularisés','layers-3'],['textures','Façades et voirie','camera'],['heights','Hauteur du bâti','ruler']]],
  ['Repères',[['pins','Lieux d’intérêt','map-pin'],['labels','Noms et rues','list'],['trams','Tramway','train-front'],['borders','Limites communales','map']]],
  ['Dans la rue',[['furniture','Mobilier et feux','map-pin'],['contact','Lignes aériennes','train-front']]],
  ['Paysage',[['photo','Vue photo IGN','image'],['relief','Relief LiDAR HD','mountain'],['shadows','Ombres','layers'],['trees','Arbres','trees']]]]
 const modeURL=new URL(window.location.href),mode=map.light?'complet':'leger'
 modeURL.searchParams.delete('sol');modeURL.searchParams.delete('fond');modeURL.searchParams.delete('ouvrage');modeURL.searchParams.delete('ciel');modeURL.searchParams.delete('vue');modeURL.searchParams.set('mode',mode)
 const tilt=Math.round(map.pitch*180/Math.PI)
 win.innerHTML=`<h3>Couches de la carte</h3><button class="exit" aria-label="Fermer les couches">${icon('x',18)}</button>
 <button id="open-streets">${icon("layers-3",18)}Sols et voies</button>
 <button id="open-structures">${icon('route',18)}Ponts et voirie</button>
 <a class="pref" id="start-mode" href="${esc(modeURL.href)}">${map.light?'Démarrer en 3D':'Démarrer en plan léger'}</a><small>${map.light?'La 3D et les horaires seront chargés dès l’ouverture.':'Le plan léger charge la 3D et le tram à la demande.'} Ce choix sera conservé sur cet appareil si possible.</small>
 ${groups.map(([group,items])=>`<h4 class="layer-label">${group}</h4>${items.map(([k,label,i])=>`<button data-layer="${k}" aria-pressed="${map.layers[k]}">${icon(i,18)}${label}<span></span></button>`).join('')}`).join('')}<label>Inclinaison <output>${tilt}°</output><input type="range" min="0" max="65" value="${tilt}"></label><label>Relief <output id="factor">× ${fmt(map.exaggeration)}</output><input id="exaggeration" type="range" min="1" max="3" step=".25" value="${map.exaggeration}"></label><small>× 1 conserve les dénivelés réels. Le facteur s’applique au sol uniquement.</small>`
 win.scrollTop=0
 $('#open-streets').onclick=streetPop;$('#open-structures').onclick=worksPop
 $('#start-mode').onclick=()=>{try{localStorage.setItem('angers-mode',mode)}catch{}}
 win.querySelector('.exit').onclick=()=>closePop(true)
 $('#open-streets').focus({preventScroll:true})
 const sync=()=>{
  win.querySelector('input').value=Math.round(map.pitch*180/Math.PI)
  win.querySelector('output').value=win.querySelector('input').value+'°'
  for(const b of win.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',String(map.layers[b.dataset.layer]))
  $('#legend').hidden=!map.layers.heights
 }
 $('#exaggeration').oninput=e=>{map.detail();map.exaggeration=+e.target.value;map.layers.relief=true;$('#factor').value='× '+fmt(map.exaggeration);if(!map.pitch)map.pitch=.76;sync();deferRender()}
 win.querySelector('input').oninput=e=>{map.anim++;if(+e.target.value)map.detail();map.pitch=e.target.value*Math.PI/180;sync();deferRender()}
 win.querySelectorAll('[data-layer]').forEach(e=>e.onclick=()=>{
  const k=e.dataset.layer,L=map.layers,on=!L[k]
  if(on&&['photo','relief','roofs','textures','shadows'].includes(k))map.detail()
  L[k]=on
  if(on&&(k==='furniture'||k==='contact')){
   map.detail();L.streets=true;L.photo=false
   if(map.s<2.4)map.change({scale:5.5})
  }
  if(k==='buildings'){
   if(!on){map.builtPrefs={heights:L.heights,roofs:L.roofs};L.heights=L.roofs=false;inspect(null)}
   else if(map.builtPrefs)Object.assign(L,map.builtPrefs)
  }
  if(on&&['roofs','textures','heights'].includes(k)&&!L.buildings){
   L.buildings=true;Object.assign(L,map.builtPrefs||{});L[k]=true
  }
  if(k==='trams'&&on)loadTransport()
  if(k==='photo'){endCompare();map.lastPhoto=null}
  if(on&&['relief','roofs','shadows','textures'].includes(k)&&map.pitch<.02)map.pitch=.83
  if(k==='heights'&&on&&map.s<.25)map.change({scale:.55})
  sync();map.redraw()
 })
}

let settled
function deferRender(){
 clearTimeout(settled);map.moving=true;map.redraw()
 settled=setTimeout(()=>{map.moving=false;map.redraw()},160)
}
function terrainPanel(){
 let model=map.model,step=model.getStep(map.X,map.Y),z=model.get(map.X,map.Y)
 const [lon,lat]=wgs([map.X,map.Y])
 let text=step?`<h2>Altitude du terrain</h2><p>Au centre de la carte, le sol ou l’eau se trouve à environ <strong>${fmt(Math.round(z))} m au-dessus du niveau de la mer</strong>. Sous un pont, ce chiffre indique le niveau en dessous du pont.</p><details><summary>Détail de la mesure</summary><p>${fmt(Math.round(z*10)/10)} m NGF-IGN69. Estimation entre les points du relevé LiDAR HD, espacés de ${step} m.</p></details>`:'<h2>Altitude du terrain</h2><p>La hauteur du sol est en cours de chargement ou indisponible ici.</p>'
 showDialog(text+`<p>${esc(map.at(map.X,map.Y)?.name||'Périphérie')} · ${lat.toFixed(5)}° N, ${Math.abs(lon).toFixed(5)}° O</p><p>Pour mesurer la hauteur d’un bâtiment, cliquez dessus ou placez-le au centre de la carte et appuyez sur Entrée.</p><button class="primary" id="cross">${icon('crosshair',17)}${ $('#center-point').hidden?'Afficher le viseur central':'Masquer le viseur central'}</button>`)
 $('#cross').onclick=()=>{$('#center-point').hidden=!$('#center-point').hidden;modal.close()}
}
let checkId=0
async function waterPanel(){
 const win=$('#water-window')
 if(!win.hidden){closePop();return}
 inspect(null);closePop();win.hidden=false;$('#environment').hidden=true
 $('#water').setAttribute('aria-expanded','true')
 win.innerHTML=`<button class="ico exit" aria-label="Fermer">${icon('x',18)}</button><h3>La Maine à Angers</h3><small>Station du pont de la Basse-Chaîne</small><div class="observation" aria-live="polite"></div><small>Hauteur par rapport au zéro de l’échelle de la station. Cette mesure ne donne pas la profondeur de la rivière.</small><div class="water-actions"><button class="primary" id="station">${icon('map-pin',16)}Voir la station</button><button id="refresh">Actualiser</button></div><small>${link('https://www.hydro.eaufrance.fr/stationhydro/M410191050/fiche','HydroPortail')} · ${link('https://www.vigicrues.gouv.fr/station/M410191050','Vigicrues')} · Hub’Eau</small>`
 win.querySelector('.exit').onclick=()=>closePop(true)
 win.querySelector('.exit').focus({preventScroll:true})
 $('#station').onclick=()=>{
  back(false);closePop();mark=[-.563072231,47.470105687];map.fly(mark,1.9,0,.68)
  notice('Station de la Basse-Chaîne')
 }
 const obs=win.querySelector('.observation'),button=$('#refresh')
 const valid=v=>v?.code_station==='M410191050'&&v.grandeur_hydro==='H'&&Number.isFinite(v.resultat_obs)&&Number.isFinite(Date.parse(v.date_obs))
 const refresh=async()=>{
  let id=++checkId,stored=null
  try{stored=JSON.parse(localStorage.getItem('angers-station'))}catch{}
  obs.textContent='Consultation de Hub’Eau…'
  button.disabled=true
  let value
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),6800)
  try{
   const r=await fetch('https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=M410191050&grandeur_hydro=H&size=1&sort=desc',{cache:'no-store',signal:ctl.signal})
   if(r.ok)value=(await r.json()).data?.[0]
  }catch{}finally{clearTimeout(timer);button.disabled=false}
  if(checkId!==id)return
  if(!value&&!station)try{
   const r=await fetch('./data/mesure.json')
   if(r.ok)station=await r.json()
  }catch{}
  if(checkId!==id)return
  let current=[value,stored,station?.data?.[0]].filter(valid).sort((a,b)=>Date.parse(b.date_obs)-Date.parse(a.date_obs))[0]
  if(!current){obs.textContent='Mesure indisponible. Réessayez dans quelques instants.';button.textContent='Réessayer';return}
  button.textContent='Actualiser'
  if(current===value)try{localStorage.setItem('angers-station',JSON.stringify(current))}catch{}
  let date=new Date(current.date_obs).toLocaleString('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'})
  obs.innerHTML=`<strong>${fmt3(current.resultat_obs/1000)} m</strong><small>${date} · heure de Paris</small><small>${current===value?'Dernière valeur reçue':'Donnée en mémoire · actualisation indisponible'} · ${current.libelle_statut==='Brute'?'mesure brute provisoire':esc(current.libelle_statut)}</small>`
 }
 button.onclick=refresh;await refresh()
}
const fmt3=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:3,maximumFractionDigits:3})

function showDialog(content,mini=false){
 $('#dialog-content').innerHTML=content;modal.classList.toggle('mini',mini);modal.showModal()
}
function about(){
 showDialog(`<h2>Sources et méthode</h2><p>Cette carte représente les 29 communes d’Angers Loire Métropole. Le fond du 26 décembre 2026 intègre les ouvrages routiers depuis le 27 décembre 2026. Le panneau La Maine consulte les observations horodatées de Hub’Eau. Le niveau d’eau affiché ne modifie pas le relief.</p>
 <h3>Explorer la carte</h3><p>Faites glisser la carte pour la déplacer et utilisez la molette ou deux doigts pour zoomer. Glissez avec le bouton droit ou Maj enfoncé pour incliner et tourner la vue. Au clavier, utilisez les flèches, les touches + et −, Q et D. Maj et les flèches permettent un déplacement fin. Alt et / ouvrent la recherche. Le menu Naviguer permet de se déplacer et de tourner avec de simples clics.</p>
 <p>À l’échelle d’une rue, cliquez sur un bâtiment ou pressez Entrée pour inspecter le centre. La liste des bâtiments proches indique aussi la hauteur et la surface au sol. Le menu Couches permet de colorer les volumes selon leur hauteur et de faire apparaître les limites des communes.</p>
 <h3>Ponts et voirie</h3><p>Le bouton Ouvrages et le menu Couches donnent accès à seize cadrages. Activez « Coupe des tunnels » pour suivre les tubes à l’air libre. Les voies de surface restent visibles de part et d’autre. Les profils routiers utilisent les axes OpenStreetMap, la BD TOPO et le LiDAR HD de l’IGN. Certains appuis, les largeurs et les profondeurs sont estimés. Ce modèle illustratif ne permet pas de vérifier les gabarits de passage.</p>
 <h3>Les données géographiques</h3>
 <p>Les 165 383 objets bâtis proviennent de la ${link('https://geoservices.ign.fr/bdtopo','BD TOPO® de l’IGN')}. La hauteur de référence est mesurée jusqu’au bord du toit. Le relief provient du LiDAR HD de l’IGN, avec une maille de 5 m sur la métropole, 2 m sur Angers et 1 m au centre. Les 1 394 hauteurs estimées utilisent la médiane des objets de même usage. Les ombres sont illustratives. Les contours communaux proviennent de l’${link('https://geo.api.gouv.fr/','API Découpage administratif')}.</p>
 <p>Dans les 29 communes, 157 628 objets ont un maillage de toiture issu du LiDAR. Les 6 724 objets du nuage de points central sont complétés par 150 904 maillages tirés du modèle numérique de surface LiDAR HD à 50 cm ou 1 m. Les 7 755 autres emprises ont des toits indicatifs. Leurs formes sont déduites pour 7 714 bâtiments ou interprétées sur orthophoto pour 41 grandes emprises. La végétation en surplomb peut masquer des toitures.</p>
 <h3>Style illustré et façades</h3><p>Le style cartoon simplifie les couleurs et accentue les arêtes. Les toits ordinaires sont régularisés quand les mesures suivent un toit plat, à deux pans ou à croupes. Désactivez « Toits régularisés » pour revenir à la géométrie triangulée. Le point haut indiqué reste celui du maillage initial. Activez « Vue photo IGN » dans les couches pour afficher les orthophotos et les motifs en couleurs photographiques. Les 43 textures proviennent de 27 photos de la métropole et de cinq matériaux Poly Haven. Douze façades ou détails sont placés sur les édifices photographiés. Les autres motifs sont partagés selon le type de construction ou de voie. Les arbres restent illustratifs.</p>
 <h3>Tramway</h3><p>Les horaires statiques d’Irigo couvrent la période du 10 décembre 2026 au 21 février 2027. La position des 37 Citadis est calculée sur les voies cartographiées par OpenStreetMap. Les numéros, les trajectoires entre les arrêts, le stationnement et les courses à vide sont simulés. Le sélecteur d’heure utilise le fuseau de Paris. Hors de la période couverte, la carte propose le 12 janvier 2027.</p>
 <p>La carte contient des images aériennes BD ORTHO® pour le centre, le tramway et les 61 sites périphériques. Elle interroge la Géoplateforme pour les autres vues. En cas d’indisponibilité, le fond vectoriel reste accessible.</p>
 <p>Rues, eau, espaces verts et repères géographiques © ${link('https://www.openstreetmap.org/copyright','contributeurs d’OpenStreetMap')}, extrait ${link('https://download.geofabrik.de/europe/france/pays-de-la-loire.html','Geofabrik')}. La base géographique dérivée est diffusée sous ${link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. Données IGN, DILA et administration française sous ${link('https://www.etalab.gouv.fr/licence-ouverte-open-licence/','Licence Ouverte 2.0')}.</p>
 <h3>Lieux et photographies</h3><p>Les 82 lieux ont été contrôlés avec les données d’${link('https://data.angers.fr/','Angers Loire Métropole')}, les sites des établissements et l’Annuaire de l’administration. Les accès proviennent de vérifications documentaires, dont Acceslibre et OpenStreetMap. Les 25 entrées repérées ne garantissent pas la praticabilité d’un itinéraire. Les photos de Wikimedia Commons et les vues aériennes IGN BD ORTHO® ont été redimensionnées en WebP. Certaines vues sont antérieures à des rénovations.</p>
 <p>Dans Couches, le démarrage en plan léger reporte la 3D et les horaires à la demande. Ce mode est proposé automatiquement sur les appareils signalant une connexion lente, une mémoire limitée ou une préférence d’économie de données. Les favoris sont enregistrés dans ce navigateur. La géolocalisation est facultative et sert uniquement à centrer la carte.</p>
 <p>La version 7 ajoute les marquages vectorisés, les bordures, le mobilier urbain, les feux et les lignes aériennes. Les hauteurs des équipements et certains emplacements sont estimés. Les feux sont illustrés sans état de circulation réel.</p>
 <p>La vue « Dans la rue » combine relief, bâti et orthophotographies de l’IGN, données ALM, © les contributeurs d’OpenStreetMap et panoramas Panoramax de mw014, geovelo et al-ign sous Licence Ouverte 2.0. Les détails reconstitués sont indicatifs.</p><p class="docs"><a href="rapport-v8.pdf" target="_blank" rel="noopener">Vue piétonne et voirie · Rapport V8 (PDF)</a><a href="comparaison.html">Explorer la comparaison au sol</a><a href="data/regards/sources.html" target="_blank" rel="noopener">Origine des données et limites de la V8</a></p><p class="docs"><a href="rapport-v7.pdf" target="_blank" rel="noopener">Rues et places · Rapport V7 (PDF)</a><a href="rapport-v7.html" target="_blank" rel="noopener">Comparaisons et vues de rue</a><a href="data/rue/communes.csv" download>Mobilier par commune (CSV)</a><a href="data/rue/verification.md" download>Contrôles et écarts</a></p>
 <p>La version 6 utilise les voies ALM et IGN, les données cyclables métropolitaines, OpenStreetMap et la BD ORTHO de l’IGN. Les traits extraits et le dessin reconstitué se comparent dans Sols et voies. Le rendu reste indicatif.</p><p class="docs"><a href="rapport-v6.pdf" target="_blank" rel="noopener">Sols et voies · Rapport V6 (PDF)</a><a href="data/sols/notice.md" download>Sources et précision des tracés</a><a href="sols-v6.html" target="_blank" rel="noopener">Sols et voies · Couverture et photos</a><a href="data/sols/couverture.csv" download>Voirie par commune (CSV)</a><a href="rapport-v5.html" target="_blank" rel="noopener">Ponts et voirie · Rapport en ligne</a><a href="rapport-v5.pdf" target="_blank" rel="noopener">Ponts et voirie · Rapport V5 (PDF)</a><a href="data/ouvrages.md" download>Sources et limites des ouvrages</a><a href="data/ouvrages.csv" download>Inventaire des axes et ouvrages (CSV)</a><a href="audit-v4.pdf" target="_blank" rel="noopener">Audit comparatif V3 et V4 (PDF)</a><a href="audit-v4.html" target="_blank" rel="noopener">Parcourir les 50 profils simulés</a><a href="rapport.pdf" target="_blank">Rapport technique V3 (PDF)</a><a href="data/mns/stats.csv" download>Couverture des 29 communes (CSV)</a><a href="data/mns/sources.md" download>Maillages métropolitains</a><a href="data/textures/sources.md" download>Crédits des 43 textures</a><a href="tram/sources.md" download>Horaires et simulation</a><a href="version-2.pdf" target="_blank">Rapport de la version 2 (PDF)</a><a href="version-initiale.pdf" target="_blank">Rapport initial de la version 1 (PDF)</a><a href="data/terrain.md" download>Sources du relief</a><a href="data/toitures.md" download>Méthode des toitures</a><a href="data/acces.md" download>Vérification des accès</a><a href="data/places.json" download>Catalogue des lieux (JSON)</a><a href="data/lieux.md" download>Références des repères</a><a href="data/bati.md" download>Notice du bâti</a><a href="data/photos.md" download>Crédits des 68 premières images</a><a href="data/plan/index.json" download>Index du fond OSM</a><a href="data/credits.json" download>Crédits des 82 images (JSON)</a><a href="data/lieux.geojson" download>Repères géolocalisés (GeoJSON)</a></p>
 <small>Interface · DM Sans, icônes Lucide. Visualisation indépendante, sans affiliation institutionnelle.</small>`)
 const box=$('#dialog-content .docs')
 fetch('./data/documents.json').then(r=>r.ok?r.json():{}).then(docs=>{
  if(!box?.isConnected)return
  for(const entry of box.querySelectorAll('a[href]')){
   const ref=docs[entry.getAttribute('href')]
   if(!ref)continue
   const sub=document.createElement('small')
   sub.textContent=(/ouvrages|rapport-v[567]|rue|sols/.test(entry.getAttribute('href'))?'27':'26')+' déc. 2026 · '+ref
   entry.append(sub)
  }
 }).catch(()=>{})
}
function attach(){
 $('.result-head').onclick=e=>{
  if(mobile()){
   panel.classList.add('expanded')
   if(e.target.closest('#see'))(list.querySelector('.opener,.suggestion,[data-reset]')||q).focus()
  }
 }
 $('#markers').insertAdjacentHTML('beforeend','<div id="target" hidden></div>')
 const intervals=['Moins de 4 m','4 à moins de 7 m','7 à moins de 12 m','12 à moins de 20 m','20 m ou plus']
 $('#legend').innerHTML=`<strong>Hauteur du bâti</strong><div>${heightColors.map((col,i)=>`<span><b style="background:${col}"></b>${intervals[i]}</span>`).join('')}</div>`
 window.addEventListener('popstate',restorePlaceURL)
 window.addEventListener('hashchange',restorePlaceURL)
 q.oninput=()=>{mark=null;renderList()}
 q.onfocus=()=>{if(mobile())panel.classList.add('expanded')}
 q.setAttribute('aria-controls','list')
 q.onkeydown=e=>{
  if(e.isComposing)return
  const first=list.querySelector('.suggestion,.opener')
  if(first&&e.key==='Enter'){e.preventDefault();first.click()}
  if(first&&e.key==='ArrowDown'){e.preventDefault();first.focus()}
 }
 list.addEventListener('keydown',e=>{
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  const options=all('#list .suggestion,#list .opener')
  const idx=options.indexOf(e.target)
  if(idx<0)return
  e.preventDefault()
  const next=idx+(e.key==='ArrowDown'?1:-1)
  if(next<0)q.focus()
  else options[next]?.focus()
 })
 $('#clear').onclick=()=>{q.value='';q.oninput();q.focus()}
 $('#favorites').onclick=()=>{back(false);fav=!fav;q.value='';cat='all';filters();renderList();panel.classList.add('expanded')}
 $('#sort').onclick=()=>{
  const options=[['suggest','Sélection'],['name','De A à Z'],['distance','Distance au centre de la carte']]
  showDialog(`<h2 id="sort-title">Trier les lieux</h2><div role="group" aria-labelledby="sort-title">${options.map(([key,label])=>`<button data-sort="${key}" aria-pressed="${sort===key}">${label}${sort===key?icon('check'):''}</button>`).join('')}</div>`,true)
  $('[data-sort][aria-pressed="true"]').focus()
 }
 document.addEventListener('click',e=>{
  let b=e.target.closest('button')
  if(!b)return
  let d=b.dataset
  if('cat' in d){cat=d.cat;filters();renderList();if(mobile())panel.classList.add('expanded')}
  if(d.save)save(d.save)
  if(d.open)openPlace(d.open)
  if(d.city)goCity(d.city)
  if(d.sort){sort=d.sort;modal.close();renderList();$('#sort').focus()}
  if('reset' in d){resetList();q.focus()}
  if(d.page){
   roadOffset=Math.max(0,roadOffset+Number(d.page)*roadPage)
   renderList()
   const first=list.querySelector('[data-road]')
   if(first){
    first.focus()
    $('#result-status').textContent='Voies '+list.querySelector('.road-page span').textContent+'. '+first.querySelector('strong').textContent
   }
  }
  if(d.road!==undefined){
   exitSky()
   let [r,ci,x,y]=rues[+d.road]
   closePop();inspect(null);resetList();mark=[x,y];map.fly(mark,2.1);panel.classList.remove('expanded')
   $('#canvas').focus({preventScroll:true})
   notice(r+' · '+cities[ci].name)
  }
 })
 document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.pop,#cities,#layers,#water,#navigator,#structures,#sols'))closePop()
 })
 list.onpointerover=e=>{if(e.pointerType==='touch')return;hover=e.target.closest('[data-id]')?.dataset.id;map.redraw()}
 list.onpointerleave=()=>{hover=null;map.redraw()}
 $('#home').onclick=()=>{exitSky();endCompare();map.workTarget=null;back(false);sort='suggest';resetList();inspect(null);closePop();map.lastPhoto=null;map.builtPrefs=null;map.layers={...map.defaults};map.reset();map.exaggeration=1;$('#legend').hidden=true;panel.classList.remove('expanded')}
 $('#close-modal').onclick=()=>modal.close()
 const panelState=()=>$('#handle').setAttribute('aria-expanded',String(panel.classList.contains('expanded')))
 if(typeof MutationObserver!=='undefined')new MutationObserver(panelState).observe(panel,{attributes:true,attributeFilter:['class']})
 panelState()
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 $('#about').onclick=about
 $('#water').onclick=waterPanel
 $('#facades').onclick=async()=>{
  if(map.layers.light||!map.model.materials){map.detail();map.redraw();await map.model.started}
  walls()
 }
 $('#stop-wall').onclick=()=>finishWall()
 $('#prev-wall').onclick=()=>nextWall(-1)
 $('#next-wall').onclick=()=>nextWall(1)
 for(const b of ['flat','volume','layers','cities','home'])$('#'+b).addEventListener('click',()=>finishWall(false),true)
 $('#canvas').addEventListener('pointerdown',()=>finishWall(false))
 $('#relief').onclick=async()=>{
  if(map.layers.light){map.detail();map.redraw();await map.model.started}
  terrainPanel()
 }
 $('#handle').onclick=()=>panel.classList.toggle('expanded')
 let start=0
 $('#handle').onpointerdown=e=>{start=e.clientY;$('#handle').setPointerCapture(e.pointerId)}
 $('#handle').onpointerup=e=>{if(Math.abs(e.clientY-start)>20){panel.classList.toggle('expanded',start>e.clientY);$('#handle').onclick=null;setTimeout(()=>$('#handle').onclick=()=>panel.classList.toggle('expanded'),330)}}
 $('#collapse').onclick=()=>{
  let h=document.body.classList.toggle('collapsed'),b=$('#collapse')
  b.title=h?'Afficher le volet':'Réduire le volet';b.setAttribute('aria-label',b.title)
  b.innerHTML=icon(h?'panel-left-open':'panel-left-close')
 }
 $('#north').onclick=()=>map.change({angle:map.angle-Math.atan2(Math.sin(map.angle),Math.cos(map.angle))})
 $('#cw').onclick=()=>map.change({angle:map.angle+Math.PI/6})
 $('#ccw').onclick=()=>map.change({angle:map.angle-Math.PI/6})
 $('#plus').onclick=()=>map.change({scale:map.s*1.72})
 $('#minus').onclick=()=>map.change({scale:map.s/1.72})
 $('#flat').onclick=()=>{skyProjection(true);inspect(null);if(map.layers.photo)map.lastPhoto=true;map.layers.photo=false;map.change({pitch:0})}
 $('#volume').onclick=()=>{skyProjection(false);inspect(null);map.detail();if(map.lastPhoto)map.layers.photo=true;map.lastPhoto=null;map.change({pitch:(atSkyTarget()?skyFrame[3]:49)*Math.PI/180,scale:map.s<.26?.52:map.s})}
 $('#structures').onclick=()=>$('#structures').getAttribute('aria-expanded')==='true'?closePop(true):worksPop()
 $('#layers').onclick=layerPop;$('#cities').onclick=cityPop
 $('#fit').onclick=()=>goCity(null)
 const manualLocation=()=>{
  notice('Position indisponible. Choisissez une commune.')
  const action=document.createElement('button');action.textContent='Communes'
  action.onclick=()=>{$('#toast').hidden=true;cityPop()}
  $('#toast').append(action)
  clearTimeout(timeout);timeout=setTimeout(()=>{if(!action.matches(':focus'))$('#toast').hidden=true},8500)
 }
 $('#locate').onclick=()=>{
  if(!navigator.geolocation)return manualLocation()
  notice('Recherche de votre position…')
  navigator.geolocation.getCurrentPosition(pos=>{
   let pt=[pos.coords.longitude,pos.coords.latitude]
   if(!map.at(...plane(pt)))return notice('Votre position est en dehors de la métropole.')
   back(false);inspect(null);mark=pt;map.fly(pt,1.3);notice('Votre position · précision de '+Math.round(pos.coords.accuracy)+' m')
  },manualLocation,{timeout:8000})
 }
 window.addEventListener('keydown',e=>{
  if(modal.open||$("#walk").open)return
  if(e.key==='Escape'){
   if(!$('#city-window').hidden||!$('#layer-window').hidden||!$('#water-window').hidden||!$('#movement').hidden)closePop(true)
   else if(!$('#building').hidden){inspect(null);$('#canvas').focus({preventScroll:true})}
   else if(map.wall)finishWall()
   else if(map?.transit?.active)$('#leave-tram').click()
   else if(selected)back()
   else if(q.value){q.value='';q.oninput()}
   else panel.classList.remove('expanded')
  }
  if(e.altKey&&e.key==='/'&&!e.target.matches('input,textarea,select')){
   e.preventDefault();map.transit?.close();closePop();back(false);document.body.classList.remove('collapsed');q.focus()
  }
 })
}
async function start(){
 const json=async name=>{const r=await fetch('./data/'+name+'.json');if(!r.ok)throw Error(name);return r.json()}
 let territoire,plan,bati
 ;[places,credits,rues,territoire,plan,bati,stats,access]=await Promise.all(['places','credits','rues','territoire','plan/index','bati/index','batiments','enrichissement'].map(json))
 cities=territoire.cities
 places.forEach(p=>{[p.X,p.Y]=plane([p.lon,p.lat]);p.search=norm([p.name,p.commune,p.address,cats[p.category][0]].join(' '))})
 rues.forEach((v,i)=>{v.id=i;v.search=norm(v[0]+' '+cities[v[1]].name)})
 preparePins();filters();renderList();attach()
 map=new Atlas($('#canvas'),{territoire,plan,bati},drawPins,inspect,notice,initialLight())
 navSetup(map,{closePop,inspect,showDialog,notice,esc,fmt,icon})
 restorePlaceURL()
 groundEvents()
 promenade(map,{closePop,wgs,tourSols,endCompare})
 const params=new URL(window.location.href).searchParams
 if(!window.location.hash&&params.has('sol')&&params.get('mode')!=='leger')visitStreet(params.get('sol'),true,params.get('fond'))
 else if(!window.location.hash&&!params.has('rue')&&params.has('ciel'))visitSky(params.get('ciel'))
 else if(!window.location.hash)visitWork(params.get('ouvrage'),true)
 const button=$('#tram-btn')
 button.onclick=async()=>{if(button.disabled)return;button.disabled=true;map.layers.trams=true;try{await loadTransport()}finally{button.disabled=false}
  if(map.transit&&!map.transit.active)button.click()
 }
 // Sur Android, le fond allégé est choisi initialement sur les appareils
 // de 2 Go. L'interface native doit aussi pouvoir suivre les rames sur ce fond.
 if(window.Angers)map.loadTransport=loadTransport
 if(!map.light||skyFrame||window.Angers)loadTransport()
 document.fonts.ready.then(()=>map.redraw())
 if(window.Angers) connectApp(map,places,plane,wgs,inspect)
}
import {mobile as connectApp} from './mobile.js'
let transportTask
function loadTransport(){
 return transportTask??=import('./reseau.js').then(({transit})=>transit(map,{
  icon,notice,esc,about:showDialog,
  leavePOI(){
   finishWall(false)
   if(selected){clearPlaceURL();selected=null;detail.hidden=true;panel.classList.remove('card')}
   mark=null;hover=null;q.blur()
  },
  clear(){inspect(null);closePop();$('#legend').hidden=true;map.layers.heights=false}
 })).catch(e=>{transportTask=null;console.warn('Tramway indisponible',e);notice('Horaires indisponibles. Réessayez avec le bouton Tramway.')})
}
start().catch(e=>{console.error(e);$('#status').textContent='Impossible de charger la carte. Rechargez la page.'})

