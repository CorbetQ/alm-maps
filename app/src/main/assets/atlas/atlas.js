import {lisieres} from './lisieres.js'
import {arbresProches} from './arbres-proches.js'
import {preparerGeometrie,geometries,lignes,gesteNatif,transitionNative} from './geometrie.js'
import {couvreEcran} from './plan-couvert.js'
import {sol,feuillage,hiverPlan} from './saisons.js'
import {localiserLit,peindreLit,ruisseaux,crue} from './hydro.js'
import {protegerMarques,couvreMarque,masqueBati,placeSurAxe} from './libelles-voirie.js'
import {bergesPlan,parvisAquaVita} from './berges.js'
import {ajouterEmprises,variantesPlan} from './variantes.js'
import {talus} from './talus.js'
import {frontMns} from './controle-mns.js'
import {terrains} from './sports.js'
import {planNight} from './eclairage.js'
import {decoupe,masquerGare,appareils} from './fer.js'
import {survolPlan} from './survol-plan.js'
import {stationProxy} from './stations.js'
import {polesPlan,toitPole} from './poles.js'
import {construireSurvol} from './survol.js'
import {parcPlan} from './jardins.js'
import {abords} from './edifices.js'
import {verdure} from './verdure.js'
import {Streets} from './sols.js'
import {Roads} from './infrastructures.js'
import {Paysage} from './paysage.js'
import {mvt} from './vendor/mvt.js'
// Local ground distances in metres, from a Web Mercator grid scaled at Angers.
const pi=Math.PI,rad=pi/180,R=6378137*Math.cos(47.47*rad),U=2*pi*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
export const plane=([lon,lat])=>[R*lon*rad-cx,-R*Math.asinh(Math.tan(lat*rad))-cy]
export const wgs=([x,y])=>[(x+cx)/R/rad,Math.atan(Math.sinh(-(y+cy)/R))/rad]
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const each=(list,fn)=>{if(list)for(let f of list)fn(f)}
const terrain={fields:'#ececd8',meadow:'#ccdfaa',urban:'#f2eadc',industrial:'#e3e1dc',public:'#e6e1d8',wood:'#81b78b',parking:'#d7dddb',park:'#abd28a',sport:'#b1d6ae',square:'#f4eee2',sand:'#f2e7cb',water:'#68bcd9',bridge:'#e8e5de'}
const roadSize=[1.6,3.8,5.6,6.8,8.2,9.3,10.5,11,13]
const roofs=['#faf9f5','#f5f4ee','#f7f6f2','#fffef9','#f8f6f1']
export const heightColors=['#b6e4cc','#6bcbbb','#27a59e','#167382','#25446b']
const colorH=h=>heightColors[h<4?0:h<7?1:h<12?2:h<20?3:4]
function boxOf(lines) {
 let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9
 for(let line of lines) for(const {x,y} of line){x1=Math.min(x,x1);y1=Math.min(y,y1);x2=Math.max(x,x2);y2=Math.max(y,y2)}
 return [x1,y1,x2,y2]
}
function linesToPath(lines,closed) {
 const path=new Path2D()
 for(const line of lines){if(!line.length)continue;path.moveTo(line[0].x,line[0].y);for(let i=1;i<line.length;i++)path.lineTo(line[i].x,line[i].y);if(closed)path.closePath()}
 return path
}
function projectBorder(rings){
 return rings.map(r=>r.map(p=>{const [x,y]=plane(p);return {x,y}}))
}
// Le raster 3D consomme les sommets directement. Les Path2D des 165 000
// bâtiments ne sont nécessaires qu'au plan ou près d'un point de visite.
export class Trace{
 constructor(p,lines,b,X,Y,id,type){
  this.p=p;this._lines=lines;this.b=b;this.X=X;this.Y=Y;this.id=id;this.type=type
  this._points=null;this._i=this._j=0
 }
 get lines(){
  if(!this._lines){
   this._lines=lignes(this._points,this._i,this._j)
   this._points=null
  }
  return this._lines
 }
 get path(){return this.type===1?null:(this._path??=linesToPath(this.lines,this.type===3))}
}
// Les objets x/y sont construits à la demande. Les limites de la tuile
// permettent d'éliminer d'abord les bâtiments et les voies hors écran.
export function tileFeatures(layer,z,x,y,decoder=geometries) {
 const size=U/2**z,left=x*size-U/2-cx,top=y*size-U/2-cy
 const list=[],batch=decoder(layer,size/layer.extent,left,top)
 for(let i=0;i<layer.length;i++){
  const item=batch?batch.items[i]:layer.feature(i),unit=size/item.extent,p=item.properties
  let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity,lines=null
  if(batch){
   const b=batch.indices[i],a=batch.points
   l=a[b];t=a[b+1];r=a[b+2];d=a[b+3]
   if(p.c==='rail'&&p.k&&z===14)lines=lignes(a,b,batch.indices[i+1])
  }else{
   lines=item.loadGeometry()
   for(const line of lines)for(const pt of line){
    pt.x=pt.x*unit+left;pt.y=pt.y*unit+top
    l=Math.min(l,pt.x);t=Math.min(t,pt.y);r=Math.max(r,pt.x);d=Math.max(d,pt.y)
   }
  }
  if(p.c==='rail'&&p.k&&z===14&&lines.length===1){
   const parts=decoupe(z,x,y,i,0,lines[0])
   if(parts){
    for(const {gare,points}of parts){
     const lines=[points],b=boxOf(lines),X=(b[0]+b[2])/2,Y=(b[1]+b[3])/2
     list.push({p,lines,b,X,Y,id:item.id||i,gare,path:linesToPath(lines,false)})
    }
    continue
   }
  }
  const b=[l,t,r,d],X=(l+r)/2,Y=(t+d)/2
  const obj=new Trace(p,lines,b,X,Y,item.id||i,item.type)
  if(!lines){
   obj._points=batch.points;obj._i=batch.indices[i];obj._j=batch.indices[i+1]
  }
  if(p.c==="water")localiserLit(obj,z,x,y,size,left,top)
  list.push(obj)
 }
 return list
}
// Lors d’un glissement ou d’un changement de cap on retrouve souvent
// les mêmes objets. Conserver une sélection un peu plus large par tuile,
// puis refaire le test précis à chaque image. L’ordre de dessin est inchangé.
function candidates(tile,l,t,r,b){
 if(tile.data.length<240)return tile.data
 const q=tile.area
 if(q&&l>=q.l&&t>=q.t&&r<=q.r&&b<=q.b)return q.items
 const pad=Math.max(42,Math.min(192,(r-l+b-t)*.09))
 l-=pad;t-=pad;r+=pad;b+=pad
 const items=[]
 for(const f of tile.data){
  const v=f.b
  if(v[2]>=l&&v[0]<=r&&v[3]>=t&&v[1]<=b)items.push(f)
 }
 tile.area={l,t,r,b,items}
 return items
}
function inside(x,y,rings){
 let yes=false
 for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j]
  if((a.y>y)!==(b.y>y) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes
 }
 return yes
}
export class Atlas {
 constructor(el,data,showPins,inspect,notice,light=false){
  preparerGeometrie()
  this.light=light
  this.el=el;this.c=el.getContext('2d',{alpha:false});this.showPins=showPins;this.inspect=inspect;this.notice=notice
  this.X=0;this.Y=0;this.s=1;this.pitch=39*rad;this.angle=0;this.tiles=new Map();this.missing=new Set()
  this.defaults={light,streets:true,furniture:true,contact:true,bikes:false,groundPhoto:false,recorded:false,cutaway:false,buildings:true,trees:true,labels:true,pins:true,borders:false,heights:false,relief:true,roofs:true,photo:false,shadows:true,textures:true,trams:true,smooth:true};if(light)Object.assign(this.defaults,{relief:false,roofs:false,textures:false,shadows:false,trams:false});this.layers={...this.defaults};this.exaggeration=1;this.tileVersion=0
  this.cities=data.territoire.cities;this.bounds=data.territoire.bounds
  for(let city of this.cities){city.geo=projectBorder(city.border);city.box=boxOf(city.geo);city.path=linesToPath(city.geo,true)}
  this.edge=linesToPath(projectBorder(data.territoire.border),true)
  this.plan=new Set(data.plan);this.bati=new Set(data.bati);this.objs=[]
  this.model=new Paysage(this,construireSurvol,toitPole);this.streets=new Streets(this);this.roads=new Roads(this);this.resize();this.reset(true)
  new ResizeObserver(()=>this.resize()).observe(el)
  this.events()
 }
 resize(){
  this.w=this.el.clientWidth;this.h=this.el.clientHeight;this.d=Math.min(2,devicePixelRatio||1)
  const w=Math.round(this.w*this.d),h=Math.round(this.h*this.d)
  if(this.el.width!==w)this.el.width=w
  if(this.el.height!==h)this.el.height=h
  this.minScale=Math.min(.014,Math.max(.006,Math.min(this.w/44700,this.h/39300)))
  this.redraw()
 }
 reset(instant=false){this.fly([this.w<650?-.5597:-.55774,47.47091],this.w<650?Math.min(1.38,this.w/380):Math.min(1.52,Math.max(.82,this.w/960)),this.light?0:.16,this.light?0:49*rad,instant)}
 fit(bounds=this.bounds){
  const [l,b,r,t]=bounds,[x1,y1]=plane([l,t]),[x2,y2]=plane([r,b])
  if(!this.moving&&!this.pitch&&!this.layers.photo&&this.c.canvas&&this.w&&this.h){
   const image=document.createElement('canvas')
   image.width=this.el.width;image.height=this.el.height
   image.getContext('2d').drawImage(this.c.canvas,0,0)
   this.fitFrame={image,X:this.X,Y:this.Y,s:this.s,angle:this.angle,id:(this.anim||0)+1}
  }
  this.fly(wgs([(x1+x2)/2,(y1+y2)/2]),Math.min((this.w-62)/(x2-x1),(this.h-108)/(y2-y1)),0,0)
 }
 basis(){
  this.ca=Math.cos(this.angle);this.sa=Math.sin(this.angle);this.cp=Math.cos(this.pitch);this.sp=Math.sin(this.pitch)
 }
 trackScreen(x,y,z=0){
  if(this.rendered3D&&this.sp>.005)z+=this.roads.track(x,y)||0
  return this.screen(x,y,z)
 }
 screen(x,y,z=0){
  let dx=x-this.X,dy=y-this.Y
  if(this.sp>.005&&this.layers.relief){
   const ref=this.origin
   if(!ref||ref.x!==this.X||ref.y!==this.Y||ref.grids!==this.model.heights)
    this.origin={x:this.X,y:this.Y,grids:this.model.heights,z:this.model.get(this.X,this.Y)}
   z+=(this.model.get(x,y)-this.origin.z)*this.exaggeration
  }
  return [this.w/2+(dx*this.ca-dy*this.sa)*this.s,this.h/2+((dx*this.sa+dy*this.ca)*this.cp-z*this.sp)*this.s]
 }
 point(x,y){
  let dx=(x-this.w/2)/this.s,dy=(y-this.h/2)/this.cp/this.s
  return [this.X+dx*this.ca+dy*this.sa,this.Y-dx*this.sa+dy*this.ca]
 }
 at(x,y){
  return this.cities.find(c=>x>=c.box[0]&&x<=c.box[2]&&y>=c.box[1]&&y<=c.box[3]&&inside(x,y,c.geo))
 }
 redraw(){
  if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=null;this.draw()})
 }
 fly(coords,s=this.s,ang=this.angle,pitch=this.pitch,instant=false,keepScale=false){
  clearTimeout(this.stopTimer)
  if(this.layers.light&&pitch>0)this.detail()
  let [tx,ty]=plane(coords);s=clamp(s,this.minScale,36)
  const [x,y,old,a,p]=[this.X,this.Y,this.s,this.angle,this.pitch]
  const distance=Math.hypot(tx-x,ty-y)
  const low=Math.min(old,s,Math.max(this.minScale,Math.min(this.w,this.h)*.9/(distance+.1)))
  const far=!keepScale&&distance*old>this.w*1.1&&distance*s>this.w*1.1
  const start=performance.now(),time=far?1000:distance*old>160?650:390
  const id=this.anim=(this.anim||0)+1
  this.followId=keepScale?id:0
  // Un déplacement vers un lieu connu laisse 390 à 1 000 ms avant
  // l'arrêt. Donner la priorité au centre de destination sans bloquer
  // la limite des six tuiles d'aperçu du geste en cours.
  if(!instant&&distance*s>42&&!this.reduceMotion)this.anticiper(tx,ty,s)
  const tick=()=>{
   if(id!==this.anim)return
   let f=instant||this.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-start)/time)
   if(!transitionNative(this,x,y,old,a,p,tx,ty,s,ang,pitch,low,f,far)){
    let t=f*f*(3-2*f)
    this.X=x+(tx-x)*t;this.Y=y+(ty-y)*t
    this.s=far?(t<.5?old*(low/old)**(t*2):low*(s/low)**(t*2-1)):old*(s/old)**t
    this.angle=f===1?ang:a+Math.atan2(Math.sin(ang-a),Math.cos(ang-a))*t;this.pitch=p+(pitch-p)*t
   }
   this.basis();this.moving=f<1;this.redraw()
   if(f<1)requestAnimationFrame(tick)
  }
  tick()
 }
 change(options){this.fly(wgs([this.X,this.Y]),options.scale??this.s,options.angle??this.angle,options.pitch??this.pitch)}
 zoomAt(f,x,y){
  if(gesteNatif(this,0,x,y,x,y,f))return
  let a=this.point(x,y)
  this.s=clamp(this.s*f,this.minScale,36)
  let b=this.point(x,y)
  this.X+=a[0]-b[0];this.Y+=a[1]-b[1]
 }
 detail(){
  if(!this.layers.light)return
  Object.assign(this.layers,{light:false,roofs:true,relief:true,shadows:true,textures:true})
  this.roads.init()
  this.model.illustrate?.()
 }
 pan(x,y,fine=false){
  const u=fine?Math.max(1,this.s*2):Math.min(100,this.w/4,this.h/4)
  this.fly(wgs(this.point(this.w/2+x*u,this.h/2+y*u)))
 }
 events(){
  let pointers=new Map(),initial=null,drag=false
  const local=e=>{let b=this.el.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
  const pinch=()=>{let [[x,y],[a,b]]=[...pointers.values()];return [Math.hypot(x-a,y-b),Math.atan2(y-b,x-a),(x+a)/2,(y+b)/2]}
  const wake=()=>{this.anim++;this.moving=true;clearTimeout(this.stopTimer);this.stopTimer=setTimeout(()=>{this.moving=false;this.redraw()},150)}
  this.el.addEventListener('contextmenu',e=>e.preventDefault())
  this.el.onpointerdown=e=>{
   clearTimeout(this.stopTimer);this.anim++;this.el.setPointerCapture(e.pointerId);initial=local(e);pointers.set(e.pointerId,initial)
   drag=pointers.size>1||e.button!==0
  }
  this.el.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return
   let [x,y]=local(e),[ox,oy]=pointers.get(e.pointerId)
   if(!drag&&Math.hypot(x-initial[0],y-initial[1])<(e.pointerType==="touch"?10:7))return
   drag=true;this.anim++;this.moving=true
   const p=pointers.size===2?pinch():null
   pointers.set(e.pointerId,[x,y])
   if(p){
    let n=pinch()
    if(Math.min(n[0],p[0])<8)return
    if(gesteNatif(this,0,p[2],p[3],n[2],n[3],n[0]/p[0],n[1]-p[1])){
     this.basis();this.redraw();return
    }
    const a=this.point(p[2],p[3])
    const next=this.angle+n[1]-p[1]
    this.angle=Math.atan2(Math.sin(next),Math.cos(next));this.s=clamp(this.s*n[0]/Math.max(p[0],1),this.minScale,36);this.basis()
    let b=this.point(n[2],n[3]);this.X+=a[0]-b[0];this.Y+=a[1]-b[1]
   }else if(e.buttons===2||e.shiftKey){
    if(oy!==y)this.detail()
    if(!gesteNatif(this,2,ox,oy,x,y)){
     this.angle+=(x-ox)*.008;this.pitch=clamp(this.pitch+(oy-y)*.005,0,1.14)
    }
    this.basis()
   }else if(!gesteNatif(this,1,ox,oy,x,y)){
    let b=this.point(this.w/2+ox-x,this.h/2+oy-y);[this.X,this.Y]=b
   }
   this.redraw()
  }
  this.el.onpointerup=e=>{
   if(!pointers.delete(e.pointerId)||pointers.size)return
   if(!drag&&e.button===0)this.hit(...local(e))
   this.moving=false;this.redraw()
  }
  this.el.onlostpointercapture=this.el.onpointercancel=e=>{
   if(pointers.delete(e.pointerId)&&!pointers.size){drag=true;this.moving=false;this.redraw()}
  }
  this.el.ondblclick=e=>{this.inspect(null);wake();this.zoomAt(1.7,...local(e));this.redraw()}
  this.el.addEventListener('wheel',e=>{
   e.preventDefault();wake()
   if(e.shiftKey)this.angle+=e.deltaY*.0025
   else this.zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?30:1)*(e.ctrlKey?.012:.0024),-.62,.62)),...local(e))
   this.redraw()
  },{passive:false})
  this.el.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return
   const a={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(a)this.pan(...a,e.shiftKey)
   else if(e.key==='Enter'||e.key===' '){if(!e.repeat)this.inspectCenter?.()}
   else if(['+','=','-'].includes(e.key))this.change({scale:this.s*(e.key==='-'?.57:1.75)})
   else if(['q','d'].includes(e.key))this.change({angle:this.angle+(e.key==='q'?-1:1)*pi/8})
   else return
   e.preventDefault()
  }
 }
 hit(x,y,buildingOnly=false){
  if(!buildingOnly&&this.transit?.hit(x,y))return
  if(this.rendered3D)return this.inspect(this.model.hit(x,y))
  if(this.pitch>.005||this.layers.photo)return this.inspect(null)
  if(this.layers.buildings)for(let i=this.objs.length-1;i>=0;i--){
   let obj=this.objs[i],h=(obj.p.frontMns??obj.p.h)*this.sp*this.s
   const [px,py]=this.point(x,y+h),[ax,ay]=this.point(x,y)
   if(obj.p.rayonToit&&this.s>=.48&&this.layers.roofs&&!this.layers.light&&!this.layers.heights&&Math.hypot(ax-obj.X,ay-obj.Y)<=obj.p.rayonToit)return this.inspect(obj)
   const [l,t,r,b]=obj.b
   if(Math.max(px,ax)<l||Math.min(px,ax)>r||Math.max(py,ay)<t||Math.min(py,ay)>b)continue
   if(inside(px,py,obj.lines)||inside(ax,ay,obj.lines)||inside((px+ax)/2,(py+ay)/2,obj.lines))return this.inspect(obj)
  }
  this.inspect(null)
 }
 anticiper(tx,ty,s){
  if(!this.tiles||!this.plan||this.layers.light||globalThis.document?.hidden||globalThis.navigator?.connection?.saveData)return
  let enCours=0
  for(const t of this.tiles.values())if(t.pending)enCours++
  const charger=(z,batiment)=>{
   if(enCours>=2)return
   const taille=U/2**z,x=Math.floor((tx+cx+U/2)/taille),y=Math.floor((ty+cy+U/2)/taille)
   const nom=batiment?x+'/'+y:z+'/'+x+'/'+y
   const cle=(batiment?'bati/':'plan/')+nom
   if((batiment?this.bati:this.plan)?.has(nom)&&!this.tiles.has(cle)&&!this.missing.has(cle)){
    enCours++
    this.request(cle,z,x,y,batiment,true)
   }
  }
  charger(s<.062?10:s<.25?12:14,false)
  if(s>=.205&&this.layers.buildings)charger(14,true)
 }
 async request(key,z,x,y,building,prediction=false){
  const billet={pending:true,at:performance.now(),prediction}
  this.tiles.set(key,billet)
  try{
   const url='./data/'+key+'.bin'
   const response=await fetch(url)
   if(!response.ok)throw Error(response.status)
   const body=response.body.pipeThrough(new DecompressionStream('gzip'))
   const layers=mvt(new Uint8Array(await new Response(body).arrayBuffer()))
   const data=tileFeatures(building?layers.batiments:layers.plan,z,x,y)
   if(building)for(const obj of data)frontMns(obj.id,obj.p)
   this.tiles.set(key,{at:performance.now(),data})
   if(billet.prediction)return
   this.tileVersion++
  }catch(e){
   if(billet.prediction){this.tiles.delete(key);return}
   console.warn('Tuile indisponible',key,e)
   this.tiles.delete(key);this.missing.add(key)
   if(this.missing.size===1)this.notice('Une partie de la carte est indisponible. Rechargez la page pour réessayer.')
  }
  if(!this.tileTimer)this.tileTimer=setTimeout(()=>{this.tileTimer=null;this.redraw()},65)
  if(![...this.tiles.values()].some(t=>t.pending)){
   clearTimeout(this.tileTimer);this.tileTimer=null;this.redraw()
  }
 }
 gather(z,bld,rect,items,overscan=false){
  let size=U/2**z,pad=bld?.15*size+120:0,dx=U/2+cx,dy=U/2+cy
  const [l,t,r,b]=rect
  let pending=0
  const w=this.w/(2*this.s)+74,h=this.h/(2*this.s*this.cp)+230
  for(let x=Math.floor((l+dx-pad)/size);x<=Math.floor((r+dx+pad)/size);x++)
   for(let y=Math.floor((t+dy-pad)/size);y<=Math.floor((b+dy+pad)/size);y++){
    const name=bld?x+'/'+y:z+'/'+x+'/'+y
    if(!(bld?this.bati:this.plan).has(name))continue
    const key=(bld?'bati/':'plan/')+name
    if(this.missing.has(key)){this.failedView?.add(key);continue}
    const tile=this.tiles.get(key)
    if(!tile){if(!this.moving||pending<6)this.request(key,z,x,y,bld);pending++;continue}
    if(tile.pending){tile.prediction=false;pending++;continue}
    tile.at=performance.now()
    for(const f of candidates(tile,l,t,r,b)){
     const bounds=f.b,x1=bounds[0],y1=bounds[1],x2=bounds[2],y2=bounds[3]
     if(x2<l||x1>r||y2<t||y1>b)continue
     let X=f.X-this.X,Y=f.Y-this.Y
     if(!overscan&&(x2-x1+y2-y1)<80&&(Math.abs(X*this.ca-Y*this.sa)>w||Math.abs(X*this.sa+Y*this.ca)>h))continue
     let key=bld?'bati':f.p.c
     ;(items[key]??=[]).push(f)
    }
   }
  if(bld){
   ajouterEmprises(this,rect,items,Trace)
   this.temps?.ajouter?.(rect,items)
  }
  // La promenade peuple F.street après le dernier gather, le survol avant.
  if(this.temps&&!this.collecteRue)this.temps.filtrer(items,bld)
  return pending
 }
 // Le fond est indépendant des textes, épingles et rames mobiles.
 labelData(F){
  const {place,river,landmark,road,stop}=F
  return {place,river,landmark,road,stop,marques:protegerMarques(this,F.street),highways:F.highways?{model:F.highways.model}:null}
 }
 // Un plan simplifié orienté au nord couvre les bords découverts. La marge
 // absorbe les petits glissements et la rotation, sans redécoder les rues.
 gesture(){
  const {w,h,s,d,c,cp,X,Y}=this
  // Sans bord découvert, aucune sélection spatiale, peinture ou recherche
  // de tuile basse résolution n'est nécessaire pendant le pincement.
  const plan=this.planCache?.key?this.planCache:null
  const old=plan?.view||(this.pitch>.005&&this.model.view)
  if(old&&couvreEcran(this,old)){
   c.setTransform(d,0,0,d,0,0)
   if(this.model.movingView(this,old,plan?.image||this.model.out?.canvas)){
    this.rendered3D=false;this.showPins(0);this.transit?.paint()
    return
   }
  }
  const diameter=Math.hypot(w,h/cp),radius=diameter*.5/s
  let base=this.gestureBase
  if(!base||radius>base.radius||radius<base.radius*.4||
    Math.max(Math.abs(base.x-X),Math.abs(base.y-Y))+radius>base.radius||
    (base.pending&&base.version!==this.tileVersion)||base.hydro!==(this.hydroRevision||0)){
   const size=Math.min(900,Math.ceil(diameter)),r=radius*1.45,F={}
   const image=base?.image||document.createElement('canvas')
   if(image.width!==size||image.height!==size)image.width=image.height=size
   const ctx=image.getContext('2d',{alpha:false}),zoom=size/(r*2)
   const pending=this.gather(s<.065?10:12,false,[X-r,Y-r,X+r,Y+r],F,true)
   ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#e6e8df';ctx.fillRect(0,0,size,size)
   ctx.setTransform(zoom,0,0,zoom,size/2-X*zoom,size/2-Y*zoom)
   for(const k of ['urban','park','wood','water','square']){ctx.fillStyle=terrain[k];each(F[k],f=>ctx.fill(f.path,'evenodd'))}
   ctx.strokeStyle='#afb5b8';ctx.lineWidth=6;ctx.lineCap='round';each(F.road,f=>ctx.stroke(f.path))
   base=this.gestureBase={x:X,y:Y,radius:r,image,pending,version:this.tileVersion,hydro:this.hydroRevision||0}
  }
  c.setTransform(d,0,0,d,0,0)
  c.save();c.translate(w/2,h/2);c.scale(s,s*cp);c.rotate(this.angle)
  c.imageSmoothingEnabled=false
  c.drawImage(base.image,base.x-X-base.radius,base.y-Y-base.radius,2*base.radius,2*base.radius)
  c.restore()
  planNight(this,null)
  if(this.planCache?.key)this.model.movingView(this,this.planCache.view,this.planCache.image)
  else if(this.pitch>.005)this.model.movingView(this)
  this.rendered3D=false;this.showPins(0);this.transit?.paint()
 }
 draw(){
  if(!this.w||!this.h)return
  this.basis()
  const {w,h,s,d,c,ca,sa,cp}=this
  const [left,bottom,right,top]=this.bounds
  const [x0,y1]=plane([left,bottom]),[x1,y0]=plane([right,top])
  this.X=clamp(this.X,x0,x1);this.Y=clamp(this.Y,y0,y1)
  const fit=this.fitFrame
  if(fit&&fit.id===this.anim&&this.moving){
   const dx=fit.X-this.X,dy=fit.Y-this.Y
   c.save();c.setTransform(d,0,0,d,0,0);c.fillStyle='#e2ebde';c.fillRect(0,0,w,h)
   c.translate(w*.5+(dx*ca-dy*sa)*s,h*.5+(dx*sa+dy*ca)*s)
   c.rotate(this.angle-fit.angle);c.scale(s/fit.s,s/fit.s)
   c.drawImage(fit.image,-w*.5,-h*.5,w,h);c.restore()
   this.showPins(0);this.transit?.paint()
   return
  }
  this.fitFrame=null
  // En suivi, le calcul précédent peut durer plus qu’un recentrage.
  // Afficher le déplacement et ne préparer que la dernière cible lorsque
  // le worker rend la main. Le retour du worker déclenche redraw().
  const waitFollow=this.followId===this.anim&&this.pitch>.005&&this.model.job&&
   this.model.job.key!==this.model.viewKey()
  if(this.moving||waitFollow){
   this.gesture()
   return
  }
  this.gestureBase=null
  // À caméra fixe, ne pas refaire les sélections spatiales et la voirie
  // pour un simple changement de position GPS ou de rame.
  const reuse=!this.layers.photo&&!this.layers.groundPhoto&&!this.model.loading&&!this.roads.pending
  if(this.pitch>.005&&reuse&&this.reliefCache&&!this.streets.pending&&
    this.reliefCache.key===this.model.key&&this.model.key===this.model.viewKey()&&!this.model.job){
   const frame=this.reliefCache
   this.rendered3D=true
   if(frame.image){
    c.setTransform(1,0,0,1,0,0);c.drawImage(frame.image,0,0)
    c.setTransform(d,0,0,d,0,0)
    this.objs=this.model.features
   }else{
    c.setTransform(d,0,0,d,0,0)
    this.model.paintFrame(this)
    // Ne conserver une copie à l'échelle de l'écran qu'au deuxième
    // affichage. Elle évite le filtre haute qualité sur les trames suivantes.
    if(frame.painted&&this.el.width*this.el.height<=1400000){
     frame.image=this.snapshot()
    }
    frame.painted=true
   }
   this.overlays(frame.F,0)
   return
  }
  this.reliefCache=null
  // Une seule image 2D opaque à la résolution de l’écran.
  const cacheable=reuse&&!this.pitch&&!this.layers.light&&this.el.width*this.el.height<=2400000
  const key=cacheable&&[w,h,d,this.X,this.Y,s,this.angle,this.exaggeration,this.selected,this.wall,
   this.tileVersion,this.model.revision,this.sky?.night,this.hydroRevision||0,!!this.transit,...Object.values(this.layers)].join('/')
  if(key&&this.planCache?.key===key&&!this.streets.absent.length){
   c.setTransform(1,0,0,1,0,0);c.drawImage(this.planCache.image,0,0)
   c.setTransform(d,0,0,d,0,0)
   this.rendered3D=false
   this.objs=this.planCache.objs
   this.overlays(this.planCache.F,0)
   return
  }
  if(this.planCache){this.planCache.key=null;this.planCache.F=this.planCache.objs=null}
  if(!cacheable)this.planCache=null
  const pad=168+20/s
  const ex=(w*Math.abs(ca)+h*Math.abs(sa)/cp)/s/2+pad,ey=(w*Math.abs(sa)+h*Math.abs(ca)/cp)/s/2+pad
  const rect=[this.X-ex,this.Y-ey,this.X+ex,this.Y+ey],F={}
  this.model.terrain?.(rect)
  F.highways=this.roads.select(rect)
  F.street=this.streets.select(rect,F.highways,F)
  const z=s<.062?10:s<.25?12:14
  let pending=this.gather(z,false,rect,F)
  if(s>=.205&&this.layers.buildings)pending+=this.gather(14,true,rect,F)
  // Wait briefly for a group of tiles. The last callback always draws the complete frame.
  const scene=[w,h,this.X,this.Y,s,this.pitch,this.angle].join('/')
  if(pending&&this.previewScene===scene&&performance.now()-this.previewTime<240){
   this.showPins(pending)
   return
  }
  this.previewScene=scene;this.previewTime=performance.now()
  if(this.tiles.size>125){
   const list=[...this.tiles].filter(([k,t])=>!t.pending&&performance.now()-t.at>1400).sort((a,b)=>a[1].at-b[1].at)
   for(let [key] of list.slice(0,this.tiles.size-100))this.tiles.delete(key)
  }
  c.setTransform(d,0,0,d,0,0)
  this.rendered3D=this.pitch>.005||this.layers.photo
  if(this.rendered3D){
   try{
    const ready=this.model.draw(F,rect,pending)
    const job=this.model.job,preview=job&&job.key===this.model.viewKey()
    if((ready||preview)&&reuse&&!pending&&!this.model.loading&&!this.streets.pending&&!this.streets.absent.length){
     this.reliefCache={key:ready?this.model.key:job.key,F:this.labelData(F)}
    }
    if(!ready){
     this.rendered3D=false
     if(this.tempScene===scene&&!preview&&performance.now()-this.tempTime<320){
      this.showPins(pending+this.model.loading+(this.model.job?1:0))
      return
     }
     this.tempScene=scene;this.tempTime=performance.now()
     if(preview){
      // Le worker a déjà reçu ce fond. Montrer son rectangle central,
      // sans retracer les chaussées ni les quais pendant la projection.
      const image=this.model.bg.canvas,vh=h*job.W/w/cp
      c.drawImage(image,0,(image.height-vh)/2,job.W,vh,0,0,w,h)
     }else{
      c.fillStyle='#ddded4';c.fillRect(0,0,w,h)
      c.save();c.translate(w/2,h/2);c.scale(s,s*cp);c.rotate(this.angle);c.translate(-this.X,-this.Y)
      c.lineCap=c.lineJoin='round'
      this.ground(F)
      c.restore()
     }
     planNight(this,F)
     this.model.movingView(this)
    }
    if(this.reliefCache){
     this.overlays(this.reliefCache.F,ready?0:1)
     return
    }
    const boxes=this.showPins(pending+(this.model.job?1:0)+this.model.loading+(this.layers.photo?this.model.photoPending||0:0))
    this.transit?.reserve?.(boxes)
    if(!this.streetCompare&&this.layers.labels&&(ready||!pending))this.labels(F,boxes)
    this.transit?.paint()
    return
   }catch(err){
    this.rendered3D=false
    if(!this.hasWarned){console.error(err);this.notice('Mode simplifié activé.');this.hasWarned=true}
   }
  }
  c.fillStyle='#f0eee7';c.fillRect(0,0,w,h)
  c.save();c.translate(w/2,h/2);c.scale(s,s*cp);c.rotate(this.angle);c.translate(-this.X,-this.Y)
  c.lineCap=c.lineJoin='round'
  this.ground(F)
  if(this.layers.trams&&F.bati&&s>.17&&!this.layers.heights)F.bati=F.bati.filter(f=>!stationProxy(f.id)||f.id===this.selected)
  this.structures(F.bati||[])
  if(!this.temps){survolPlan(c,this,F);variantesPlan(this,this.objs)}
  else this.temps.plan?.(this)
  if(this.layers.trees&&s>.34&&(!this.moving||s>1.2))this.vegetation(F)
  if(this.layers.borders||s<.06){
   c.fillStyle='#f8fbf988'
   const mask=new Path2D(this.edge);mask.rect(-2e5,-2e5,4e5,4e5);c.fill(mask,'evenodd')
   c.lineWidth=1/s;c.strokeStyle='#4a797299';c.setLineDash([4/s,4/s])
   for(let city of this.cities)c.stroke(city.path)
   c.setLineDash([]);c.lineWidth=2/s;c.strokeStyle='#12786e';c.stroke(this.edge)
  }
  c.restore()
  planNight(this,F)
  if(key&&!pending&&!this.streets.pending&&!this.streets.absent.length&&!this.model.loading){
   const image=this.snapshot(this.planCache?.image)
   const view={x:this.X,y:this.Y,s,cp,a:this.angle,w,h}
   this.planCache={image,key,view,objs:this.objs,F:this.labelData(F)}
  }
  this.overlays(key&&this.planCache?.key===key?this.planCache.F:F,pending)
 }
 snapshot(image){
  if(!image||image.width!==this.el.width||image.height!==this.el.height){
   image=document.createElement('canvas');image.width=this.el.width;image.height=this.el.height
  }
  image.getContext('2d',{alpha:false}).drawImage(this.el,0,0)
  return image
 }
 overlays(F,pending){
  let boxes=this.showPins(pending)
  this.transit?.reserve?.(boxes)
  if(!this.streetCompare&&this.layers.labels)this.labels(F,boxes)
  this.transit?.paint()
 }

 ground(F,volume=false){
  const {s,c}=this
  const area=(key)=>{
   if(key==="water"){ruisseaux(this,c,F);return peindreLit(this,c,F.water)}
   c.fillStyle=c.strokeStyle=sol(this,key,terrain[key]);c.lineWidth=.55/s
   each(F[key],f=>{c.fill(f.path,'evenodd');if(f.p.s>6000)c.stroke(f.path)})
  }
  for(const key of Object.keys(terrain)){
   if(key==='wood'&&this.temps?.terres)this.temps.terres(this,c)
   if(key!=='bridge'&&!(key==='square'&&F.street))area(key)
   if(!this.temps&&key==='public'&&F.highways&&this.roads.grass&&s<.48){c.fillStyle='#b4d88e';c.fill(this.roads.grass,'evenodd')}
  }
  if(!this.temps){
   verdure(this,c)
   talus(this,c,F)
   parvisAquaVita(this,F)
   terrains(c,this)
  }
  let groups=[[],[]]
  if(!F.street)each(F.road,f=>{
   const k=f.p.k
   if(F.highways&&(k>=4||f.p.b||f.p.t&&k===3))return
   if((k===0&&s<.39)||(k===1&&s<.14)||(k<=3&&s<.025))return
   if(f.p.t&&s<.25)return
   ;(groups[+!!f.p.b][k]??=[]).push(f)
  })
  const roads=(data,bridges)=>{
   c.lineCap=c.lineJoin="round"
   for(let casing of [true,false]){
    if(casing&&s<.07)continue
    for(let k=0;k<data.length;k++)if(data[k]){
     if(!k&&casing)continue
     const width=Math.max(roadSize[k],(k>=5?1.8:k>=4?1.2:k>1?.91:.64)/s)
     c.lineWidth=casing?width+(bridges?2.3:1.55)/s:width
     const proche=s>=1.16&&volume&&!this.layers.photo
     const teinte=proche?(k===0?'#e1dac9':k===1?'#bcc0bc':k===2?'#aab0af':'#95a2ab'):
      k>=6?'#ffe9b7':k===0?'#fffdf5':'#fff'
     c.strokeStyle=casing?(bridges?'#b7b9b4':'#d6d3ca'):teinte
     each(data[k],f=>{
      if(f.p.t)c.globalAlpha=.4
      c.stroke(f.path)
      if(f.p.t)c.globalAlpha=1
     })
    }
   }
  }
  roads(groups[0],false)
  if(!F.highways){area('bridge');roads(groups[1],true)}
  if(s>.03)each(F.rail,f=>{
   if(F.highways&&f.p.b||f.p.t&&!f.gare||(!f.p.k&&s<.1))return
   if(f.gare&&!this.temps&&(masquerGare(this,volume)||(!volume&&!this.eye&&this.pitch<=.005&&s>.36&&!(s>1.5&&F.street)&&!this.layers.photo&&!this.layers.groundPhoto&&!this.layers.recorded)))return
   if(!f.p.k&&s>=.92&&this.layers.trams&&!this.layers.photo&&(this.tramGround||this.transit?.sim?.rails?.length))return
   if(f.p.k&&s>1.5&&F.street){layTrack(c,f,s);return}
   c.strokeStyle=f.p.k?'#b1b1af':'#cabec0';c.lineWidth=f.p.k?Math.max(1.35/s,2):Math.max(.95/s,1.1);c.stroke(f.path)
   if(s>.25&&f.p.k){c.setLineDash([5,6]);c.strokeStyle='#fff';c.lineWidth=Math.max(.65/s,.9);c.stroke(f.path);c.setLineDash([])}
  })
  if(!this.temps){
   if(F.rail?.length)appareils(c,this)
   parcPlan(c,this);polesPlan(c,this);abords(c,this)
  }else parcPlan(c,this)
  if(!volume){this.roads.draw(c,F,false);crue(this,c)}
  if(!this.pitch&&!this.layers.photo)this.transit?.ground()
 }
 structures(buildings){
  const {c,s,sp,cp,ca,sa,layers}=this
  const ratio=sp/cp,shade=s>.32&&ratio>.04,detail=shade&&(!this.moving||s>1.3)
  let objs=this.objs=buildings.filter(f=>f.p.m2*s*s>1.3)
  if(detail){
   for(let f of objs)f.order=(f.X*sa+f.Y*ca)
   objs.sort((a,b)=>a.order-b.order)
   c.fillStyle='rgba(55,67,71,.21)'
   for(let f of objs){
    let h=f.p.frontMns??f.p.h,x=(ca*.42+sa*.29)*h,y=(-sa*.42+ca*.29)*h
    c.translate(x,y);c.fill(f.path,'evenodd');c.translate(-x,-y)
   }
  }
  c.lineWidth=.65/s;c.strokeStyle='#cacbc5'
  for(let f of objs){
   const h=f.p.frontMns??f.p.h,dh=h*ratio,m=layers.heights?colorH(f.p.h):null
   const active=this.selected===f.id
   if(detail){
    for(let ring of f.lines){
     for(let i=1;i<ring.length;i++){
      const a=ring[i-1],b=ring[i],dx=b.x-a.x,dy=b.y-a.y
      if(dx*ca-dy*sa>0)continue
      const light=(dx*sa+dy*ca)/Math.max(.01,Math.hypot(dx,dy))
      c.fillStyle=active?'#317e76':m?'#5c8e8d':light>.42?'#a4acad':light>-.2?'#b2b9b8':light>-.73?'#cbcbc4':'#dedbd1'
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(b.x-dh*sa,b.y-dh*ca);c.lineTo(a.x-dh*sa,a.y-dh*ca);c.closePath();c.fill()
     }
    }
   }
   if(detail)c.translate(-dh*sa,-dh*ca)
   c.fillStyle=active?'#5fd0bb':m||(!detail?(shade?'#e4e3df':'#d5d4ce'):f.p.n==='Château'?'#f7edda':roofs[f.id%roofs.length])
   c.fill(f.path,'evenodd')
   if(active||s>.51&&(!this.moving||detail)){
    c.strokeStyle=active?'#09776c':m?'#ffffff66':detail?'rgba(152,156,151,.59)':'#bdbeb7'
    c.lineWidth=(active?2:detail?.65:.55)/s;c.stroke(f.path)
   }
   if(detail)c.translate(dh*sa,dh*ca)
  }
 }
 vegetation(F){
  const {s,c}=this
  const tree=(x,y,n)=>{
   if(this.temps?.sansArbre?.(x,y))return
   let r=2.3+(n%10)*.17
   const teinte=feuillage(this.saison,x,y)
   if(teinte===0)return hiverPlan(c,x,y,r)
   c.fillStyle='rgba(52,104,68,.19)';c.beginPath();c.arc(x+1.5,y+1.55,r,0,2*pi);c.fill()
   c.fillStyle=teinte?'#'+teinte.toString(16):['#a4d48a','#90c77b','#8bc87c','#b2d88d','#a9ce75'][n%5]
   c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()
   if(s>1.8){c.fillStyle='#ffffff38';c.beginPath();c.arc(x-.28*r,y-.32*r,.55*r,0,2*pi);c.fill()}
  }
  if(!this.temps)bergesPlan(this,F)
  if(!this.temps){
   const rayon=Math.hypot(this.w,this.h)/(2*s)+10
   for(const [x,y] of arbresProches(lisieres,this.X,this.Y,rayon))
    tree(x/10,y/10,Math.abs(x*73+y))
  }
  each(F.tree,f=>tree(f.X,f.Y,f.id))
  each(F.alley,f=>{for(let line of f.lines){
   let total=0
   for(let i=1;i<line.length;i++){
    let a=line[i-1],b=line[i],dist=Math.hypot(a.x-b.x,a.y-b.y)
    while(total<dist){tree(a.x+(b.x-a.x)*total/dist,a.y+(b.y-a.y)*total/dist,i+Math.floor(total));total+=8}
    total-=dist
   }
  }})
 }
 labels(F,boxes){
  // L'aperçu en attente du worker peut encore montrer l'ancienne caméra.
  // N'inscrire aucun placement dans le cache avant la projection définitive.
  if(this.pitch>.005&&!this.rendered3D)return
  const {s,c,w,h}=this
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  // Ne mémoriser que les textes réellement visibles. Toute variation des
  // rectangles réservés aux épingles ou aux terminus refait le placement.
  const key=F.marques&&document.fonts?.status==='loaded'?JSON.stringify(boxes):null
  const paint=(txt,x,y,size,color,weight,angle,style,a,b)=>{
   this.transit?.labelBox?.(x-a,y-b,x+a,y+b)
   c.font=style+' '+weight+' '+size+'px Atlas, sans-serif'
   c.save();c.translate(x,y);c.rotate(angle)
   c.strokeStyle=style?'#e3f7fc':'#ffffff';c.lineWidth=style?2:3.5
   if(this.sky?.night>.56&&!this.layers.heights){c.strokeStyle='#0a1c30';c.lineWidth=4;color=style?'#ace6fc':'#f0f7ff'}
   if(this.layers.photo){c.strokeStyle='rgba(15,27,34,.74)';c.lineWidth=3.4;color=style?'#d6f6ff':'#fff'}
   c.strokeText(txt,0,0);c.fillStyle=color;c.fillText(txt,0,0);c.restore()
  }
  if(key&&key===F.labelKey){
   for(const args of F.visibleLabels)paint(...args)
   return
  }
  if(key){F.labelKey=key;F.visibleLabels=[]}
  const used=new Set(),bati=masqueBati(this)
  const label=(txt,x,y,size,color,weight=550,angle=0,space=12,style='')=>{
   if(txt==='Place Kennedy'&&used.has('Place du Président Kennedy')||txt==='Place du Président Kennedy'&&used.has('Place Kennedy'))return
   if(used.has(txt)||x<6||y<7||x>w-6||y>h-9)return
   c.font=style+' '+weight+' '+size+'px Atlas, sans-serif'
   const len=c.measureText(txt).width+7,co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle))
   const a=(co*len+si*size)/2,b=(si*len+co*size)/2
   if(x<a||x+a>w||y<b||y+b>h||boxes.some(([l,t,r,d])=>x+a>l&&x-a<r&&y+b>t&&y-b<d))return
   boxes.push([x-a-space,y-b-space,x+a+space,y+b+space]);used.add(txt)
   if(key)F.visibleLabels.push([txt,x,y,size,color,weight,angle,style,a,b])
   paint(txt,x,y,size,color,weight,angle,style,a,b)
  }
  let placeList=(F.place||[]).sort((a,b)=>a.p.k-b.p.k)
  each(placeList,f=>{
   const {k,name}=f.p
   if((k===0&&s>.115)||(k===1&&s>.36)||(k===2&&(s<.022||s>.47))||(k>2&&(s<.06||s>1.2))||(k>=5&&s<.17))return
   const [x,y]=this.screen(f.X,f.Y)
   label(k===0?name:k<3?name:name.toLocaleUpperCase('fr'),x,y,k===0?22:k===1?15:k===2?14:12,k<3?'#3f5657':'#515f63',k<3?720:620,0,20)
  })
  // Un nom de rue placé sur une chaussée inférieure ne doit pas recouvrir
  // le pont. Tester le rectangle du libellé contre les segments projetés.
  const zones=F.marques??protegerMarques(this,F.street)
  const ponts=[]
  if(s>.66&&!this.moving)for(const r of F.highways?.model||[]){
   if(r.kind!=='bridge')continue
   const rayon=Math.max(3,r.w*s*.5)+9
   for(let j=1;j<r.xy.length;j++){
    const [x,y]=this.screen(...r.xy[j-1]),[u,v]=this.screen(...r.xy[j])
    if(Math.max(x,u)<-rayon||Math.max(y,v)<-rayon||Math.min(x,u)>w+rayon||Math.min(y,v)>h+rayon)continue
    ponts.push({x,y,dx:u-x,dy:v-y,rayon,nom:r.name})
   }
  }
  const chevauche=(nom,px,py,a,len)=>{
   const u=Math.cos(a),v=Math.sin(a)
   for(const p of ponts){
    if(nom===p.nom||Math.abs(p.dx*v-p.dy*u)<.25*Math.hypot(p.dx,p.dy))continue
    const l=p.dx*p.dx+p.dy*p.dy||1
    for(let i=-2;i<=2;i++){
     const x=px+u*len*i*.25-p.x,y=py+v*len*i*.25-p.y
     const t=Math.max(0,Math.min(1,(x*p.dx+y*p.dy)/l))
     if((x-t*p.dx)**2+(y-t*p.dy)**2<p.rayon**2)return true
    }
   }
   return false
  }
  const along=(f,water=false)=>{
   const {name,k}=f.p
   if(this.layers.photo&&!water&&k<4&&s<2.1)return
   if(!name||!k||used.has(name)||(!water&&(s<(k>4?.18:k===4?.36:k===3?.67:1.25))))return
   const size=water?s>.4?16:13:k>=4?13.5:12.5
   let text=water?name:name.replace(/^Boulevard /,'Bd ').replace(/^Avenue /,'Av. ').replace(/^Promenade /,'Prom. ')
   let len=text.length*size*.51
   if((zones.length||bati)&&!water){
    c.font='520 '+size+'px Atlas, sans-serif'
    len=c.measureText(text).width+7
   }
   if(bati&&!water){
    if(used.has(text))return
    const libre=(x,y,angle,a,b)=>{
     if(boxes.some(([l,t,r,d])=>x+a>l&&x-a<r&&y+b>t&&y-b<d))return false
     if(zones.length&&couvreMarque(zones,x,y,angle,len,size))return false
     if(!f.p.b&&ponts.length&&chevauche(name,x,y,angle,len))return false
     return !bati(x,y,angle,len,size)
    }
    const p=placeSurAxe(this,f.lines,len,size,libre)
    if(p)label(text,p[0],p[1],size,'#505d5e',520,p[2],14)
    return
   }
   for(const line of f.lines){
    if(line.length<2)continue
    let best=null,score=0,points=[],lengths=[]
    for(let i=0;i<line.length;i++){
     const a=line[i],pt=this.screen(a.x,a.y)
     points.push(pt)
     if(i)lengths.push(Math.hypot(pt[0]-points[i-1][0],pt[1]-points[i-1][1]))
    }
    for(let i=0;i<points.length-1;i++){
     let [x,y]=points[i],dist=0
     for(let j=i+1;j<points.length;j++){
      let [ex,ey]=points[j],px=(x+ex)/2,py=(y+ey)/2
      let long=j===i+1?lengths[i]:Math.hypot(ex-x,ey-y)
      dist+=lengths[j-1]
      if(long<.92*dist||dist>len*4+960)break
      if(long<len||px<30||px>w-30||py<50||py>h-38)continue
      let pointsScore=Math.min(long,len*1.5)/(1+Math.hypot(px-w/2,py-h/2)/w*3)
      if(pointsScore>score){
       let angle=Math.atan2(ey-y,ex-x)
       if(angle>pi/2)angle-=pi
       if(angle< -pi/2)angle+=pi
       const libre=(x,y)=>(!zones.length||water||!couvreMarque(zones,x,y,angle,len,size))
          &&(f.p.b||!ponts.length||!chevauche(name,x,y,angle,len))
       if(!libre(px,py)){
        // Glisser le nom sur la même portion rectiligne, jamais sur une rue voisine.
        const m=(long-len)/2,ux=(ex-x)/long,uy=(ey-y)/long
        let trouve=false
        for(let shift=Math.min(m,18);shift>0&&shift<=m;shift+=18){
         for(const d of [shift,-shift]){
          const tx=px+d*ux,ty=py+d*uy
          if(tx<30||ty<50||tx>w-30||ty>h-38||!libre(tx,ty))continue
          px=tx;py=ty;trouve=true;break
         }
         if(trouve)break
        }
        if(!trouve)continue
        pointsScore*=.91
       }
       if(pointsScore>score){score=pointsScore;best=[px,py,angle]}
      }
      if(long>len*1.1)break
     }
    }
    if(best)label(text,best[0],best[1],size,water?'#185e7b':'#505d5e',water?590:520,best[2],water?18:14,water?'italic':'')
   }
  }
  const rues=()=>{
   if(s<=.15||this.moving)return
   const roads=(F.road||[]).filter(f=>f.p.name).sort((a,b)=>b.p.k-a.p.k)
   each(roads,f=>along(f))
  }
  if(bati)rues()
  each((F.river||[]).sort((a,b)=>Math.hypot(a.X-this.X,a.Y-this.Y)-Math.hypot(b.X-this.X,b.Y-this.Y)),f=>along(f,true))
  each(F.landmark,f=>{
   const {k,name,s:area}=f.p
   if(s<.08||area*s*s<5800||name.length>31)return
   let [x,y]=this.screen(f.X,f.Y)
   if(bati&&k==='square'){
    c.font='610 12.5px Atlas, sans-serif'
    if(bati(x,y,0,c.measureText(name).width+7,12.5))return
   }
   label(name,x,y,12.5,k==='water'?'#20637c':k==='square'?'#505d5e':'#357845',610)
  })
  if(!bati)rues()
  if(s>1.25)each(F.stop,f=>{
   let [x,y]=this.screen(f.X,f.Y)
   label(f.p.name,x,y,12,'#386da3',600)
  })
 }
}


// Rail chairs and tracks share the precise path used for cartographic rails.
const plainTrack=new WeakMap()
export function layTrack(c,f,s,only=false){
 let rails=plainTrack.get(f)
 if(!rails){
  rails=new Path2D()
  for(const line of f.lines)for(const d of [-.754,.754]){
   let first=true
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y
    const l=Math.hypot(dx,dy)
    if(l<.001)continue
    const x=-d*dy/l,y=d*dx/l
    if(first)rails.moveTo(a.x+x,a.y+y);else rails.lineTo(a.x+x,a.y+y)
    rails.lineTo(b.x+x,b.y+y);first=false
   }
  }
  plainTrack.set(f,rails)
 }
 c.save();c.lineJoin='round';c.lineCap='butt'
 if(!only){c.lineWidth=3.12;c.strokeStyle='#9f978c';c.stroke(f.path)
 c.lineWidth=2.93;c.strokeStyle='#b9b2a7';c.stroke(f.path)
 if(s>2.65){
  c.lineWidth=2.47;c.strokeStyle='#857d74';c.setLineDash([.25,.36]);c.stroke(f.path)
  c.lineWidth=2.38;c.strokeStyle='#dbd3c5';c.setLineDash([.172,.438]);c.stroke(f.path)
  c.setLineDash([])
 }
 }
 c.lineWidth=Math.max(.199,.9/s);c.strokeStyle='#474d52';c.stroke(rails)
 if(s>4){c.lineWidth=.081;c.strokeStyle='#d5dad9';c.stroke(rails)}
 c.restore()
}
