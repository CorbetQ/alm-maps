// Night pass in the same buffer as the buildings. IDs protect roofs from
// light pools and the front depth hides luminaires behind other geometry.
export function illuminate({pix,pick,front,W,H,lights,s,night}){
 if(!night)return
 const l=new Uint8Array(256),g=new Uint8Array(256),b=new Uint8Array(256)
 for(let i=0;i<256;i++){
  // Rattraper les tons clairs du marquage sans ajouter une passe par pixel.
  // La partie linéaire de la courbe conserve les bords sombres des trottoirs.
  const reflets=Math.max(0,i-205)**2/2500
  l[i]=Math.round(i+night*(7-.73*i+reflets*76))
  g[i]=Math.round(i+night*(16-.66*i+reflets*68))
  b[i]=Math.round(i+night*(30-.55*i+reflets*42))
 }
 for(let i=0;i<pix.length;i++){
  const p=pix[i]
  if((p>>>24)===254){pix[i]=p|0xff000000;continue}
  pix[i]=0xff000000|l[p&255]|g[p>>8&255]<<8|b[p>>16&255]<<16
 }
 function glow(x,y,r,z,power,ground,led){
  const rr=r*r
  for(let a=Math.max(0,Math.ceil(y-r));a<=Math.min(H-1,y+r);a++){
   const v=(a-y)**2
   for(let j=Math.max(0,Math.ceil(x-r));j<=Math.min(W-1,x+r);j++){
    const i=a*W+j
    if(ground&&pick[i]||front[i]>z+(ground?r+2:1.75*s))continue
    const t=((j-x)**2+v)/rr
    if(t>=1)continue
    const f=power*night*(1-t)**3,p=pix[i]
    pix[i]=0xff000000|Math.min(255,(p&255)+f)|Math.min(255,(p>>8&255)+f*(led?.91:.71))<<8|Math.min(255,(p>>16&255)+f*(led?.68:.27))<<16
   }
  }
 }
 for(const [a,d,h,led] of lights){
  glow(...d.slice(0,2),Math.min(110,Math.max(4,s*h*.87)),d[2],84,true,led)
  glow(...a.slice(0,2),Math.min(40,Math.max(4,s*1.7)),a[2],115,false,led)
  glow(...a.slice(0,2),Math.max(1.7,s*.36),a[2],600,false,led)
 }
}
export function planNight(m,F){
 const n=m.sky?.night
 if(!n||m.layers.photo||m.layers.heights)return
 const c=m.c
 c.save()
 c.fillStyle='rgba(12,30,65,'+.60*n+')';c.fillRect(0,0,m.w,m.h)
 c.globalCompositeOperation='lighter'
 const d=Math.hypot(m.w,m.h)/m.s*.5+12
 if(F&&m.layers.furniture&&m.s>.18)points([m.X-d,m.Y-d,m.X+d,m.Y+d],(u,v,h)=>{
  const [x,y]=m.screen(u,v),r=Math.max(2,Math.min(88,h*m.s*.81))
  if(x<-r||y<-r||x>m.w+r||y>m.h+r)return
  const q=c.createRadialGradient(x,y,0,x,y,r)
  q.addColorStop(0,'rgba(255,215,145,'+.9*n+')');q.addColorStop(.15,'rgba(255,195,103,'+.29*n+')')
  q.addColorStop(1,'rgba(255,179,73,0)')
  c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)
 })
 c.restore()
}
import {lampes} from './lampes.js'
// L'index de survol est exprimé en décimètres. Ne lire que les cellules
// intersectant la caméra, même pour les vues à l'échelle de la commune.
export function points(rect,visit){
 const [x,y,a,b]=rect
 for(let i=Math.floor(x/320);i<=Math.floor(a/320);i++)for(let j=Math.floor(y/320);j<=Math.floor(b/320);j++){
  const group=lampes[i+':'+j]
  if(!group)continue
  for(let k=0;k<group.length;k+=4){
   const u=group[k]/10,v=group[k+1]/10
   if(u>=x&&u<=a&&v>=y&&v<=b)visit(u,v,group[k+2]/10,group[k+3])
  }
 }
}
