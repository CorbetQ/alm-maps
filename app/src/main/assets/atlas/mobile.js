import {vueGuide,cible,panneau} from './guidage.js'
import {appliquerSaison} from './saisons.js'
import {hydro,echelle} from './hydro.js'
import {atmosphere} from './ambiance.js'
// Android mesure la surface après les barres système, les onglets et le clavier.
// Convertir les pixels physiques en pixels CSS avant de construire la projection.
if(window.Angers){
 window.atlasViewport=()=>{
   const px=window.Angers.viewportHeight?.()||0
   const h=px>0?Math.round(px/(window.devicePixelRatio||1)):window.innerHeight
   if(h>0)document.documentElement.style.setProperty('--atlas-height',h+'px')
 }
 window.atlasViewport()
 window.addEventListener('resize',window.atlasViewport)
}
// La carte est l'unique propriétaire de la projection et des altitudes.
export function mobile(map,places,plane,wgs,inspect) {
 const bridge=window.Angers, canvas=document.createElement('canvas'), body=document.body
 canvas.id='mobile-track';canvas.setAttribute('aria-hidden','true')
 document.getElementById('map').append(canvas)
 const c=canvas.getContext('2d'), walk=document.getElementById('walk')
 let agenda=[],line=[],position=null,goal=null,accuracy=0,bearing=null,progress=0,classic=false,fit=false,muted=false
 let vehicule=null
 const ambiance=atmosphere(map,wgs)
 let lastRequest=0,nextRetry=0,tramSequence=0
 map.onTramPause=()=>fleet(false)
 const emitFleet=all=>send('fleet',{...map.transit.snapshot(all),sequence:tramSequence,complete:all===true})
 function fleet(all){
   if(map.transit?.snapshot)emitFleet(all)
   else if(map.loadTransport&&performance.now()>=nextRetry){
    nextRetry=performance.now()+15000
    map.loadTransport().then(()=>{if(map.transit?.snapshot)emitFleet(all)})
   }
 }
 let guide=null
 let center='',timer,clickTimer
 function send(action,value){bridge.message(JSON.stringify([action,value]))}
 const xy=p=>map.trackScreen(...p)
 function dot(p,r,color,outline='#fff',border=3){
   c.beginPath();c.arc(...xy(p),r,0,Math.PI*2);c.fillStyle=color;c.fill()
   if(border){c.strokeStyle=outline;c.lineWidth=border;c.stroke()}
 }
 // La route reste fixe entre deux positions GPS. Conserver un seul tracé
 // projeté, y compris les dénivelés, et son préfixe parcouru. Une rotation,
 // une tuile de relief ou la disponibilité des ponts invalide la projection.
 let route
 function projectRoute(){
   const m=map,grids=m.model.heights
   const key=[m.X,m.Y,m.w,m.h,m.s,m.angle,m.pitch,m.rendered3D,m.layers.relief,
     m.exaggeration,m.roads.loaded,m.model.revision].join('/')
   if(!route||route.line!==line||key!==route.key||grids.length!==route.grids.length||
      grids.some((g,i)=>g!==route.grids[i])){
     const path=new Path2D(),points=line.map(xy)
     path.moveTo(...points[0])
     for(let i=1;i<points.length;i++)path.lineTo(...points[i])
     route={line,key,grids,points,path,done:new Path2D(),end:0}
   }
   const end=Math.min(Math.ceil(progress+1),line.length)
   if(progress>0){
     if(end<route.end){route.done=new Path2D();route.end=0}
     if(!route.end){route.done.moveTo(...route.points[0]);route.end=1}
     while(route.end<end)route.done.lineTo(...route.points[route.end++])
   }
   return route
 }
 function paint(){
   if(classic)return
   if(canvas.width!==map.el.width || canvas.height!==map.el.height){canvas.width=map.el.width;canvas.height=map.el.height}
   c.setTransform(map.d,0,0,map.d,0,0);c.clearRect(0,0,map.w,map.h)
   echelle(map,c,xy)
   if(line.length){
     c.lineCap=c.lineJoin='round'
     const {path,done}=projectRoute()
     c.lineWidth=11;c.strokeStyle='#ffffff';c.stroke(path)
     c.lineWidth=7;c.strokeStyle='#4050d2';c.stroke(path)
     if(progress>0){c.strokeStyle='#536572';c.stroke(done)}
     if(guide?.[6]&&position&&line[progress]){
       c.beginPath();c.moveTo(...xy(line[progress]));c.lineTo(...xy(position))
       c.strokeStyle='#536572';c.stroke()
     }
     dot(line[0],6,'#163734')
     panneau(c,map,line,guide)
   }
   for(const [p,works] of agenda)dot(p,works?7:6,works?'#bc480b':'#6231bb','#fff',2)
   if(goal){
     if(line.length)cible(c,map,goal)
     const [x,y]=xy(goal)
     c.save();c.translate(x,y);c.beginPath()
     c.moveTo(0,0);c.bezierCurveTo(35,-35,7,-46,0,-46);c.bezierCurveTo(-7,-46,-35,-35,0,0)
     c.fillStyle='#be3c2a';c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke()
     c.beginPath();c.arc(0,-29,6,0,Math.PI*2);c.fillStyle='white';c.fill();c.restore()
   }
   if(vehicule){
     const [x,y]=xy(vehicule.pt)
     if(Number.isFinite(x+y)){
       c.save();c.translate(x,y)
       c.fillStyle='#073e4b';c.strokeStyle='#fff';c.lineWidth=3
       c.beginPath();c.arc(0,0,17,0,2*Math.PI);c.fill();c.stroke()
       c.font='bold 14px sans-serif';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
       c.fillText(vehicule.ligne,0,1,29);c.restore()
     }
   }
   if(position){
     dot(position,Math.min(170,Math.max(14,accuracy*map.s)),'#216af226','#125ee990',1)
     if(bearing!==null){
       c.save();c.translate(...xy(position));c.rotate(bearing*Math.PI/180+map.angle)
       c.beginPath();c.moveTo(0,-25);c.lineTo(9,-9);c.lineTo(-9,-9);c.closePath()
       c.fillStyle='#034aba';c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke();c.restore()
     }
     dot(position,8,'#105ce0')
   }
 }
 function update(){
   if(agenda.length||vehicule||map.gauge||goal||position||line.length)paint()
   if(map.moving)return
   const pt=wgs([map.X,map.Y]),key=[...pt,map.s,map.pitch,map.angle].join()
   if(center!==key){center=key;clearTimeout(timer);timer=setTimeout(()=>send('center',[...pt,map.pitch>.02,map.at(map.X,map.Y)?.name||'',map.s,map.angle]),100)}
 }
 const pins=map.showPins, hit=map.hit.bind(map)
 map.showPins=p=>{const ret=pins(p);update();return ret}
 map.hit=(x,y)=>{
   if(classic)return hit(x,y)
   clearTimeout(clickTimer)
   if(!line.length&&agenda.length){
     let best=16,idx=-1
     agenda.forEach(([p],i)=>{const [u,v]=xy(p),d=Math.hypot(u-x,v-y);if(d<best){best=d;idx=i}})
     if(idx>=0){clickTimer=setTimeout(()=>send('agenda',idx),300);return}
   }
   if(!line.length&&!goal&&map.layers.trams&&map.transit?.hit(x,y)){fleet(false);return}
   const coord=wgs(map.point(x,y))
   clickTimer=setTimeout(()=>send('tap',coord),300)
 }
 map.el.addEventListener('dblclick',()=>clearTimeout(clickTimer))
 map.el.addEventListener('pointerdown',()=>{fit=false;send('drag',true)})
 document.addEventListener('click',e=>{
   if(classic)return
   const el=e.target.closest('[data-open]'),p=el&&places.find(p=>p.id===el.dataset.open)
   if(p){e.preventDefault();e.stopImmediatePropagation();send('pin',[p.lon,p.lat,p.name])}
 },true)
 new MutationObserver(()=>send('walk',walk.open)).observe(walk,{attributes:true,attributeFilter:['open']})
 function frame(){
   if(!line.length)return
   let x1=1e6,x2=-1e6,y1=1e6,y2=-1e6
   for(const [x,y] of line){x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)}
   const s=Math.max(.006,Math.min(6,(map.w-105)/Math.max(1,x2-x1),(map.h-150)/Math.max(1,y2-y1)))
   map.fly(wgs([(x1+x2)/2,(y1+y2)/2]),s,0,0,true)
 }
 new ResizeObserver(()=>{if(fit)requestAnimationFrame(frame)}).observe(map.el)
 window.carte=(op,v)=>{
   switch(op) {
     case 'hydro':hydro(map,v,plane,send);paint();break
     case 'ambiance':ambiance(v);break
     case 'positions':
       clearInterval(lastRequest)
       if(map.transit?.positions){if(v||map.transit.snapshot(false).simulated===false)map.transit.positions(v)}
       else if(v){
         let retries=0
         lastRequest=setInterval(()=>{
          if(++retries===40||map.transit?.positions){clearInterval(lastRequest);map.transit?.positions?.(v)}
         },250)
       }
       break
     case 'followTram':
       fit=false
       if(Array.isArray(v)){
        tramSequence=v[1]
        if(v[3])map.transit?.resume(v[0])
        else map.transit?.follow?.(v[0],v[2])
       }else map.transit?.follow?.(v)
       fleet(false);break
     case 'trams':fleet(v);break
     case 'view': fit=false;map.fly(v[0],v[1],v[2],v[3],!!v[4]);break
     case 'vehicule':vehicule=v?{pt:plane(v[0]),ligne:String(v[1]).slice(0,5)}:null;paint();break
     case 'saison':appliquerSaison(map,v);break
     case 'agenda':agenda=v.map(([p,w])=>[plane(p),w]);paint();break
     case 'goal': goal=v?plane(v):null;paint();break
     case 'route': guide=null;route=null;line=v.map(plane);progress=0;fit=!!line.length;if(fit)frame();paint();break
     case 'gps':
       guide=v?.[6]||null
       position=v?plane(v[0]):null
       const city=position?map.at(...position)?.name||'':''
       if(map.gpsTown!==city){map.gpsTown=city;send('sector',city)}
       if(v){accuracy=v[1];bearing=v[2];progress=v[3]
         if(v[4]){
           fit=false
           if(guide){
             const view=vueGuide(map,position,bearing,guide)
             if(view.move)map.fly(wgs([view.x,view.y]),view.scale,view.angle,map.pitch,true)
           }else{
             const angle=v[5]&&bearing!==null?-bearing*Math.PI/180:map.angle
             map.fly(v[0],v[5]?2.1:Math.max(.95,map.s),angle,map.pitch,true)
           }
         }
       }
       paint();break
     case 'tilt':{
       // Valider l’état de caméra immédiatement. Un zoom rapide ne doit
       // pas redémarrer l’animation depuis une pente intermédiaire.
       fit=false
       const pt=wgs([map.X,map.Y])
       map.fly(pt,map.s,map.angle,v?.83:0,true)
       clearTimeout(timer)
       center=[...pt,map.s,map.pitch,map.angle].join()
       send('center',[...pt,map.pitch>.02,map.at(map.X,map.Y)?.name||'',map.s,map.angle])
       break
     }
     case 'zoom':fit=false;map.change({scale:map.s*v});break
     case 'turn':
       fit=false
       map.fly(wgs([map.X,map.Y]),map.s,Math.atan2(Math.sin(map.angle+v),Math.cos(map.angle+v)),map.pitch,true)
       break
     case 'north':fit=false;map.change({angle:0});break
     case 'walk':map.rueMobile(v||undefined);break
     case 'back':if(walk.open)document.getElementById('w-back').click();else if(classic)window.carte('classic',false);break
     case 'classic':
       classic=v;body.classList.toggle('natif',!v)
       if(!v){map.transit?.close();inspect(null);document.querySelectorAll('dialog[open]').forEach(x=>x.close())}
       map.redraw();break
     case 'settings':
       map.reduceMotion=v[0];body.classList.toggle('lisible',v[1]);body.classList.toggle('theme-sombre',!!v[3])
       Object.assign(map.layers,v[2]);map.redraw();document.dispatchEvent(new Event('atlas-effects'));break
   }
 }
 // Une WebView attachée tardivement peut démarrer avec une surface vide.
 // Mesurer une miniature locale et ne signaler que ses dimensions et sa diversité.
 const probe=document.createElement('canvas')
 probe.width=probe.height=12
 const sample=probe.getContext('2d',{willReadFrequently:true})
 let checks=0
 function firstImage(){
   let colors=0
   if(map.el.width&&map.el.height){
     sample.drawImage(map.el,0,0,12,12)
     colors=new Set(new Uint32Array(sample.getImageData(0,0,12,12).data.buffer)).size
   }
   checks++
   if(checks===1||checks%12===0||colors>=5)send('surface',[map.el.width,map.el.height,colors])
   if(colors>=5){
     send('ready',true);center='';map.redraw()
     return
   }
   if(checks>=100)return
   if(checks%12===0){window.atlasViewport();map.resize()}
   setTimeout(firstImage,220)
 }
 map.redraw()
 requestAnimationFrame(()=>requestAnimationFrame(firstImage))
}
