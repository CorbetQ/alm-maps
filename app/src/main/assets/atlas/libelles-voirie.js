import {passagesMaine} from './passages-maine.js'
import {traversees} from './carrefours-ponts.js'

// Une seule ligne et une seule série d'emprises à la fois. Aucun tableau
// de la mémoire WebAssembly ne sort de ce module. Les textes passent par
// le moteur de polices du système, identique avec les deux méthodes.
let moteur,axe,sortie,rectangles,verifier,derniereSerie
const preparees=new WeakSet()
export async function preparerLibelles(bytes){
 try{
  if(!bytes)bytes=await (await fetch(new URL('./libelles.wasm',import.meta.url))).arrayBuffer()
  const {instance}=await WebAssembly.instantiate(bytes,{env:{
   distance:Math.hypot,angle:Math.atan2,libre:(x,y,r,a,b)=>+!!verifier(x,y,r,a,b)
  }})
  const e=instance.exports,buf=e.memory.buffer
  axe=new Float64Array(buf,e.axe(),8192*3)
  sortie=new Float64Array(buf,e.sortie(),4)
  rectangles=new Float64Array(buf,e.marques(),2048*4)
  derniereSerie=undefined
  moteur=e
  return true
 }catch{return false}
}
if(typeof document!=='undefined')preparerLibelles()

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
 preparees.add(zones)
 return zones
}

// Séparation exacte d'un rectangle de texte orienté et d’une emprise écran.
export function couvreMarque(zones,x,y,angle,len,h){
 const u=Math.cos(angle),v=Math.sin(angle),a=Math.abs(u),b=Math.abs(v)
 const l=len/2+3,t=h/2+3
 if(moteur&&zones.length<=2048&&preparees.has(zones)){
  if(derniereSerie!==zones){
   for(let i=0;i<zones.length;i++)rectangles.set(zones[i],i*4)
   derniereSerie=zones
  }
  return !!moteur.couvre(zones.length,x,y,u,v,l,t)
 }
 for(const [cx,cy,w,r] of zones){
  const dx=x-cx,dy=y-cy
  if(Math.abs(dx)>=w+a*l+b*t||Math.abs(dy)>=r+b*l+a*t)continue
  if(Math.abs(dx*u+dy*v)<l+a*w+b*r&&Math.abs(dy*u-dx*v)<t+b*w+a*r)return true
 }
 return false
}

// Les coordonnées des noms sont en pixels CSS. Le raster des bâtiments a sa
// propre résolution, indépendante de la densité de l'écran. Balayer les lignes
// du rectangle orienté permet de détecter aussi un mince retour de toiture.
export function masqueBati(m){
 if(!m.rendered3D||m.pitch<=.005||!m.layers.buildings||!m.model?.pick)return
 const {W,H,pick,silhouettes}=m.model
 if(!W||!H)return
 const sx=W/m.w,sy=H/m.h
 return (x,y,angle,len,height)=>{
  const u=Math.cos(angle),v=Math.sin(angle)
  const a=len/2+1,b=height/2+3.5
  const dx=Math.abs(u)*a+Math.abs(v)*b,dy=Math.abs(v)*a+Math.abs(u)*b
  const top=Math.max(0,Math.floor((y-dy)*sy)),bottom=Math.min(H-1,Math.floor((y+dy)*sy))
  for(let j=top;j<=bottom;j++){
   const h=(j+.5)/sy-y
   let lo=-dx,hi=dx
   if(Math.abs(u)>.00001){
    const c=-h*v/u,d=a/Math.abs(u)
    lo=Math.max(lo,c-d);hi=Math.min(hi,c+d)
   }
   if(Math.abs(v)>.00001){
    const c=h*u/v,d=b/Math.abs(v)
    lo=Math.max(lo,c-d);hi=Math.min(hi,c+d)
   }
   if(lo>hi)continue
   const end=j*W+Math.min(W-1,Math.floor((x+hi)*sx))
   for(let i=j*W+Math.max(0,Math.floor((x+lo)*sx));i<=end;i++){
    if(pick[i]||silhouettes&&(silhouettes[i>>3]&(1<<(i&7))))return true
   }
  }
  return false
 }
}

// Chercher sur l'abscisse de l'axe projeté, y compris si le milieu d'un
// segment est hors écran. Les deux extrémités et tous les points intermédiaires
// doivent rester assez proches d'une droite pour porter le libellé complet.
export function placeSurAxe(m,lines,len,size,libre){
 const {w,h}=m,r=len/2
 let best,score=Infinity
 if(moteur&&!verifier&&len>0&&size>0&&w<=65536&&h<=65536&&lines.every(line=>line.length<=8192)){
  verifier=libre
  try{
   for(const line of lines){
    if(line.length<2)continue
    let pos=0
    for(const p of line){
     const q=m.screen(p.x,p.y)
     axe[pos]=q[0];axe[pos+1]=q[1];pos+=3
    }
    if(moteur.placer(line.length,w,h,len,size,score)){
     best=[sortie[0],sortie[1],sortie[2]]
     score=sortie[3]
    }
   }
   return best
  }finally{verifier=undefined}
 }
 for(const line of lines){
  if(line.length<2)continue
  const points=[],d=[]
  let total=0
  for(const p of line){
   const q=m.screen(p.x,p.y),prev=points.at(-1)
   if(prev){
    const dist=Math.hypot(q[0]-prev[0],q[1]-prev[1])
    if(dist<.01)continue
    total+=dist
   }
   points.push(q);d.push(total)
  }
  if(total<len)continue
  function at(t){
   let i=1,j=d.length-1
   while(i<j){
    const mid=(i+j)>>1
    if(d[mid]<t)i=mid+1;else j=mid
   }
   const a=points[i-1],b=points[i],f=(t-d[i-1])/(d[i]-d[i-1])
   return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,i]
  }
  const offer=t=>{
   const [x,y]=at(t)
   const cost=(x-w/2)**2+(y-h/2)**2
   if(cost>=score||x<6||y<7||x>w-6||y>h-9)return
   const [ax,ay,i]=at(t-r),[bx,by,j]=at(t+r)
   const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)
   if(L<.97*len)return
   const u=dx/L,v=dy/L
   const a=(Math.abs(u)*len+Math.abs(v)*size)/2,b=(Math.abs(v)*len+Math.abs(u)*size)/2
   if(x<a+2||x+a>w-2||y<b+2||y+b>h-2)return
   const drift=(X,Y)=>Math.abs((X-x)*v-(Y-y)*u)
   let turn=Math.max(drift(ax,ay),drift(bx,by))
   for(let k=i;k<j;k++)turn=Math.max(turn,drift(...points[k]))
   if(turn>size*.4)return
   const weight=cost+turn*turn*100
   if(weight>=score)return
   const angle=Math.atan2(u<0?-dy:dy,Math.abs(dx))
   if(libre(x,y,angle,a,b)){best=[x,y,angle];score=weight}
  }
  for(let i=1;i<d.length;i++){
   const [ax,ay]=points[i-1],[bx,by]=points[i]
   if(Math.max(ax,bx)<0||Math.min(ax,bx)>w||Math.max(ay,by)<0||Math.min(ay,by)>h)continue
   const L=d[i]-d[i-1],center=d[i-1]+((w/2-ax)*(bx-ax)+(h/2-ay)*(by-ay))/L
   const limit=Math.hypot(w,h)/2
   const l=Math.max(r,d[i-1],center-limit),z=Math.min(total-r,d[i],center+limit)
   if(l>z)continue
   const t=Math.max(l,Math.min(z,center))
   offer(t)
   for(let step=10;step*step<score&&(t-step>l||t+step<z);step+=10){
    if(t-step>l)offer(t-step)
    if(t+step<z)offer(t+step)
   }
   if(t>l)offer(l)
   if(t<z)offer(z)
  }
 }
 return best
}
