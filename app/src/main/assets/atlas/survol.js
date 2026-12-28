import {nef} from './nefs.js'
import {versants,faitages} from './versants.js'
import {berges3D} from './berges.js'
import {estDeduit} from './volumes.js'
import {architecture} from './atelier.js'
import {sports3D} from './sports.js'
import {reliefs,nbEtages,mitoyen} from './architecture.js'
// The same physical objects as the walk, projected into the orthographic
// camera. Positions are local screen coordinates before conversion to float32.
import {Formes,unit,clamp} from './formes.js'
import {stations} from './stations.js'
import {gares} from './gares.js'
import {edifices,lieuModele} from './edifices.js'
import {poles,toitPole} from './poles.js'
import {jardins} from './jardins.js'
import {reperes} from './repere.js'
import {streetObjects} from './objets.js'
import {profilLocal,localDetail} from './quartiers.js'
import {walls} from './facades.js'
import earcut from './vendor/earcut.js'

import {stride} from './survol-raster.js'
const octet=n=>Math.min(255,Math.max(0,Math.round(n*255)))
const isFort=f=>[44273380,44273379,44273385,44273381,44278306,44273378,44273359].includes(f.id)
const custom=f=>lieuModele(f.id)||toitPole(f.id)!=null||isFort(f)||f.id===44275655

// Decals only occupy memory when in use. The integral part of U identifies
// the image, so local sub-rectangles, including reversed façades, still work.
class Decals {
 constructor(m){
  this.list=[];this.memo=new Map();this.pixels=0
  this.ratio=Math.min(1,Math.max(.26,m.s*.17))
  this.enabled=m.layers.textures&&m.s>=.66
 }
 piece(key,w,h,draw){
  if(!this.enabled)return
  key=key+'@'+w+'x'+h
  if(this.memo.has(key))return this.memo.get(key)
  const W=Math.max(2,Math.round(w*this.ratio)),H=Math.max(2,Math.round(h*this.ratio))
  if(this.pixels+W*H>3200000){this.refused=(this.refused||0)+1;return}
  const c=this.c??=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const e=c.canvas
  if(e.width<W||e.height<H){e.width=Math.max(e.width,W);e.height=Math.max(e.height,H)}
  c.clearRect(0,0,W,H);c.save();c.scale(W/w,H/h);draw(c,w,h);c.restore()
  const pixels=c.getImageData(0,0,W,H).data
  const data=new Uint8Array(typeof window==='undefined'?pixels:pixels.buffer)
  const i=this.list.push({W,H,data})
  const uv=[i+.5/W,.5/H,i+1-.5/W,1-.5/H]
  this.memo.set(key,uv);this.pixels+=W*H
  return uv
 }
}
class Survol extends Formes{
 constructor(m,F,features,ctx,W,H,T,s,sx,sy,grade){
  super()
  this.aerial=true;this.x=m.X;this.y=m.Y;this.m=m;this.ctx=ctx
  this.page=new Decals(m);this.crowns=[]
  this.F={...F,bati:features,street:F.street&&{...F.street}}
  this.codes=new Map(features.map((f,i)=>[f.id,i+1]))
  this.selection=this.codes.get(m.selected)
  this.code=0;this.replace=[];this.v=new Float32Array(stride*4096);this.n=0
  this.W=W;this.H=H;this.T=T;this.s=s
  this.ca=m.ca*s;this.sa=m.sa*s;this.cp=m.cp;this.proj=m.sp*s
  this.sx=sx;this.sy=sy;this.baseY=H*.5-T*.5*m.cp
  this.grade=grade;this.origin=m.model.get(m.X,m.Y)
  this.range=Math.hypot(m.w,m.h/m.cp)*.5/m.s+105
 }
 level(x,y){
  return this.m.layers.relief?(this.m.model.get(x,y)-this.origin)*this.m.exaggeration:0
 }
 z(x,y){
  if(!this.grade)return this.level(x,y)
  const u=Math.floor(x*this.ca-y*this.sa+this.sx),v=Math.floor(x*this.sa+y*this.ca+this.sy)
  return this.level(x,y)+(u>=0&&u<this.W&&v>=0&&v<this.T?this.grade[v*this.W+u]*.01:0)
 }
 inView(x,y,r=0,h=46){
  const u=x*this.ca-y*this.sa+this.sx,v=(x*this.sa+y*this.ca+this.sy)*this.cp+this.baseY
  const d=r*this.s+3
  return u>=-d&&u<=this.W+d&&v>=-d-20*this.proj&&v<=this.H+d+h*this.proj
 }
 close(x,y,r){
  const s=this.m.s
  if((r<60&&s<2.45)||(r<35&&s<3.6)||(r<90&&s<1.12))return false
  return this.inView(x,y,r>=300?r:r>180?126:r>=100?64:r<50?4:15,r>85?78:35)
 }
 pane(a,b,c,d,k,alpha){
  (this.glass??=[]).push([a,b,c,d,k,alpha,this.protege])
 }
 tri(A,B,C,k=unit,t=0,a,b,c){
  const ca=this.ca,sa=this.sa,ox=this.sx,oy=this.sy,base=this.baseY,cp=this.cp,S=this.proj
  const x=A[0]*ca-A[1]*sa+ox,u=B[0]*ca-B[1]*sa+ox,p=C[0]*ca-C[1]*sa+ox
  if(Math.max(x,u,p)<0||Math.min(x,u,p)>=this.W)return
  const l=A[0]*sa+A[1]*ca+oy,m=B[0]*sa+B[1]*ca+oy,n=C[0]*sa+C[1]*ca+oy
  const y=base+l*cp-A[2]*S,v=base+m*cp-B[2]*S,q=base+n*cp-C[2]*S
  if(Math.max(y,v,q)<0||Math.min(y,v,q)>=this.H)return
  const area=(u-x)*(q-y)-(v-y)*(p-x)
  if(!(Math.abs(area)>.016))return
  const j=this.n
  if(j+stride>this.v.length){const a=new Float32Array(this.v.length*2);a.set(this.v);this.v=a}
  const out=this.v
  out[j]=x;out[j+1]=y;out[j+2]=l
  out[j+3]=u;out[j+4]=v;out[j+5]=m
  out[j+6]=p;out[j+7]=q;out[j+8]=n
  out[j+9]=typeof k==='number'?k:(octet(k[0])<<16|octet(k[1])<<8|octet(k[2]))
  if(this.selection&&this.code===this.selection){
   // La sélection garde les reliefs et les percements du modèle.
   const c=out[j+9]
   out[j+9]=((c&0xfefefe)>>>1)+0x136e5a
  }
  // Un volume architectural sans identifiant de sélection protège aussi
  // sa silhouette. Le raster sépare ce marqueur des identifiants cliquables.
  out[j+10]=this.code||(this.protege?-1:0)
  if(t<0)out[j+11]=t
  if(t===2&&a){
   const ref=Math.floor(a[0])
   out[j+11]=ref;out[j+12]=a[0]-ref;out[j+13]=a[1]
   out[j+14]=b[0]-ref;out[j+15]=b[1];out[j+16]=c[0]-ref;out[j+17]=c[1]
  }
  this.n=j+stride
 }
 // Boundary clipping uses the full viewport instead of a pedestrian radius.
 intersects(f){
  const b=f.b,w=b[2]-b[0],h=b[3]-b[1]
  return this.inView((b[0]+b[2])/2,(b[1]+b[3])/2,Math.hypot(w,h)*.5+4,Math.max(56,f.p.h+15))
 }
 // Preserve the measured roof of ordinary buildings. Append the actual
 // cornices, timber, shutters and balconies only to outward visible edges.
 neighbourhood(f){
  const style=profilLocal(f,false,this.m.temps?.an),m=this.m,ground=this.level(f.X,f.Y),h=f.p.h
  if(!h||h<3||f.p.n==='Eglise'||f.p.n==='Château')return
  this.code=this.codes.get(f.id)
  const floors=clamp(f.p.e||Math.round(h/3.15),1,16),z=ground+h
  const modele=style.g?.kit&&m.layers.smooth&&m.layers.roofs&&!m.model.materials?.data?.sites?.[f.id]&&versants(f,m.model.mesh.get(f.id))
  const offset=modele?m.model.get(f.X,f.Y)-ground:0
  if(modele&&m.s>=3.5)faitages(this,modele,offset,style.roof)
  let k=-1
  for(const ring of f.lines)for(let i=1;i<ring.length;i++){
   k++
   const a=ring[i-1],b=ring[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
   if(len<3.6||len>76||!this.inView((a.x+b.x)*.5,(a.y+b.y)*.5,len*.5+1,h+6))continue
   const u=dx/len,v=dy/len
   if(m.sa*v-m.ca*u<-.15)continue
   const g=style.g||style.complement
   if(g){
    const top=modele?modele.fit.eave-offset:ground+g.h
    reliefs(this,f,g,k,[a.x,a.y,top],[b.x,b.y,top],u,v,len,ground,top,nbEtages(f.p,top-ground),false,null,modele)
    continue
   }
   if(style.second&&mitoyen(style.second,k))continue
   localDetail(this,style,f,[a.x,a.y,z],[b.x,b.y,z],u,v,len,ground,floors,false)
  }
 }
}
export function construireSurvol(m,F,features,ctx,W,H,T,s,sx,sy,grade){
 const L=m.layers
 if(m.s<.48||m.sp<.005||L.heights||L.photo||L.light||L.cutaway||L.groundPhoto||(L.recorded&&!m.temps)||m.wall)return null
 const z=new Survol(m,F,features,ctx,W,H,T,s,sx,sy,grade)
 ctx.save()
 try{
  if(!m.temps&&L.trams&&m.s>=.69)stations(z)
  z.protege=L.buildings&&L.labels
  if(L.buildings){
   if(!m.temps&&m.s>=.69)gares(z)
   if(!m.temps&&m.s>=.82)poles(z)
   edifices(z)
  }
  z.code=0;z.protege=false
  if(m.temps){
   z.protege=L.buildings&&L.labels
   m.temps.construire(z)
  }else{
   if(m.s>=.72)jardins(z)
   z.protege=L.buildings&&L.labels
   if(m.s>=.88)sports3D(z)
   z.protege=false;berges3D(z)
   z.protege=L.buildings&&L.labels;architecture(z)
  }
  const keep=new Set(z.F.bati)
  const nearby=[]
  for(const f of features){
   const id=z.codes.get(f.id)
   if(!keep.has(f)){z.replace.push(id);continue}
   if(f.id===m.selected)continue
   if(!L.buildings||!z.intersects(f))continue
   if(custom(f)||L.roofs&&m.s>=1.2&&(f.p.m2>=100&&estDeduit(f.id)||f.p.u==='Religieux'&&!m.model.materials?.data?.sites?.[f.id]&&nef(f,m.model.mesh.get(f.id)))){
    nearby.push(f);z.replace.push(id)
   }else if(m.s>=3&&L.textures&&f.p.m2>16)z.neighbourhood(f)
  }
  const equipment=z.F.street?.equipment
  if(z.F.street&&m.s>=3&&L.furniture){
   // The existing aerial renderer continues to handle signs, overhead
   // lines, traffic lights, deck elevations and other shared equipment.
   z.F.street={...z.F.street,equipment:[],extra:z.F.street.extra.filter(t=>t.type!=='tree'&&t.type!=='wire'&&(L.trees||!['hedge','tree_row'].includes(t.type)))}
   z.code=0;z.protege=false;if(!m.temps)reperes(z);streetObjects(z)
  }
  if(nearby.length){
   z.protege=L.buildings&&L.labels;z.F.bati=nearby
   walls(z,earcut)
  }
  z.code=0
  for(const [a,b,c,d,k,alpha,protege] of z.glass||[]){
   z.protege=protege
   z.tri(a,b,c,k,-alpha);z.tri(c,d,a,k,-alpha)
  }
  return {v:z.v.subarray(0,z.n),list:z.page.list,replace:z.replace,crowns:z.crowns,equipment}
 }finally{ctx.restore()}
}

export {projeterSurvol,ombresSurvol} from './survol-raster.js'
