import {facadesProjetees,lampesProches,maillageProche} from './perspective.js'
import {roadSkin} from './matieres.js'
import {forceVent} from './saisons.js'
import {crue,attendreLit} from './hydro.js'
import {berges3D} from './berges.js'
import {architecture} from './atelier.js'
import {sports3D} from './sports.js'
import {traverser} from './fer.js'
import {Formes,clamp,color,unit,blank} from './formes.js'
export {clamp,color} from './formes.js'
import {stations} from './stations.js'
import {poles} from './poles.js'
import {jardins} from './jardins.js'
import {edifices} from './edifices.js'
import {gares} from './gares.js'
import {reperes} from './repere.js'
import {rames as dessinerRames} from './rames.js'
import {chargerHerbe} from './verdure.js'
import {layTrack} from './atlas.js'
import earcut from './vendor/earcut.js'
import {Streets} from './sols.js'
import {walls} from './facades.js'
import {streetObjects} from './objets.js'
import {travees,accessories} from './travees.js'
const sleep=t=>new Promise(r=>setTimeout(r,t))
export const canvas=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
export const dist=(x,y)=>Math.hypot(x,y)
export function inside(x,y,ring){
 let yes=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j]
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes
 }
 return yes
}
class Page {
 constructor(limit=1650){
  this.c=canvas(2048).getContext('2d',{willReadFrequently:true})
  this.c.fillStyle='#eddfc0';this.c.fillRect(0,0,2048,2048)
  this.limit=limit;this.free=[[0,0,2048,limit]];this.cache=new Map();this.refused=this.used=0
 }
 reset(){
  this.free=[[0,0,2048,this.limit]];this.cache.clear();this.refused=this.used=0
 }
 piece(key,w,h,fn){
  w=Math.ceil(w);h=Math.ceil(h)
  const id=key+'@'+w+'x'+h
  if(this.cache.has(id))return this.cache.get(id)
  const pad=4,W=w+2*pad,H=h+2*pad
  let best=-1,score=Infinity
  for(let i=0;i<this.free.length;i++){
   const [,,a,b]=this.free[i]
   if(W>a||H>b)continue
   const gap=Math.min(a-W,b-H)*4096+Math.max(a-W,b-H)
   if(gap<score){score=gap;best=i}
  }
  if(best<0){this.refused++;return}
  const [u,v,width,height]=this.free.splice(best,1)[0],wide=width-W>height-H
  if(width-W>8)this.free.push([u+W,v,width-W,wide?height:H])
  if(height-H>8)this.free.push([u,v+H,wide?W:width,height-H])
  const x=u+pad,y=v+pad,c=this.c
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(c,w,h);c.restore()
  // Extrude all four edge pixels and their corners before filtering.
  const a=c.getImageData(x,y,w,h),src=new Uint32Array(a.data.buffer)
  const b=c.createImageData(W,H),dst=new Uint32Array(b.data.buffer)
  for(let i=0;i<H;i++){
   const r=clamp(i-pad,0,h-1)*w,j=i*W
   dst.fill(src[r],j,j+pad);dst.set(src.subarray(r,r+w),j+pad);dst.fill(src[r+w-1],j+pad+w,j+W)
  }
  c.putImageData(b,u,v)
  const t=[(x+.5)/2048,(y+.5)/2048,(x+w-.5)/2048,(y+h-.5)/2048]
  this.used+=W*H;this.cache.set(id,t);return t
 }
}
// Wall UVs are the only mutable part of the static mesh. The camera, including
// pitch, determines the on-screen footprint. Keep the last complete page while
// moving. Re-evaluate only on a settled frame, using the same quantised levels.
function focus(z,eye,W,H,F,moving){
 const old=z.lastEye
 if(old&&moving)return
 if(old&&old.x===eye.x&&old.y===eye.y&&old.a===eye.a&&old.pitch===eye.pitch&&old.z===eye.z&&old.W===W&&old.H===H)return
 z.fineAt(eye)
 z.lastEye={...eye,W,H}
 const list=facadesProjetees(z.skins,eye,W,H,F)??facadesClassiques(z.skins,eye,W,H,F)
 list.sort((a,b)=>a.distance-b.distance||a.wall.key.localeCompare(b.wall.key))
 const signature=list.map(r=>r.wall.i+':'+r.w+'x'+r.h).join(',')
 if(signature===z.signature)return
 z.signature=signature
 const stats=z.detailStats={baseRejected:z.page.refused,basePixels:z.page.used,shared:z.skins.filter(r=>r.shared).length,requests:[],fallbacks:0,nearFallbacks:0}
 const dirty=new Set()
 for(const s of z.previous||[]){z.data.set(s.orig,s.i);dirty.add(s.i)}
 z.previous=[]
 const page=z.extra??(list.length?z.extra=new Page(2048):null)
 if(page){page.reset();z.maps[3]=page.c.canvas}
 for(const {wall,distance,pw,ph,w,h} of list){
  let t,r=w,s=h
  for(const ratio of [1,.75,.5,.333,.25,.16]){
   r=Math.max(40,Math.round(w*ratio));s=Math.max(40,Math.round(h*ratio))
   if(wall.base&&r*s<=wall.base[0]*wall.base[1])break
   t=page.piece(wall.key,r,s,wall.draw)
   if(t)break
  }
  const actual=t?[r,s]:wall.base
  stats.requests.push({id:wall.key,distance:+distance.toFixed(2),projected:[Math.round(pw),Math.round(ph)],wanted:[w,h],actual,n:wall.n,levels:wall.levels})
  if(!t){
   if(!actual){stats.fallbacks++;if(distance<18)stats.nearFallbacks++}
   continue
  }
  const [u,v,U,V]=t,data=z.data
  wall.orig??=data.slice(wall.i,wall.i+54)
  z.previous.push(wall);dirty.add(wall.i)
  let i=wall.i
  for(const [x,y]of [[U,V],[u,V],[u,v],[u,v],[U,v],[U,V]]){
   data[i+3]=data[i+4]=data[i+5]=wall.L
   data[i+6]=x;data[i+7]=y;data[i+8]=4;i+=9
  }
 }
 if(stats.nearFallbacks)console.warn('Façades proches sans détail',stats.nearFallbacks)
 stats.used=page?.used||0;stats.refused=page?.refused||0
 z.dirtyUV=[...dirty].sort((a,b)=>a-b);z.wallVersion++;z.revision++
}
export class Scene extends Formes {
 constructor(m,F,R){
  super()
  this.x=m.X;this.y=m.Y;this.F=F;this.m=m;this.R=R;this.va=new Float32Array(810000);this.n=0;this.page=new Page();this.skins=[];this.revision=0;this.wallVersion=0;this.pavingVersion=0
  if(m.model.theatre&&Math.hypot(m.X-211,m.Y+109)<190)this.portrait=new Page(2048)
  this.origin=m.model.get(m.X,m.Y);this.walls=[];this.items=[];this.obstacles=[]
 }
 // Les maquettes dédiées remplacent les prismes BD TOPO, aussi dans le mini-plan.
 footprint(...rings){
  const path=new Path2D(),b=[Infinity,Infinity,-Infinity,-Infinity]
  const lines=rings.map(ring=>{
   path.moveTo(ring[0][0],ring[0][1])
   const points=ring.map(([x,y])=>{
    path.lineTo(x,y)
    b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y)
    b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)
    return {x,y}
   })
   path.closePath()
   return points
  })
  ;(this.socles??=[]).push({path,b,lines})
 }
 forceVent(){return this.anime?forceVent(this.m):0}
 close(x,y,r){return Math.hypot(x-this.x,y-this.y)<r}
 point(p,c,t,uv){
  if(this.n+9>this.va.length){const a=new Float32Array(this.va.length*2);a.set(this.va);this.va=a}
  const a=this.va,i=this.n
  a[i]=p[0]-this.x;a[i+1]=p[1]-this.y;a[i+2]=p[2]
  a[i+3]=c[0];a[i+4]=c[1];a[i+5]=c[2]
  const v=this.vent
  if(v&&t===0){
   // Le pied et le bord au mât restent fixes. Un sommet partagé a
   // exactement le même déplacement, même entre deux bandes du drapeau.
   const f=v.drapeau?Math.hypot(p[0]-v.x,p[1]-v.y)/v.h:clamp((p[2]-v.b)/v.h,0,1)
   a[i+6]=-(v.drapeau?.33*f:Math.min(.48,.046*v.h)*f*f)
   a[i+7]=v.phase+(v.drapeau?f*5.7:0)
  }else{a[i+6]=uv[0];a[i+7]=uv[1]}
  a[i+8]=t;this.n+=9
 }
 tri(a,b,c,k=unit,t=0,A=blank,B=blank,C=blank){
  if(typeof k==='number')k=color(k)
  this.point(a,k,t,A);this.point(b,k,t,B);this.point(c,k,t,C)
 }
 base(){
  const m=this.m,R=this.R,X=m.X-R,Y=m.Y-R,W=m.w,c=m.c,sc=m.s
  const H=R*32/104
  this.solProche={radius:H,fade:6,step:R/208}
  const paint=(c,rad)=>{
  const W=c.canvas.width,X=m.X-rad,Y=m.Y-rad,sc=W/(2*rad)
  m.c=c;m.s=sc
  c.save();c.fillStyle='#eadfc7';c.fillRect(0,0,W,W)
  c.setTransform(sc,0,0,sc,-X*sc,-Y*sc);c.lineJoin=c.lineCap='round'
  m.ground(this.F,true)
  if(!this.F.street)roadSkin(c,this.F,m,m.model.materials,false)
  m.roads.draw(c,this.F,true);crue(m,c)
  if(!m.temps)traverser(c,m,this.F,layTrack)
  m.tramGround?.(m,true)
  // Contact shadows connect walls, curbs and tree trunks to the surface.
  for(const f of this.F.bati||[]){
   const h=Math.min(8,f.p.h*.52)
   c.save();c.translate(.52*h,.69*h);c.fillStyle='rgba(53,53,86,.148)';c.fill(f.path,'evenodd');c.restore()
   c.lineWidth=.42;c.strokeStyle='rgba(74,54,38,.22)';c.stroke(f.path)
  }
  }
  this.nearby=canvas(W).getContext('2d',{willReadFrequently:true})
  paint(this.nearby,H);paint(c,R)
  // Inner 16 m on the same geographic datum. Keep the 70.77 m intermediate
  // image at oblique angles. Do not refresh streets or launch tile requests.
  this.fineAt=cam=>{
   const x=Math.round(cam.x/5)*5,y=Math.round(cam.y/5)*5
   if(x===this.fx&&y===this.fy)return
   const keep={X:m.X,Y:m.Y,w:m.w,h:m.h,c:m.c,s:m.s}
   const inner=this.inner??=canvas(1024).getContext('2d',{willReadFrequently:true})
   Object.assign(m,{X:x,Y:y,w:1024,h:1024})
   try{paint(inner,8);inner.restore()}finally{Object.assign(m,keep)}
   while(this.maps.length<5)this.maps.push(canvas(1))
   this.maps[5]=inner.canvas;this.fx=x;this.fy=y
   this.innerUV=[.5+(x-this.x)/230,.5+(y-this.y)/230]
   this.pavingVersion++;this.revision++
  }
  this.ctx=c
  this.zmap=this.F.street?m.streets.heights(this.F.street,W,W,sc,0,-X*sc,-Y*sc):null
  const ground=(x,y)=>{const a=m.model.get(x,y);return !a||!this.origin?0:clamp(a-this.origin,-25,25)}
  // Sample the local elevation model once. Smooth isolated outliers from
  // roof edges. Every object rests on the same interpolated height field.
  const n=104,step=2*R/n,arr=new Float32Array((n+1)*(n+1))
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const x=X+i*step,y=Y+j*step,z=ground(x,y)
   arr[j*(n+1)+i]=.44*z+.14*(ground(x-1.6,y)+ground(x+1.6,y)+ground(x,y-1.6)+ground(x,y+1.6))
  }
  this.level=(x,y)=>{
   const q=clamp((x-X)/step,0,n-.001),l=clamp((y-Y)/step,0,n-.001)
   const i=Math.floor(q),j=Math.floor(l),u=q-i,v=l-j,k=j*(n+1)+i
   const h=arr[k]*(1-u)*(1-v)+arr[k+1]*u*(1-v)+arr[k+n+1]*v*(1-u)+arr[k+n+2]*u*v
   // The terrain grid blends railway cut and bridge at Létanduère.
   // Preserve the measured centreline and feather only the road deck.
   if(x< -47||x> -16||Math.abs(y-610)>=25.8)return h
   const off=(x+31.25)*.99195-(y-609.18)*.1264
   const weight=clamp((11.3-Math.abs(off))/2.6,0,1)*clamp((25.8-Math.abs(y-610))/5.8,0,1)
   return weight?h+weight*(ground(-31.25+(y-609.18)*.1274,y)-h):h
  }
  this.grade=(x,y)=>{
   const u=Math.floor((x-X)*sc),v=Math.floor((y-Y)*sc)
   return u>=0&&v>=0&&v<W&&u<W&&this.zmap?this.zmap[v*W+u]*.01:0
  }
  this.z=(x,y)=>this.level(x,y)+this.grade(x,y)
  travees(this)
  const N=n*2,D=step/2,terrain=this.terrain||this.z
  if(!maillageProche(this,terrain,X,Y,D,R))maillageClassique(this,terrain,X,Y,D,R,N)
  if(this.deck)this.level=this.deck
 }
 pane(a,b,c,d,k,alpha){
  // Separate glass from opaque surfaces, then draw it over moving trams.
  const data=this.glassData??=[]
  const C=color(k)
  for(const p of [a,b,c,c,d,a])data.push(p[0]-this.x,p[1]-this.y,p[2],C[0],C[1],C[2],0,0,-alpha)
 }
 finish(){
  if(this.glassData){this.glass=new Float32Array(this.glassData);this.glassData=null}
  this.ctx.restore()
  this.data=this.va.subarray(0,this.n);this.va=null
  this.maps=[this.ctx.canvas,this.page.c.canvas,this.nearby.canvas]
  if(this.portrait?.used){this.maps[3]=canvas(1);this.maps[4]=this.portrait.c.canvas}
  this.focus=(...args)=>focus(this,...args)
  this.lampesProches=(cam,out)=>lampesProches(this,cam,out)
  this.zmap=null
  return this
 }
 contains(x,y){
  for(const f of this.walls){
   if(x<f.b[0]||y<f.b[1]||x>f.b[2]||y>f.b[3])continue
   let hit=false;for(const ring of f.lines)if(inside(x,y,ring))hit=!hit
   if(hit)return true
  }
  return false
 }
}
export async function buildScene(atlas,x,y,keep=()=>true){
 const R=115,W=2048,s=W/(2*R),m=Object.create(atlas)
 m.collecteRue=true
 Object.assign(m,{failedView:new Set(),X:x,Y:y,s,w:W,h:W,cp:1,sp:0,ca:1,sa:0,pitch:.1,angle:0,d:1,moving:false,transit:null,tramGround:atlas.transit?.sim?.rails?.length?atlas.transit.ground:null,eye:true,redraw(){},layers:{...atlas.layers,streets:true,furniture:true,contact:true,recorded:false,cutaway:false,groundPhoto:false,light:false,photo:false,bikes:false,textures:true,buildings:true,relief:true,roofs:true}})
 if(m.temps){m.layers.contact=false;m.layers.recorded=m.temps.an<1980}
 atlas.detail()
 await Promise.all([atlas.roads.ready,atlas.model.illustrate()])
 if(!keep())return
 m.roads=Object.create(atlas.roads);m.roads.m=m
 const model=Object.create(atlas.model)
 Object.assign(model,{map:m,failedTiles:new Set(),loading:0,timer:null,requested:new Set([...atlas.model.heightCache.keys(),...atlas.model.recent.keys()]),recent:new Map(atlas.model.recent),mesh:new Map(atlas.model.mesh),heightCache:new Map(atlas.model.heightCache),heights:[...atlas.model.heights],update(){}})
 m.model=model;m.streets=new Streets(m);m.streets.cells=atlas.streets.cells
 const b=R+44,rect=[x-b,y-b,x+b,y+b],pad=R+125
 model.terrain(rect);model.detail(rect);await Promise.all([chargerHerbe(m),m.temps?.terres?.preparer(m)])
 let F,complete=false
 for(let j=0;j<320;j++){
  if(!keep())return
  F={highways:m.roads.select(rect)}
  const pending=m.gather(14,false,rect,F)+m.gather(14,true,rect,F)
  F.street=m.streets.select([x-pad,y-pad,x+pad,y+pad],F.highways)
  if(!pending&&!model.loading&&!m.streets.pending){complete=true;break}
  await sleep(55)
 }
 if(!keep())return
 const gaps=[...[...model.failedTiles].filter(k=>k!=='theatre'),...m.streets.absent,...m.failedView]
 if(!complete||!m.roads.loaded||!F.highways||gaps.length){
  throw Error('SCENE_INCOMPLETE '+(gaps.join(', ')||(!complete?'délai de chargement':'ouvrages')))
 }
 if(m.temps){
  m.temps.filtrer(F,false);m.temps.filtrer(F,true)
  m.tramGround=m.temps.sol
 }
 await attendreLit(m,F)
 if(!keep())return
 const z=new Scene(m,F,R)
 m.c=canvas(W).getContext('2d',{willReadFrequently:true})
 z.base()
 if(m.temps){edifices(z);m.temps.construire(z)}
 else {stations(z);gares(z);poles(z);edifices(z);jardins(z);sports3D(z);berges3D(z);architecture(z);reperes(z)}
 accessories(z,streetObjects);walls(z,earcut)
 if(z.socles)z.walls.push(...z.socles)
 if(!m.temps&&typeof dessinerRames==='function'){
  const cars=Object.create(z);if(z.trackLevel)cars.level=z.trackLevel;cars.va=new Float32Array(81000)
  let prev
  z.rames=trains=>{
   if(prev===trains||!trains)return
   cars.beam=null;cars.n=0;cars.sample=atlas.transit?.sim?.sample
   dessinerRames(cars,trains)
   z.beam=cars.beam;prev=trains;z.dynamic=cars.va.subarray(0,cars.n)
  }
  z.rames(atlas.transit?.trains)
 }
 return z.finish()
}

export function facadesClassiques(rows,eye,W,H,F){
 const co=Math.cos(eye.a),si=Math.sin(eye.a),cp=Math.cos(eye.pitch),sp=Math.sin(eye.pitch)
 function view([x,y,h]){
  x-=eye.x;y-=eye.y;h-=eye.z
  const d=si*x-co*y
  return [(co*x+si*y)*F,(cp*h-sp*d)*F,d*cp+h*sp]
 }
 const list=[]
 for(const wall of rows){
  const {a,b,A,B,len}=wall
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const at=clamp(((eye.x-a[0])*dx+(eye.y-a[1])*dy)/(len*len),0,1)
  const distance=dist(a[0]+at*dx-eye.x,a[1]+at*dy-eye.y)
  if(distance>82)continue
  const q=[view(a),view(b),view(B),view(A)]
  if(q.every(p=>p[2]<.09)||[1,-1].some(k=>q.every(p=>k*p[0]>p[2]*W*.55)||q.every(p=>k*p[1]>p[2]*H*.55)))continue
  const pix=q.map(([x,y,d])=>[x/Math.max(.09,d),y/Math.max(.09,d)])
  const side=(i,j)=>dist(pix[i][0]-pix[j][0],pix[i][1]-pix[j][1])
  const pw=Math.max(side(0,1),side(2,3)),ph=Math.max(side(0,3),side(1,2))
  const height=Math.max(B[2]-b[2],A[2]-a[2])
  const quant=(a,l,cap)=>clamp(Math.ceil(Math.min(1.45*a,l*112)/32)*32,64,cap)
  const w=quant(pw,len,1024),h=quant(ph,height,896)
  if(wall.base&&w<=wall.base[0]&&h<=wall.base[1])continue
  list.push({wall,distance,pw,ph,w,h})
 }
 return list
}

export function maillageClassique(scene,terrain,X,Y,D,R,N=208){
  const m=scene.m
  // Common lines at every cell edge. No T junctions along the dense patch.
  const cuts=[]
  for(let i=0;i<=N;i++){cuts.push(i);if(i>=72&&i<136)cuts.push(i+.5)}
  for(let v=1;v<cuts.length;v++)for(let u=1;u<cuts.length;u++){
   const i=cuts[u-1],j=cuts[v-1],x=X+i*D,y=Y+j*D,L=X+cuts[u]*D,T=Y+cuts[v]*D
   if(Math.hypot(x-m.X,y-m.Y)>R*1.14)continue
   const A=[x,y,terrain(x,y)],B=[L,y,terrain(L,y)],C=[L,T,terrain(L,T)],E=[x,T,terrain(x,T)]
   const near=i>=72&&i<136&&j>=72&&j<136
   scene.quad(A,B,C,E,unit,[i/N,cuts[v]/N,cuts[u]/N,j/N],near?3:1)
  }
}
