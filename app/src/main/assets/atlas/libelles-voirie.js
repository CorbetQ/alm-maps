import {passagesMaine} from './passages-maine.js'
import {traversees} from './carrefours-ponts.js'

// Conserver seulement les rectangles utiles pour la caméra de la tuile en cache.
// Leur projection en pixels est identique à celle du tracé de la rue.
export function protegerMarques(m,f){
 const zones=[]
 if(!f||m.s<2||m.moving)return zones
 function reserve(xy,marge=0){
  if(!xy?.length)return
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const [x,y] of xy){
   const [u,v]=m.screen(x,y)
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)
  }
  const pad=2+m.s*marge
  if(r< -pad||l>m.w+pad||b< -pad||t>m.h+pad)return
  zones.push([(l+r)/2,(t+b)/2,(r-l)/2+pad,(b-t)/2+pad])
 }
 for(const q of f.cross||[])if(q.marked)reserve(q.xy,(q.w||3)/2)
 for(const q of f.stripes||[])reserve(q.xy,1.35)
 for(const q of f.paints||[])if(['arrow','speed','crosswalk','chevron'].includes(q.type))reserve(q.xy,.22)
 for(const q of passagesMaine)reserve(q.xy,1.5)
 for(const [,a,b,w] of traversees)reserve([a,b],w/2)
 return zones
}

// Séparation exacte d'un rectangle de texte orienté et d’une emprise écran.
export function couvreMarque(zones,x,y,angle,len,h){
 const u=Math.cos(angle),v=Math.sin(angle),a=Math.abs(u),b=Math.abs(v)
 const l=len/2+3,t=h/2+3
 for(const [cx,cy,w,r] of zones){
  const dx=x-cx,dy=y-cy
  if(Math.abs(dx)>=w+a*l+b*t||Math.abs(dy)>=r+b*l+a*t)continue
  if(Math.abs(dx*u+dy*v)<l+a*w+b*r&&Math.abs(dy*u-dx*v)<t+b*w+a*r)return true
 }
 return false
}
