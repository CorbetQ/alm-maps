import {sections,aps,limites} from './tram-sections.js'
import {lacPas} from './tram-profil.js'
// Jointure spatiale par grille. Le plan de l'archet est normal à la caisse.
// La cote est interpolée sur les deux sommets réellement dessinés du fil.
const keys=(x,y)=>Math.floor(x/32)*1024+Math.floor(y/32)
function add(grid,A,B,id,r,i){
 const [x,y]=A,u=B[0]-x,v=B[1]-y,L=Math.hypot(u,v)
 if(L<.001)return
 const item={x,y,u,v,L,id,r,i}
 for(let a=Math.floor((Math.min(x,B[0])-2)/32);a<=Math.floor((Math.max(x,B[0])+2)/32);a++){
  for(let b=Math.floor((Math.min(y,B[1])-2)/32);b<=Math.floor((Math.max(y,B[1])+2)/32);b++){
   const k=a*1024+b
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(item)
  }
 }
}
const zones=new Map(),index=new WeakMap()
for(const [id,p] of Object.entries(aps))for(let i=1;i<p.length;i++)add(zones,p[i-1],p[i],id)
function wires(list){
 if(!list)return
 if(index.has(list))return index.get(list)
 const grid=new Map()
 for(const r of list)if(r.kind==='wire'&&r.rail==='tram')
  for(let i=1;i<r.xy.length;i++)add(grid,r.xy[i-1],r.xy[i],r.id,r,i)
 index.set(list,grid)
 return grid
}
function match(grid,x,y,dx,dy,isWire,level,base){
 let best=Infinity,chosen
 for(const seg of grid?.get(keys(x,y))||[]){
  const {x:a,y:b,u,v,L,id,r,i}=seg
  const proj=dx*u+dy*v
  if(Math.abs(proj)<.75*L)continue
  const f=((x-a)*dx+(y-b)*dy)/proj
  if(f<-.02/L||f>1+.02/L)continue
  const lateral=(b+f*v-y)*dx-(a+f*u-x)*dy
  if(Math.abs(lateral)>(isWire?.84:1.62))continue
  const cost=Math.abs(lateral)+2*(1-Math.abs(proj)/L)
  if(cost>=best)continue
  const sens=proj>=0?1:-1
  let z
  if(isWire){
   const n=Math.ceil(L/lacPas),k=Math.max(0,Math.min(n-1,Math.floor(f*n)))
   const point=t=>level(a+t*u,b+t*v,r,i,t)+(r.h??5.8)
   const z0=point(k/n),z1=point((k+1)/n)
   z=z0+(z1-z0)*(n*f-k)
   if(!Number.isFinite(z)||z-base<4.4||z-base>6.55)continue
  }
  chosen={id,sens,z,lateral,cost};best=cost
 }
 return chosen
}
export function archet(x,y,dx,dy,base,level,list){
 const a=match(zones,x,y,dx,dy,false)
 const w=match(wires(list),x,y,dx,dy,true,level,base)
 const sol=a&&(!w||a.cost<w.cost),d=sol?a:w
 const state=sol?sections[a.id][a.sens===1?1:2]:w?'LAC':'?'
 // Transition spatiale réversible, sans état dépendant de la cadence d'images.
 // Les 12 m d'animation et les butées sont des choix de rendu, pas des mesures.
 let factor=sol?0:1
 if(!sol)for(const [u,v] of limites){
  const t=Math.min(1,Math.hypot(x-u,y-v)/12)
  factor=Math.min(factor,t*t*(3-2*t))
 }
 const lateral=(w?.lateral||0)*factor
 const h=base+3.65+((w?.z??base+5.8)-base-3.65)*factor
 return {x:x-dy*lateral,y:y+dx*lateral,z:h,lateral,factor,state,id:sol?sections[a.id][0]:w?.id,sens:d?.sens}
}
export function captageAerien(m,x,y,dx,dy){
 const ground=(x,y)=>m.layers.relief?m.model.get(x,y)*m.exaggeration:0
 const base=ground(x,y)+(m.rendered3D?m.roads.track(x,y)||0:0)
 const level=(x,y,r,i,t)=>ground(x,y)+(r.levels?r.levels[i-1]*(1-t)+r.levels[i]*t:0)
 const q=archet(x,y,dx,dy,base,level,m.tramWires)
 return {...q,h:q.z-base}
}
