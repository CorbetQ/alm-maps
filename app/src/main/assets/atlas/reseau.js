import {voies} from './tram-rails.js'
import {reserveTermini,paintTermini} from './tram/labels.js'
import {paintTrains,findTrain} from './citadis.js'
import {network} from './quais-irigo.js'
import {vehicules,positionner,fraiche,actualiserRames} from './tram/positions.js'
import {plane,wgs} from './atlas.js'
import {loadTram} from './tram/simulation.js'
const $=q=>document.querySelector(q)
const pad=n=>String(Math.floor(n)).padStart(2,'0')
const time=s=>pad(s/3600)+':'+pad(s/60%60)+':'+pad(s%60)
const service={live:'Relevé Irigo',service:'En ligne',stop:'À quai',layover:'Au terminus',deadhead:'Hors service voyageurs',depot:'Au dépôt'}
const colours={A:'#a8123b',B:'#00569d',C:'#007b57'}
const phone=()=>matchMedia('(max-width:760px)').matches
const nowParis=()=>{
 const parts=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date())
 const a=Object.fromEntries(parts.map(p=>[p.type,p.value]))
 return [a.year+'-'+a.month+'-'+a.day,+a.hour*3600+a.minute*60+Number(a.second)]
}
function mountControls(sim,icon){
 const i=name=>icon(name,17)
 const day=d=>new Date(d+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Paris'})
 $('#transport').setAttribute('aria-label','Tramway · Simulation des horaires Irigo')
 $('#tram-btn').setAttribute('aria-controls','transport')
 $('#tram-btn').setAttribute('aria-label','Tramway · Simulation des horaires Irigo')
 $('#tram-btn').setAttribute('aria-expanded','false')
 $('#transport').innerHTML=`<div class="detail-head"><button id="leave-tram">${i('chevron-left')}Lieux d’intérêt</button><button id="tram-info" class="ico" aria-label="À propos de la simulation">${i('info')}</button></div>
 <span class="readable" id="tram-message" role="status" aria-atomic="true"></span><div class="tram-scroll">
 <div class="tram-clock">
 <div class="clock-head"><h2>Tramway</h2><span class="t-badge">Simulation GTFS</span></div>
 <div class="seeker"><button id="play-tram" aria-label="Lecture"></button>
 <span id="tram-time" role="timer" aria-live="off"></span><button id="rate" title="Changer la vitesse de lecture"></button><button class="ico" id="now" title="Revenir à l’heure de Paris" aria-label="Heure de Paris">${i('clock')}</button></div>
 <input id="seek" title="Heure simulée en heure de Paris" type="range" min="0" max="86399" step="1" aria-label="Heure simulée">
 <div class="endpoints"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div>
 <div class="date-row"><select id="service-date" aria-label="Jour du service">${sim.dates.map(d=>`<option value="${d}">${day(d)}</option>`).join('')}</select><button id="opening">Première sortie</button></div>
 </div>
 <div class="tram-main" id="tram-options">
 <div class="focus-buttons"><button id="entire" aria-label="Réseau · Montrer toutes les lignes">${i('route')}Réseau</button><button id="yard" aria-label="Dépôt · Centrer la carte sur le dépôt Raymond Perron">${i('building-2')}Dépôt</button><button id="first-tram" aria-label="Une rame · Suivre une rame de cette sélection">${i('train-front')}Une rame</button></div>
 <div class="visit-stations">
 <a href="catalogue.html?cat=tram" class="visit-all">Les 42 stations <span aria-hidden="true">↗</span></a>
 <select id="station-choice" aria-label="Choisir une station">
 <option value="">Choisir une station…</option>${[...network].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(s=>`<option value="${s.slug}">${s.name} · ${s.lines.split('').join(' ')}</option>`).join('')}</select>
 <div id="station-links" hidden><a>Vue du ciel</a><a>À pied</a><a>Avant / après</a></div>
 </div>
 <button id="train-focus" title="Recentrer la vue sur la rame sélectionnée" hidden></button>
 <div class="line-select" role="group" aria-label="Filtrer par ligne"><button data-route="*" aria-pressed="true">Toutes</button>${sim.lines.map(l=>`<button data-route="${l.id}" aria-label="Ligne ${l.id} · ${l.name}" title="Ligne ${l.id} · ${l.name}" aria-pressed="false" style="--c:${colours[l.id]}"><b>${l.id}</b></button>`).join('')}<button data-route="D" aria-label="Dépôt · Filtrer les rames garées et les trajets à vide" aria-pressed="false" title="Remisage et trajets sans voyageurs">Dépôt</button></div>
 <div id="fleet-stats"></div>
 <p class="tram-hint">Les horaires GTFS sont statiques. Les affectations, les trajets à vide et la régulation des rames sont simulés.</p>
 <div id="fleet-list" role="group" aria-label="Rames simulées"></div></div></div>
 <button id="unfold" aria-controls="tram-options" aria-expanded="false">Toutes les rames ${i('chevron-up')}</button>`
}
const playGlyph=run=>`<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">${run?'<rect x="4" y="3" width="4" height="14" rx="1"/><rect x="12" y="3" width="4" height="14" rx="1"/>':'<path d="M5 2L18 10L5 18Z"/>'}</svg>`

export async function transit(map,callbacks){
 const {icon,notice,leavePOI,clear,about,esc}=callbacks
 const sim=await loadTram(),panel=$('#panel'),mapBox=$('#map')
 const el=$('#trams'),ctx=el.getContext('2d')
 mountControls(sim,icon)
 const stationChoice=$('#station-choice')
 const setStationLinks=()=>{
  const id=stationChoice.value,nav=$('#station-links')
  nav.hidden=!id
  if(!id)return
  const [sky,walk,compare]=nav.querySelectorAll('a')
  sky.href='./?ciel='+id
  walk.href='./?rue=visite-'+id
  compare.href='catalogue.html?cat=tram#'+id
 }
 stationChoice.onchange=setStationLinks
 setStationLinks()
 const dates=sim.dates,valid=d=>dates.includes(d)
 let [date,sec]=nowParis()
 if(!valid(date)){date=sim.defaultDate;sec=8*3600+5*60;$('#now').disabled=true;$('#now').title='Horaires indisponibles pour aujourd’hui'}
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let running=!motion.matches,rate=1,active=false
 let waiting=null
 let focus=null,follow=false,filter='*',oldTime=performance.now(),lastDraw=-5000,previousList='',prevSecond=-1,view=null,prePins=true
 let trains=sim.state(date,sec),hits=[],live=false,lastFollow=-Infinity
 const nativeMode=()=>document.body.classList.contains('natif')
 const speedLabel=t=>t.speed==null?'Vitesse non fournie':Math.round(t.speed)+' km/h'
 const measure=t=>new Date(t.timestamp*1000).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris'})
 const details=t=>live?'Relevé de '+measure(t):'Simulation GTFS'+(t.limit?' · limite '+t.limit+' km/h':'')
 const use=()=>active&&filter!=='*'?trains.filter(t=>filter==='D'?(t.status==='depot'||t.status==='deadhead'):t.line===filter):trains
 const updateDate=()=>{$('#service-date').value=date}
 const updatePlay=()=>{
  $('#play-tram').setAttribute('aria-label',running?'Pause':'Lecture')
  $('#play-tram').innerHTML=playGlyph(running)
  $('#rate').textContent='×'+rate
  $('#rate').setAttribute('aria-label','×'+rate+' · Changer la vitesse de lecture')
  updateDate()
 }
 // Keep the focus inside visible controls when a mobile action folds the panel.
 function collapseOptions(){
  panel.classList.remove('expanded')
  if(phone())$('#play-tram').focus({preventScroll:true})
 }
 function announce(text){
  const n=$('#tram-message')
  if(n.textContent!==text)n.textContent=text
 }
 updatePlay()
 const fly=(x,y,s,a,p,instant=false)=>{
  if(p===0)map.layers.photo=false;map.layers.relief=true;map.layers.buildings=true
  map.fly(wgs([x,y]),s,a,p,instant)
 }
 const overview=()=>{
  focus=null;follow=false
  const lines=sim.lines.filter(l=>filter==='*'||filter===l.id),points=lines.flatMap(l=>l.paths.flat(1))
  if(!points.length){yard();return}
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const [x,y] of points){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  const mx=Math.min(map.w*.44,map.w<480?146:174),my=Math.min(map.h*.68,phone()?232:260)
  const s=Math.max(.006,Math.min((map.w-mx)/(r-l+160),(map.h-my)/(b-t+200)))
  fly((l+r)/2,(t+b)/2+(phone()?3:0)/s,s,0,0)
 }
 const yard=()=>{
  focus=null;follow=false
  const {x,y}=sim.depot
  fly(x,y,Math.max(1.7,Math.min(4.5,Math.min(map.w/240,map.h/195))),-.52,.81)
 }
 const look=(t,zoom=8.5)=>{
  if(!t)return
  waiting=null;focus=t.id;follow=true;map.layers.trams=true
  if(nativeMode()){
   // Ne pas faire pivoter la carte selon le sens de marche.
   fly(t.x,t.y,Math.min(4.5,map.w/100),map.angle,.525)
   return
  }
  let angle=-t.angle
  if(Math.cos(t.angle)<0)angle+=Math.PI
  angle=Math.atan2(Math.sin(angle),Math.cos(angle))+.31
  fly(t.x,t.y,Math.min(zoom,map.w/49),angle,.525)
 }
 function updateClock(){
  $('#tram-time').textContent=time(live?nowParis()[1]:sec)
  $('#seek').value=Math.floor(sec)
  $('#seek').setAttribute('aria-valuetext',time(sec))
  $('#seek').style.setProperty('--pos',(sec/864)+'%')
 }
 function listing(force=false){
  if(!active)return
  const second=live?Math.floor(Date.now()/1000):Math.floor(sec)
  if(!force&&prevSecond===second)return
  prevSecond=second;updateClock()
  const fleet=use(),chosen=fleet.find(t=>t.id===focus)
  if(focus&&!chosen){focus=null;follow=false;announce('La rame suivie a quitté la sélection.')}
  let d,v
  const summary=filter==='*'?'Toutes lignes':filter==='D'?'Dépôt et trajets à vide':'Ligne '+filter
  const label=summary+' · '+fleet.length+(fleet.length===1?' rame':' rames')
  const rows=filter==='*'?trains:fleet
  d=rows.filter(t=>t.status==='depot').length;v=rows.filter(t=>t.status==='deadhead').length
  $('#fleet-stats').innerHTML='<strong>'+label+'</strong> <span>'+`${rows.length-d-v} en service · ${v} à vide · ${d} au dépôt</span>`
  if(live)$('#fleet-stats').textContent=label+' · positions de moins de 90 s'
  const regulation=t=>t.adjustment>0?' · régulation simulée +'+Math.round(t.adjustment)+' s':''
  const info=t=>{
   const park=t.status==='depot',color=colours[t.line]||'#5e6f77'
   return `<span class="route-symbol" style="--c:${color}">${t.line||'D'}</span><span class="tram-copy"><strong>${esc(park?'Dépôt Raymond Perron':t.destination||service[t.status])}</strong><small>${esc(service[t.status])}${t.stop?' · '+esc(t.stop):t.nextStop?' · '+esc(t.nextStop):''}${live?' · '+measure(t):regulation(t)}</small></span><span class="fleet-id">${esc(t.model)}<small>n° ${esc(t.id)}</small></span>`
  }
  const b=$('#train-focus')
  b.hidden=!chosen
  if(chosen){
   b.innerHTML=`<span class="train-text">${follow?'Suivi de la rame':'Reprendre le suivi'} ${esc(chosen.id)} · ${speedLabel(chosen)}</span>${icon('locate-fixed',17)}<small>${esc(service[chosen.status])} · ${esc(chosen.destination||(live?'Destination non fournie':sim.depot.name))}</small><small>${details(chosen)}${regulation(chosen)}</small>`
   $('#unfold').firstChild.textContent=`Rame ${chosen.id} · ${speedLabel(chosen)} `
  }else $('#unfold').firstChild.textContent='Toutes les rames '
  const key=fleet.map(t=>[t.id,t.line,t.status,t.destination,t.stop,t.nextStop,t.adjustment,t.timestamp,t.id===focus].join('|')).join('/')
  if(key!==previousList){
   const list=$('#fleet-list'),focused=document.activeElement?.dataset?.vehicle
   // Keep each button alive across clock ticks, including a focused row.
   const old=new Map(Array.from(list.querySelectorAll('[data-vehicle]'),node=>[node.dataset.vehicle,node]))
   const scroll=list.closest('.tram-scroll'),top=scroll.scrollTop
   list.querySelector('.tram-hint')?.remove()
   let cursor=list.firstElementChild
   for(const t of fleet){
    const row=old.get(t.id)||document.createElement('button')
    old.delete(t.id)
    if(!row.dataset.vehicle){row.dataset.vehicle=t.id;row.className='train-row'}
    const body=info(t)
    if(row._content!==body){row.innerHTML=body;row._content=body}
    row.setAttribute('aria-pressed',String(t.id===focus))
    if(row!==cursor)list.insertBefore(row,cursor)
    cursor=row.nextElementSibling
   }
   for(const row of old.values())row.remove()
   if(!fleet.length)list.innerHTML='<p class="tram-hint">Aucune rame pour cette sélection. Essayez un autre horaire.</p>'
   scroll.scrollTop=top
   if(focused&&!fleet.some(t=>t.id===focused)){
    document.querySelector('[data-route][aria-pressed=true]')?.focus()
    announce('Cette rame a quitté la sélection. '+label)
   }
   previousList=key
  }
 }
 let obstacles=[],termini=[]
 function reserve(boxes){
  termini=[]
  if(!map.layers.trams){obstacles=[];return}
  if(active){
   const {w,h}=map
   // Leave room for the toolbars and the scale at the viewport edges.
   const mobile=phone(),top=mobile?56:70,bottom=mobile?102:93
   boxes.push([0,0,w,Math.min(top,h*.23)],[0,h-Math.min(bottom,h*.28),w,h])
   boxes.push([0,0,mobile?137:160,mobile?103:120])
   boxes.push([w-(mobile?56:72),h-(mobile?245:398),w,h])
   termini=reserveTermini(map,ctx,sim,filter,boxes)
  }
  obstacles=boxes.slice()
 }
 let parkedKey='',parkedHits=[],parking
 function paint(){
  const {w,h,d}=map
  if(!w||!h)return
  const W=Math.round(w*d),H=Math.round(h*d)
  if(el.width!==W||el.height!==H){el.width=W;el.height=H}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  if(!map.layers.trams||waiting&&!live){hits=[];return}
  paintTermini(ctx,w,termini)
  const all=use()
  const atDepot=map.s>1.55&&Math.hypot(map.X-sim.depot.x,map.Y-sim.depot.y)<300+Math.hypot(w,h/map.cp)/map.s*.55
  if(!atDepot){hits=paintTrains(ctx,map,sim,all,colours,focus,active,obstacles);return}
  // Only rebuild the parked fleet when a train changes berths or the
  // camera moves. Most times just a few articulated units need repainting.
  const key=[W,H,map.X,map.Y,map.s,map.angle,map.pitch,map.rendered3D,map.model.key,active,focus,filter,
    ...all.filter(t=>t.status==='depot').map(t=>[t.id,t.x,t.y])].join(':')
  if(key!==parkedKey){
   parkedKey=key
   if(!parking)parking=document.createElement('canvas')
   parking.width=W;parking.height=H
   const c=parking.getContext('2d');c.setTransform(d,0,0,d,0,0)
   parkedHits=paintTrains(c,map,sim,all.filter(t=>t.status==='depot'),colours,focus,active)
  }
  ctx.drawImage(parking,0,0,w,h)
  hits=parkedHits.concat(paintTrains(ctx,map,sim,all.filter(t=>t.status!=='depot'),colours,focus,active,obstacles))
 }
 // On garde séparés simulation et relevés. Un numéro identique ne garantit
 // pas la même course dans le tableau de marche et sur le terrain.
 // Quand un flux a déjà 80 s à sa réception, un seul retard peut masquer la rame.
 // Mémoriser seulement son identité et le choix de caméra pendant 60 s de plus.
 function setLive(releves,disabled=false){
  if(disabled)waiting=null
  const old=live&&focus&&trains.find(t=>t.id===focus)
  const now=Date.now()/1000
  if(!disabled&&old&&old.tripId&&nativeMode()&&!releves.some(t=>t.id===old.id)&&now<old.timestamp+150){
   waiting={id:old.id,line:old.line,trip:old.tripId,until:old.timestamp+150,auto:follow}
  }
  if(waiting&&now>=waiting.until)waiting=null
  const next=!!releves.length
  if(live!==next){
   focus=null;follow=false;live=next;previousList='';prevSecond=-1
   const tag=$('#transport .t-badge')
   tag.textContent=live?'Relevés Irigo':'Simulation GTFS'
   tag.classList.toggle('releves',live)
   for(const id of ['play-tram','rate','service-date','seek','opening','now'])$('#'+id).disabled=live
   $('#now').disabled=live||!valid(nowParis()[0])
   $('#tram-options .tram-hint').textContent=live?
    'Positions Irigo de moins de 90 s, proches des rails. Certaines rames peuvent manquer.':
    'Les horaires GTFS sont statiques. Les affectations, les trajets à vide et la régulation des rames sont simulés.'
   announce(live?'Positions récentes Irigo':'Retour aux horaires simulés')
  }
  if(live){
   trains=releves
   if(waiting){
    const t=trains.find(t=>t.id===waiting.id)
    if(t){
     if(t.tripId===waiting.trip&&t.line===waiting.line){focus=t.id;follow=waiting.auto}
     waiting=null
    }
   }
   if(focus&&!trains.some(t=>t.id===focus)){focus=null;follow=false}
  }else clock(performance.now())
  listing(true);paint()
 }
 function expire(){
  if(waiting&&Date.now()/1000>=waiting.until){waiting=null;paint()}
  if(!live)return
  const now=Date.now()/1000
  const fresh=trains.filter(t=>fraiche(t.timestamp,now))
  if(fresh.length!==trains.length)setLive(fresh)
 }
 function positions(base64){
  // Au réveil de la WebView, un paquet réseau peut précéder le minuteur de péremption.
  expire()
  const latest=base64===null?[]:actualiserRames(live?trains:[],vehicules(base64),r=>positionner(r,sim,plane))
  if(base64===null||latest.length!==trains.length||latest.some((t,i)=>trains[i]!==t))setLive(latest,base64===null)
  return latest.length
 }
 function snapshot(which){
  expire()
  const [day,seconds]=live?nowParis():[date,sec]
  const tracked=focus
  const rows=waiting&&!live?[]:which===false?trains.filter(t=>t.id===tracked):
   typeof which==='string'?trains.filter(t=>t.id===which):trains
  return {date:day,seconds:Math.floor(seconds),waiting:waiting?.id??null,simulated:!live&&!waiting,running:live||running,
    rate:live?1:rate,follow:tracked,paused:!!tracked&&!follow,trains:rows.map(t=>{
     const [lon,lat]=live?[t.lon,t.lat]:wgs([t.x,t.y])
     return {id:t.id,line:t.line,model:t.model,status:t.status,destination:t.destination,
      nextStop:t.nextStop,stop:t.stop,nextTime:t.nextTime==null?null:Math.round(t.nextTime)%86400,
      speed:t.speed==null?null:Math.round(t.speed*10)/10,limit:t.limit,
      lon,lat,tripId:t.tripId,timestamp:t.timestamp??null}
    })}
 }
 function followId(id,simulated){
  expire()
  if(id==null){waiting=null;focus=null;follow=false;listing(true);paint();return true}
  // Une liste affichée juste avant le passage au direct peut contenir
  // le même numéro, mais son affectation était simulée.
  if(waiting&&!live||simulated!=null&&simulated===live)return false
  const t=trains.find(r=>r.id===String(id))
  if(!t)return false
  if(active&&filter!=='*'&&!use().includes(t))select('*')
  look(t);listing(true);paint()
  return true
 }
 function resume(id){
  expire()
  const t=focus===id&&trains.find(r=>r.id===id)
  if(!t)return
  follow=true
  map.fly(wgs([t.x,t.y]),map.s,map.angle,map.pitch,false,true)
  listing(true)
 }
 const clock=t=>{
  if(live)return
  const delta=Math.max(0,t-oldTime);oldTime=t
  if(running){
   sec+=delta*.001*rate
   while(sec>=86400){
    const j=dates.indexOf(date)
    if(j+1>=dates.length){sec=86399;running=false;updatePlay();break}
    date=dates[j+1];sec-=86400;updateDate()
   }
  }
  trains=sim.state(date,sec)
 }
 const resetTime=()=>{oldTime=performance.now();clock(oldTime);updatePlay();listing(true);paint()}
 function animate(){
  if(document.hidden||(!live&&!running)||(!map.layers.trams&&!active))return
  const t=performance.now()
  if(t-lastDraw<(live?500:hits.length&&map.s>1?34:active?85:360))return
  lastDraw=t;expire();clock(t);listing()
  const track=focus&&follow&&trains.find(t=>t.id===focus)
  if(track&&!map.moving&&t-lastFollow>=700){
   const [x,y]=map.screen(track.x,track.y)
   // Laisser davantage de marge à la rame pendant un calcul de relief,
   // sans retarder la mise à jour de sa position sur la couche mobile.
   const busy=map.pitch>.005&&!!map.model.job
   if(Math.abs(x-map.w/2)>map.w*(busy?.20:.125)||Math.abs(y-map.h/2)>map.h*(busy?.15:.12)){
    // Seule la couche transparente s'anime à la cadence des trains.
    lastFollow=t
    map.fly(wgs([track.x,track.y]),map.s,map.angle,map.pitch,false,true)
   }
  }
  if(!live)paint()
 }
 const timer=setInterval(animate,38)
 function toggle(on,which){
  if(on===active)return
  active=on;clear()
  if(on){
   leavePOI();document.body.classList.remove('collapsed')
   view=[wgs([map.X,map.Y]),map.s,map.angle,map.pitch,map.layers.photo]
   prePins=map.layers.pins;map.layers.pins=false;map.layers.trams=true
   clock(performance.now());updatePlay()
   filter='*'
   for(const b of document.querySelectorAll('[data-route]'))b.setAttribute('aria-pressed',String(b.dataset.route==='*'))
   listing(true)
   if(!which)overview()
  }else{
   map.layers.pins=prePins
   focus=null;follow=false
   if(!which&&view){map.layers.photo=view[4];map.fly(...view.slice(0,4))}
   view=null
  }
  panel.setAttribute('aria-label',on?'Simulation du tramway':'Explorer les lieux')
  panel.classList.toggle('tram-mode',on);mapBox.classList.toggle('tram-mode',on)
  panel.classList.remove('expanded');$('#transport').hidden=!on;$('#explore').hidden=on
  $('#tram-btn').setAttribute('aria-pressed',String(on))
  $('#tram-btn').setAttribute('aria-expanded',String(on))
  if(on){
   $('#transport .tram-scroll').scrollTop=0
   $('#play-tram').focus({preventScroll:true})
  }else if(!which)$('#tram-btn').focus({preventScroll:true})
  map.tileVersion++;map.redraw()
 }
 $('#tram-btn').onclick=()=>toggle(!active)
 $('#leave-tram').onclick=()=>toggle(false)
 $('#unfold').onclick=()=>{
  panel.classList.add('expanded')
  $('#service-date').focus()
 }
 const panelState=()=>$('#unfold').setAttribute('aria-expanded',String(panel.classList.contains('expanded')))
 const obs=typeof MutationObserver==='function'?new MutationObserver(panelState):null
 obs?.observe(panel,{attributes:true,attributeFilter:['class']})
 const pauseIfReduced=e=>{
  if(e.matches&&running){running=false;updatePlay();listing(true)}
 }
 motion.addEventListener?.('change',pauseIfReduced)
 $('#tram-info').onclick=()=>about(`<h2>Le tramway d’Angers</h2><p>Lorsque les relevés Irigo sont actifs, seules les positions publiées depuis moins de 90 secondes apparaissent. La carte ne prédit pas le mouvement entre deux mesures.</p><p>Le calcul suit les horaires théoriques Irigo dans le fuseau de Paris. Les rames avancent entre les arrêts selon les heures prévues. Le bouton de lecture et le curseur permettent de changer l’heure simulée.</p><p>Les numéros, modèles et enchaînements de courses sont attribués par la simulation. Les trajets à vide, les temps de manœuvre et le stationnement au centre de maintenance Raymond Perron sont estimés. Les vitesses de la simulation sont plafonnées à 50 km/h et réduites à 30, 25 ou 15 km/h selon la voie et la courbure. Pour connaître les perturbations actuelles, consultez <a href="https://www.irigo.fr/" target="_blank" rel="noopener">le réseau Irigo</a>.</p><p>À grande échelle, cliquez sur une rame pour la suivre. Le déplacement manuel de la carte suspend le suivi. Utilisez le bandeau vert pour le reprendre.</p><p><a href="https://github.com/CorbetQ/alm-maps/blob/v2.0.0/app/src/main/assets/atlas/tram/confluences.md" target="_blank" rel="noopener">Sources et limites de la simulation</a></p>`)
 $('#play-tram').onclick=()=>{clock(performance.now());running=!running;updatePlay();listing(true);paint()}
 $('#rate').onclick=()=>{clock(performance.now());rate=({1:5,5:15,15:60,60:1})[rate];updatePlay()}
 $('#seek').oninput=e=>{sec=+e.target.value;resetTime()}
 $('#service-date').onchange=e=>{date=e.target.value;resetTime()}
 $('#now').onclick=()=>{const p=nowParis();if(!valid(p[0]))return notice('Date hors des horaires disponibles.');[date,sec]=p;rate=1;resetTime()}
 $('#opening').onclick=()=>{
  const t=sim.firstDeparture(date)
  if(t==null){notice('Aucune sortie du dépôt prévue à cette date.');return}
  sec=t;select('*');yard();resetTime();collapseOptions()
  announce('Première sortie à '+time(t)+(running?'':' · En pause'))
 }
 function select(id){
  map.layers.trams=true;filter=id;focus=null;follow=false
  for(const item of document.querySelectorAll('[data-route]'))item.setAttribute('aria-pressed',String(item.dataset.route===id))
  map.tileVersion++;listing(true);paint();map.redraw()
 }
 $('#entire').onclick=()=>{map.layers.trams=true;select('*');overview();collapseOptions()}
 $('#yard').onclick=()=>{map.layers.trams=true;select('*');yard();collapseOptions()}
 $('#first-tram').onclick=()=>{
  const moving=use().filter(t=>t.speed>1),pool=moving.length?moving:use()
  const candidates=pool.filter(t=>t.id!==focus)
  const t=(candidates.length?candidates:pool).sort((a,b)=>a.x*a.x+a.y*a.y-b.x*b.x-b.y*b.y)[0]
  if(t)look(t);else notice('Aucune rame disponible pour cette sélection.')
  listing(true);collapseOptions()
 }
 $('#train-focus').onclick=()=>{look(trains.find(t=>t.id===focus));listing(true);collapseOptions()}
 for(const b of document.querySelectorAll('[data-route]'))b.onclick=()=>{
  select(b.dataset.route);if(filter==='D')yard();else overview();collapseOptions()
  announce($('#fleet-stats strong').textContent)
 }
 $('#fleet-list').onclick=e=>{
  const btn=e.target.closest('[data-vehicle]')
  if(btn){look(trains.find(t=>t.id===btn.dataset.vehicle));listing(true);collapseOptions();announce('Suivi de la rame '+btn.dataset.vehicle)}
 }
 // Faire glisser libère uniquement la caméra. Un tremblement au toucher
 // ne suffit pas pour mettre le suivi en pause.
 let touch=null
 const stopFollowing=()=>{
  if(waiting)waiting.auto=false
  if(!follow)return
  follow=false;listing(true)
  if(nativeMode())map.onTramPause?.()
 }
 map.el.addEventListener('pointerdown',e=>{touch=[e.clientX,e.clientY]})
 map.el.addEventListener('pointermove',e=>{
  if(e.buttons&&(follow||waiting)&&touch&&Math.hypot(e.clientX-touch[0],e.clientY-touch[1])>6)stopFollowing()
 })
 map.el.addEventListener('wheel',stopFollowing,{passive:true})
 mapBox.addEventListener('click',e=>{if(e.target.closest('[data-pan]'))stopFollowing()})
 map.el.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))stopFollowing()})
 const api={
  sim,paint,reserve,snapshot,positions,follow:followId,resume,labelBox(l,t,r,b){obstacles.push([l-2,t-2,r+2,b+2])},
  get termini(){return termini},get active(){return active},get trains(){return waiting&&!live?[]:trains},get time(){return sec},get date(){return date},
  close(){if(active)toggle(false,true);else if(focus)followId(null)},
  end(){clearInterval(timer);obs?.disconnect();motion.removeEventListener?.('change',pauseIfReduced)},
  ground(view=map,volume=false){if(view.layers.trams)tracks(view,sim,active,filter,volume)},
  hit(x,y){
   const id=findTrain(hits,x,y)
   if(!id)return false
   if(nativeMode())return followId(id)
   if(!active)toggle(true,id)
   const t=trains.find(t=>t.id===id)
   look(t);listing(true);return true
  }
 }
 map.transit=api;map.redraw()
 return api
}

// Bake rails into the ground image so that buildings and vegetation hide them.
function tracks(m,sim,active,filter,volume){
 const {c,s}=m
 if(s<.024&&!active)return
 const near=s>=.92
 if(s<.24&&!active)return
 const size=Math.hypot(m.w,m.h/m.cp)*.55/s+260
 const visible=(x,y)=>Math.abs(x-m.X)<size&&Math.abs(y-m.Y)<size
 c.save()
 c.lineCap=c.lineJoin='round'
 const stroke=(path,color,width)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke(path)}
 if(s>.18&&(!near||!voies(m,sim,size,volume))){
  const paths=new Path2D()
  for(const line of sim.rails){
   let prev=null
   for(const pt of line){
    if(prev&&(visible(...prev)||visible(...pt))&&!(m.rendered3D&&m.roads.track((prev[0]+pt[0])/2,(prev[1]+pt[1])/2)!=null)){paths.moveTo(...prev);paths.lineTo(...pt)}
    prev=pt
   }
  }
  if(near){
   stroke(paths,'rgba(24,33,35,.70)',1.63)
   stroke(paths,'rgba(207,202,183,.92)',1.33)
   stroke(paths,'rgba(135,135,125,.86)',1.13)
  }else stroke(paths,'#4852548a',1.8)
 }
 if(active&&!near){
  const lines=sim.lines.filter(l=>filter==='*'||filter===l.id),all=[]
  for(const l of lines){
   const path=new Path2D()
   for(const ls of l.paths){
    if(!ls.length)continue
    path.moveTo(...ls[0]);for(let i=1;i<ls.length;i++)path.lineTo(...ls[i])
   }
   all.push([path,colours[l.id],l])
  }
  for(const [p] of all)stroke(p,'#fffc',6.9/s)
  for(const [p,color,l] of all){
   if(l.id==='C'){
    // Two opposing paths nearly coincide. Dash a single path so the return
    // direction cannot paint over the gaps, even when C is filtered alone.
    const path=new Path2D()
    l.paths[0].forEach((q,i)=>i?path.lineTo(...q):path.moveTo(...q))
    c.setLineDash([7/s,8/s])
    stroke(path,color,4/s)
    c.setLineDash([])
   }else stroke(p,color,3.8/s)
  }
  const stops=new Set()
  for(const l of lines)for(const p of l.stops){
   if(stops.has(p.name)||!visible(p.x,p.y))continue
   stops.add(p.name)
   c.beginPath();c.arc(p.x,p.y,(s>.1?3.5:2.4)/s,0,Math.PI*2);c.fillStyle='white';c.fill()
   c.lineWidth=1.3/s;c.strokeStyle='#40515a';c.stroke()
  }
 }
 c.restore()
}
