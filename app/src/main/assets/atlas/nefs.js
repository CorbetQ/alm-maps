// Les retours au sol du modèle de surface peuvent abaisser un coin d'église
// sous les baies. Lire les rives du toit, y compris celles d'une cour, sans
// étirer le vitrail jusqu'au faîte. Les altitudes d'origine restent intactes.
import {color} from './formes.js'
const cache=new WeakMap()
export function nef(f,mesh){
 if(!mesh||mesh.estime||mesh.terrasse||!['Eglise','Chapelle'].includes(f.p.n))return
 if(cache.has(mesh))return cache.get(mesh)
 const {v,q,floor}=mesh,N=v.length/3,h=f.p.h
 const edges=new Map()
 for(let i=0;i<q.length;i+=3)for(let k=0;k<3;k++){
  const a=q[i+k],b=q[i+(k+1)%3]
  const key=Math.min(a,b)*N+Math.max(a,b)
  if(!edges.delete(key))edges.set(key,[a,b])
 }
 const rim=[...edges.values()]
 const heights=rim.map(([a])=>v[a*3+2]/10-floor).sort((a,b)=>a-b)
 const haut=heights[Math.floor(heights.length*.7)]
 // Seulement si les rives montrent à la fois un retour très bas et une
 // corniche haute. Le soubassement ne dépasse pas les deux tiers du mur.
 const changed=h>3&&heights[0]<h*.45&&haut>h*.55
 const val=changed?{rim,min:Math.min(.66*h,.70*haut)}:null
 cache.set(mesh,val)
 return val
}
export function pignons(z,profil,tops,base,body){
 for(const [a,b] of profil.rim){
  const A=tops[a],B=tops[b],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)
  if(!l)continue
  const tone=color(body,.895+(.09*dx-.115*dy)/l)
  const lowA=[A[0],A[1],base],lowB=[B[0],B[1],base]
  if(B[2]>base)z.tri(lowA,lowB,B,tone)
  if(A[2]>base)z.tri(B,A,lowA,tone)
 }
}
