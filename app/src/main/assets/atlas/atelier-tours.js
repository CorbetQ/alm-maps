// Géométrie locale en mètres. Relevés et interprétations dans docs/saint-aubin/tours.md.
import earcut from './vendor/earcut.js'
import {color} from './formes.js'

export const idsTours=[19824755,21066878]
const A=.54,ca=Math.cos(A),sa=Math.sin(A),tau=2*Math.PI
const ivory=0xf5f2e7,tuff=0xe0d4c2,glass=0x456473,shadow=0x304655,rail=0x819194
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const length=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
function each(r,fn){
 for(let i=0;i<r.length;i++)fn(r[i],r[(i+1)%r.length],i)
}
function ellipse(x,y,w,d,n,a=0){
 const c=Math.cos(a),s=Math.sin(a)
 return Array.from({length:n},(_,i)=>{
  const X=w*Math.cos(tau*i/n),Y=d*Math.sin(tau*i/n)
  return [x+c*X-s*Y,y+s*X+c*Y]
 })
}
// Rayon libre par angle, y compris les angles rentrants des patios.
function round(pts,n){
 const out=[]
 each(pts,(p,next,i)=>{
  const prev=pts[(i+pts.length-1)%pts.length],r=p[2]??3
  if(!r){out.push(p.slice(0,2));return}
  const a=mix(p,prev,Math.min(.486,r/length(p,prev)))
  const b=mix(p,next,Math.min(.486,r/length(p,next)))
  for(let j=0;j<=n;j++){
   const t=j/n
   out.push(mix(mix(a,p,t),mix(p,b,t),t))
  }
 })
 return out
}
function atelier(z,x,y){
 const base=z.level(x,y),scale=z.aerial?z.m.s:Infinity
 const detail=scale>=2.6,near=scale>=5,mid=scale>=1.15,n=detail?6:mid?4:2
 const P=(u,v,h)=>[x+ca*u-sa*v,y+sa*u+ca*v,base+h]
 const V=(p,h)=>P(p[0],p[1],h)
 const box=(u,v,h,w,d,H,k,a=0)=>z.box(...P(u,v,h),w,d,H,k,A+a)
 const quad=(p,q,b,h,k)=>z.quad(V(p,b),V(q,b),V(q,h),V(p,h),k)
 const light=(a,b,k)=>color(k,.89+.1*(a[1]-b[1])/(length(a,b)||1)+.055*(a[0]-b[0])/(length(a,b)||1))
 function skin(r,b,h,k){each(r,(p,q)=>quad(p,q,b,h,light(p,q,k)))}
 function faces(r,b,h,k,pats=[],bottom=0){
  const paths=[r,...pats],points=paths.flat(),holes=[]
  let index=0
  for(const path of paths.slice(0,-1)){index+=path.length;holes.push(index)}
  const cuts=earcut(points.flat(),holes)
  const top=points.map(p=>V(p,h))
  const low=bottom&&points.map(p=>V(p,b))
  for(let j=0;j<cuts.length;j+=3){
   const a=cuts[j],c=cuts[j+1],d=cuts[j+2]
   z.tri(top[a],top[c],top[d],k)
   if(bottom)z.tri(low[d],low[c],low[a],bottom)
  }
 }
 function slab(r,h,d,k=ivory,tile=0xcebaa0,pats=[],below=0){
  for(const path of [r,...pats])skin(path,h-d,h,k)
  faces(r,h-d,h,tile,pats,below)
 }
 function fence(r,h,post=false){
  if(!detail)return
  each(r,(p,q)=>{
   quad(p,q,h+.93,h+1,rail)
   if(!near)return
   if(post)for(const e of [.48,.7])quad(p,q,h+e,h+e+.036,0xe5e2d6)
   const m=Math.max(1,Math.floor(length(p,q)/(post?1.9:2.5)))
   for(let j=0;j<m;j++)quad(mix(p,q,j/m),mix(p,q,j/m+.047/length(p,q)),h+.02,h+.96,rail)
  })
 }
 function shrub(x,y,h,r,seed=0){
  if(!detail)return
  const p=P(x,y,h),q=P(x,y,h+r*.94)
  z.bar(p,q,.83*r,[0x6a944c,0x829e4b,0x537a45,0x609149][seed&3],6,.61*r)
  z.bar(q,P(x,y,h+1.35*r),.61*r,0x94b95a,6,.22*r)
 }
 function fin(p,q,b,h,width,k){
  const l=length(p,q)
  if(l<.1)return
  quad(p,mix(p,q,width/l),b,h,k)
 }
 // Trumeaux et vitrages orientés d’après chaque travée, sans atlas bitmap.
 function facade(r,b,h,office=true,step=office?1.48:3.2){
  each(r,(p,q,i)=>{
   const l=length(p,q)
   if(l<.001)return
   const lambert=light(p,q,office?glass:tuff)
   quad(p,q,b,h,lambert)
   if(!mid)return
   const off=.025/l
   const a=[p[0]+(q[1]-p[1])*off,p[1]-(q[0]-p[0])*off]
   const c=[q[0]+(q[1]-p[1])*off,q[1]-(q[0]-p[0])*off]
   const m=Math.max(1,Math.round(l/step))
   if(office){
    if(detail)quad(a,c,h-.31,h,shadow)
    for(let j=0;j<m;j++){
     const w=mix(a,c,j/m),W=mix(a,c,(j+1)/m)
     if((i+j)%4===1&&detail)quad(w,W,b,h-.31,light(p,q,0x567b88))
     const t=.14/Math.max(.4,l/m)
     const f=mix(a,c,j/m+.047/l)
     const g=mix(a,c,(j+t)/m)
     if(detail)quad(f,g,b,h,0x8c999b)
    }
   }else if(l>1.3){
    for(let j=0;j<m;j++){
     const v=mix(a,c,(j+.16)/m),w=mix(a,c,(j+.78)/m)
     const floor=b+((i+j)%3===1?.79:.13)
     quad(v,w,floor,h-.29,light(v,w,shadow))
     if(detail){
      quad(mix(v,w,.06),mix(v,w,.94),floor+.09,h-.39,light(v,w,(i+j)%3?0x648590:0x9ca9a5))
      fin(mix(v,w,.53),w,floor+.09,h-.31,.058,0x354956)
     }
    }
   }
  })
 }
 const curve=p=>round(p,n)
 return {z,P,V,box,quad,skin,faces,slab,facade,curve,fence,shrub,mid,near,detail,n}
}
function arborescence(o){
 const {z,box,curve,slab,facade,skin,fence,shrub,detail,mid,n}=o
 // Le quai et les deux retours n’ont ni la même orientation, ni la même hauteur.
 const south=curve([[-18.7,4.8,1.3],[-1.2,5.1,3],[-.6,14,2],[16.1,18.6,0],[11.9,34.3,0],[-17.3,26.4,1.7]])
 const east=curve([[2,-26.8,1],[23.8,-25.8,0],[23.9,-15.1,0],[30.4,-14.5,0],[30.3,-9.5,0],[2,-10.7,3]])
 const footprint=r=>z.footprint?.(r.map(([x,y])=>o.P(x,y,0)))
 footprint(south);footprint(east)
 footprint([[-15.2,-.75],[-.8,-.75],[-.8,5.7],[-15.2,5.7]])
 for(const [r,floors] of [[south,5],[east,3]]){
  for(let i=0;i<floors;i++){
   const h=3.55+3.06*i
   facade(r,i?h-3.06:-1,h,false,2.77)
   if(mid)skin(r,h-.22,h,0xe7e3d8)
  }
  const h=floors*3.06+.49
  slab(r,h+.23,.23,ivory,0xc0bcb2);fence(r,h+.23)
 }
 // Écran vertical clair, attiques en toiture, liaison vitrée au jardin.
 if(mid){
  for(let i=0;i<19;i++)box(-17.22+i*1.52,26.43+i*.411,-.38,.134,.31,16.3,ivory,.264)
  for(let i=0;i<13;i++)box(-18.78+i*.117,5.82+i*1.64,-.42,.26,.154,16.55,ivory)
  for(let i=0;i<11;i++)box(9.74+i*1.33,-26.77+i*.062,-.36,.145,.32,10.36,ivory,.046)
  for(let i=0;i<7;i++)shrub(9+i*2,-11.82,9.94,.72,i)
 }
 // Pignons vitrés et toitures à deux versants. Plan WY-TO, coupes 05 à 10.
 function attique(x,y,h,w,d,a,verriere){
  const pt=(X,Y,H)=>o.P(x+X*Math.cos(a)-Y*Math.sin(a),y+X*Math.sin(a)+Y*Math.cos(a),h+H)
  const l=w*.5,b=d*.5
  box(x,y,h,w,d,2.84,verriere?0x68828c:0xb6b8b4,a)
  for(const k of [-1,1]){
   const peak=pt(k*l,0,4.92),M=pt(-k*l,0,4.92)
   z.tri(pt(k*l,-b,2.82),peak,pt(k*l,b,2.82),verriere?0x779fae:0x9ca5a5)
   z.quad(pt(-k*l,k*b,2.82),M,peak,pt(k*l,k*b,2.82),k<0?0x6a7480:0x89949c)
   if(mid)for(let i=0;i<5;i++){
    const u=(i-2)*w*.19,q=pt(u,k*(b+.042),.38)
    z.box(...q,w*.146,.104,2.2,0x597881,A+a)
    if(verriere)z.bar(pt(k*l,(i-2)*b*.44,0),pt(k*l,(i-2)*b*.44,4.9-Math.abs(i-2)*.92),.078,ivory,4)
   }
  }
 }
 attique(-10.71,16.61,15.77,13.4,9.6,1.503,true)
 attique(2.48,23,15.77,19,10.48,.266,false)
 attique(16.85,-19.58,9.86,12.77,8.96,.043,false)
 box(-8,2.47,-.55,14.4,6.45,3.98,glass)
 box(-8,2.47,3.4,14.6,6.58,.23,ivory)
 // Hall en retrait du nez de balcon et parement en bois naturel.
 const stem=curve([[-13.3,-18.95,2],[-7.1,-26,3],[6.88,-26.1,2.8],[8.66,-3.9,4],[-14,-3.08,4]])
 footprint(stem)
 skin(stem,-1,12.09,0xd4a374)
 if(mid){
  for(let i=0;i<22;i++)box(-6+i*.59,-26.12-i*.003,-.27,.1,.26,12.33,0xeec99d)
  for(const b of [3.4,6.32,9.22])box(.04,-26.24,b,12.1,.18,.114,0xe2be94)
  for(const x of [-4.6,-2.36,1.12,3.8])for(let i=0;i<4;i++){
   box(x,-26.25,.25+2.92*i,.59,.22,2.53,0x435762)
   if(detail)box(x,-26.38,.73+2.92*i,.54,.035,1.87,0x81979c)
  }
  for(const t of [.18,.43,.75])for(const h of [3.55,6.47,9.36])
   box(-13.55+6.32*t,-19.27-7*t,h,.67,.26,2.54,0x4c6066,-.836)
 }
 if(mid)for(let i=0;i<14;i++){
  const t=(i+.5)/14
  box(-13.38+6.32*t,-19.12-7*t,-.28,.21,.23,12.33,0xd6ac7d,-.836)
 }
 box(-10.61,-22.61,-.3,2.7,.3,3.41,glass,-.835)
 for(let i=0;i<4;i++){
  const h=3.4+2.89*i
  const r=curve([[-17.7,-18.6,4],[5,-18.6,5],[8.8,-1.3,4],[-17.1,-1.4,4]])
  if(!i)footprint(r)
  facade(r,i?h-2.89:-.7,h,false)
  slab(r,h,.28)
  if(i)fence(r,h,true)
 }
 // Huit plateaux successifs. Le retrait se fait vers le cœur du bouquet.
 const frame=(i,k=0)=>{
  const t=Math.max(0,i-3),l=-19.12+t*1.15+k,r=10.14-t*.56-k,
   b=2.24-t*.94-k,a=-28.1+t*.73+k,w=Math.sin(1.43*i)*.93
  return curve([[l,a+1.13,7],[-7,a+w,4],[r-4,a+1,4],[r,a+6.47,4],
   [r-.42+w,-11.35,5],[r,b-1.6,5],[1.14,b-.47+w,4],[-6.3,b-1.24,4],[l+1.23,b,6],[l-.34*w,-12,4]])
 }
 for(let i=0;i<8;i++){
  const h=12.07+2.86*i,r=frame(i),wall=frame(i,1.68)
  slab(r,h,.71,ivory,0xc1aa91,[],0xb08d72)
  facade(wall,h,h+2.86,false,3.14)
  fence(r,h,true)
  if(detail)for(let j=0;j<4;j++){
   const p=r[(i*5+j*13)%r.length],q=wall[(i*5+j*13)%r.length],a=mix(p,q,.26)
   shrub(...a,h,.35+(i+j)%3*.078,i+j)
  }
 }
 const cap=frame(7,1.33)
 slab(cap,35,.29,ivory,0xc0b8a8);fence(cap,35)
 const top=ellipse(-4.3,-13.6,6.86,5.9,4*n,.66)
 skin(top,34.92,36.03,0x707b7e);slab(top,36.1,.19,ivory,0x747e80)
 if(mid)for(let i=0;i<4;i++)box(-6.48+i*1.52,-15.22+i*1.27,36.04,1.24,4,.86,0xd7d5cb,.7)
}
function serre(o){
 const {z,P,n,detail}=o,m=n*6,bands=n+1
 // La verrière a un sommet décentré, un flanc oblique et un plan ovoïde.
 const v=(i,j)=>{
  const a=i*tau/m,t=j*Math.PI/(2*bands),r=Math.cos(t)
  return P(-29.25+8.84*r*Math.cos(a)*(1+.12*Math.sin(a))-1.6*Math.sin(t),
   -54.4+10.67*r*Math.sin(a)-.86*Math.cos(a)*r,7.88*Math.sin(t))
 }
 for(let i=0;i<m;i++)for(let j=0;j<bands;j++){
  const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1)
  const k=[0x679299,0x69979a,0x84a4aa,0x628d9a,0x91adb2][(i+j*2)%5]
  if(j===bands-1)z.tri(a,b,d,k)
  else z.quad(a,b,c,d,k)
  if(detail){
   if(i%2===0)z.bar(a,d,.064,0x354e53,4)
   if(j===0||j%2)z.bar(a,b,.055,0x455b60,4)
  }
 }
}
function passage(o){
 const {z,P,detail,n}=o
 // Voûte métallique du porche, ouverte de part en part en pied de bâtiment.
 // L'arc s'arrête sur la rive ouest de l'oculus.
 const curve=(x,i)=>{
  const t=i*Math.PI/(3*n)
  return P(x,.62-7.9*Math.cos(t),7.98*Math.sin(t)-.04)
 }
 for(let i=0;i<3*n;i++){
  const m=detail?13:3
  for(let j=0;j<m;j++){
   const l=-39.8+30.75*j/m,r=-39.8+30.75*(j+1)/m
   const c=[0x9ca5a7,0xb6b8b2,0xa7adb0,0x878e98,0xb9c2c2][(i*7+j)%5]
   z.quad(curve(l,i),curve(r,i),curve(r,i+1),curve(l,i+1),c)
  }
  for(const u of [-39.87,-9.05]){
   const a=curve(u,i),b=curve(u,i+1)
   z.quad(a,b,[b[0],b[1],P(u,0,8.12)[2]],[a[0],a[1],P(u,0,8.12)[2]],ivory)
  }
 }
 for(const v of [-7.16,8.34])for(let i=0;i<5;i++){
  const x=-39.27+i*6.92
  z.bar(P(x,v,-.57),P(x,v>0?v-2.67:v+2.67,7.95),.38,0xc0c1ba,6,.22)
 }
}
function boites(o){
 const {box,detail}=o
 // Angle vitré sur le tram. Les baies en saillie sont des volumes à cadres épais.
 box(-37.45,46.36,7.72,7.67,8.51,27.56,0x688d9b)
 for(let i=0;i<9;i++){
  const h=7.78+i*3.42
  box(-37.42,50.68,h,7.83,.21,.18,0xcedcd7)
  box(-41.36,46.4,h,.12,8.64,.18,0xc7d5d4)
 }
 if(detail)for(let i=0;i<5;i++){
  box(-41.34,42.85+i*1.68,7.79,.15,.1,27.58,0xb8cfc9)
  box(-40.57+i*1.68,50.66,7.76,.11,.14,27.58,0xb8cfc9)
 }
 function bay(u,v,h,w,d,dir){
  const c=Math.cos(dir),s=Math.sin(dir)
  const panel=(x,y,t,W,D,H,k)=>box(u+c*x-s*y,v+s*x+c*y,h+t,W,D,H,k,dir)
  panel(0,0,0,w,3.54,d,ivory)
  panel(0,1.79,.38,w-.76,.07,d-.76,0x3f6577)
  for(const k of [-1,0,1])panel(k*(w-.76)/4,1.86,.42,.074,.068,d-.84,0x9fb8c0)
  panel(0,1.86,d*.54,w-.78,.068,.093,0x9fb8c0)
 }
 bay(-40.66,48.69,28.45,6.39,7.18,Math.PI/2)
 bay(-40.29,41.59,17.33,4.87,3.22,Math.PI/2)
 bay(-40.93,48.42,8,6.24,4.21,Math.PI/2)
 bay(-35.42,50.35,20.42,4.05,3.54,0)
}
function metamorphose(o){
 const {z,P,box,curve,slab,skin,fence,shrub,facade,detail,mid,n}=o
 serre(o)
 const courtyard=ellipse(12.51,26.06,7.91,8.03,5*n)
 const eye=ellipse(4.28,-4.04,13.43,9.12,6*n,.514)
 const holes=[eye,courtyard]
 // Façades sous la grande terrasse. L’axe de passage reste vide sous l’œil.
 const N=curve([[-39.5,-27,1],[6,-25.5,6],[11.8,-28,3],[11.8,-50,5],
  [-13.48,-50.5,4],[-13.5,-67.3,1],[32.4,-66.7,4],[31.25,-8.56,8],[21,-4.18,4],
  [17.67,-12.1,4],[7.24,-17.87,4],[-5.65,-17.4,6],[-13,-7.12,4],[-39.62,-7.08,0]])
 const S=curve([[-40.84,25.32,1],[-12.02,25.38,4],[-11.6,8.25,4],[20.7,8.1,5],[30.76,16.57,6],[27.36,51.58,3],[-40.72,50.32,0]])
 // Les ailes ferment le rez-de-chaussée, la voûte, l’œil et le patio restent accessibles.
 if(z.footprint){
  const ring=r=>r.map(([x,y])=>P(x,y,0))
  z.footprint(ring(N))
  z.footprint(ring(S),ring(courtyard))
 }
 for(const r of [N,S,courtyard]){
  facade(r,-1,4.28,true,1.96)
  facade(r,4.28,8.08,true,1.91)
  if(mid)skin(r,4.12,4.32,0xa5aaa0)
 }
 passage(o)
 // Lames brunes inclinées autour du jardin de la serre.
 for(const [x,y,X,Y,dx,dy] of [[-13.35,-50.53,10.64,-50.09,0,-2.14],
   [-13.5,-66.59,-13.35,-51.4,2.1,0],[11.7,-48.3,11.31,-30.3,2.1,0],
   [-38.6,-27.1,5.78,-25.59,0,2.03]]){
  const count=detail?Math.round(Math.hypot(X-x,Y-y)/.91):5
  const p=(s,h)=>P(x+(X-x)*s+dx*(h-1.09),y+(Y-y)*s+dy*(h-1.09),8.04*h-.04)
  for(let i=0;i<count;i++){
   const a=i/count,b=(i+1)/count
   z.quad(p(a,0),p(b,0),p(b,1),p(a,1),i%4?0x674a40:0x73554a)
   if(detail)z.bar(p(a,0),p(a,1),.065,0xb7a58d,4)
  }
 }
 // Quatre niveaux de plancher ouverts sur deux patios indépendants.
 function floor(i,e){
  const w=-40+i*.33+e,l=-13.7+i*1.37+e
  const h=51.57-i*.1-e
  return curve([[w,-27.1+i*.7+e,2.7],[11.46+i*.34+e,-25.55+i*.52+e,6],
   [11.73+i*.34+e,-50.2-e,5.6],[l,-50.6-i*.5-e,5],[l,-67.35+e,3.6],
   [32.67-e,-66.98+e,10],[31.67-e,-4.62-i*1.16,7],
   [20.4-e,1.3,4],[20.4-e,9.59,5.37],[30.81-i*.38-e,15.14,8],
   [28.85-i*.58-e,h,7],[-41.17+e,h-1,1.8],[-41.2+e,25.4+i*.86+e,3],
   [-11.8+i*.49-e,25.38+i*.42+e,5],[-11.81+i*.49-e,8.67-i*.87-e,5],[w,8.52-i*.87-e,2.3]])
 }
 const heights=[8.15,11.54,14.93,18.32]
 for(let i=0;i<4;i++){
  const h=heights[i],r=floor(i,0)
  slab(r,h,.63,ivory,i===3?0xcbb69a:0xbaac98,holes,i===0?0x9ca4a7:0xad9d89)
  if(i<3){
   facade(floor(i+1,.66),h,h+2.85)
   for(const ring of holes)skin(ring,h,h+2.83,glass)
  }
  if(mid)fence(r,h)
 }
 for(const ring of holes)fence(ring,18.32)
 // Deux ailes en gradins, séparées au-dessus de la terrasse commune.
 function north(i,e){
  const x=13.22+i*.68+e
  return curve([[-9.4+i*3.61+e,-67.24+e,4],[32.6-e,-66.78+e,9],
   [31.82-e,-8.22-i*3.54-e,9],[x,-8.61-i*3.54-e,9],
   [x,-52.38-i*.31-e,4.7],[-9.4+i*3.61+e,-52.38-i*.31-e,4]])
 }
 function south(i,e){
  const l=-40.71+e,k=Math.min(5,i),r=15.4-3.31*k-e
  return curve([[l,27.81+k*1.59+e,4.57],[-10.8,27.45+k*.88+e,4.44],
   [-7.55,11.72+k*3.6+e,5.13],[4.07-k*.58-e,11.72+k*3.6+e,6.05],
   [4.57-k*.7,28.16+k*.69+e,4.34],[r,32.31+k*.41+e,4],[r,51.33-e,9],[l,50.42-e,1]])
 }
 for(const [fn,count,step] of [[north,3,2.66],[south,5,3.38]]){
  for(let i=0;i<count;i++){
   const b=18.32+step*i,h=b+step
   facade(fn(i+1,.78),b,h-.49)
   const r=fn(i+1,0)
   slab(r,h,.59,ivory,i===count-1?0x84786c:0xc2b6a2,[],0x9c9084)
   fence(r,h)
  }
 }
 boites(o)
 // Locaux techniques et écrans à claire-voie relevés sur les vues verticales.
 for(const [x,y,h,w,d,H] of [[-21.1,-15.86,18.32,21.5,11.71,3.52],
  [-18.95,41.63,35.22,26.15,12.37,2.1],[23.53,-45.45,26.3,11.33,32.2,1.64]]){
  const rim=curve([[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]])
  skin(rim,h,h+H,h<20?0xd4d3cb:0xb8996c)
  slab(rim,h+H,.21,ivory,0x83878a)
  if(mid)for(let i=-1;i<=1;i++)for(const j of [-1,1]){
   const u=x+i*w*.25,v=y+j*d*.205
   box(u,v,h+H,w*.206,d*.29,.44,0xbfc4c1)
   if(detail)box(u,v,h+H+.42,w*.15,d*.23,.08,0x656e74)
  }
 }
 if(!mid)return
 for(const x of [-30,-16])slab(ellipse(x,1,1.45,1.45,3*n),18.86,.55,0xad8d76,ivory)
 for(const [x,y,r]of [[4,11,1.46],[16,12,1.1],[19,42,1.62],[23.94,27,1.18],[-33,-3,1.3],[-7,-18,1.35],[-1,-20,1.36]]){
  slab(ellipse(x,y,1.44*r,r,2*n),18.8,.51,tuff,0x7d9957)
  for(let j=0;j<3;j++)shrub(x+(j-1)*r*.69,y+.36*Math.sin(j),18.8,r*.53,j)
 }
 for(const [x,y] of [[-18,-43],[-29,-34],[2,-43],[-1,-35],[-16,18],[-24,16],[-6,-35]]){
  slab(ellipse(x,y,3.35,2.15,2*n),.12,.25,0x806a54,0x81a556)
  for(let j=0;j<4;j++)shrub(x+1.65*Math.cos(j*2.7),y+Math.sin(j*2.7),.12,.94+j*.18,j)
 }
}
export function tours(z,selection=false){
 const drawn=[],before=z.code
 for(const [i,x,y,r,model] of [[0,129.76,-759.43,47,arborescence],[1,540,-1034,82,metamorphose]]){
  const id=idsTours[i]
  if(z.aerial){
   if((!selection&&z.m.selected===id)||!z.inView(x,y,r,42))continue
   z.code=z.codes.get(id)||0
  }else if(!z.close(x,y,(z.R||125)+r))continue
  model(atelier(z,x,y))
  drawn.push(id)
 }
 if(z.aerial)z.code=before
 return drawn
}
