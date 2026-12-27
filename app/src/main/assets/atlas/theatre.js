// Grand Théâtre • le profil dessiné est à la moitié de la définition WebP.
// Les ailes utilisent la vue 11 et le corps central la vue 02. Photos CC0
// de Fab5669 du 10/07/2024. Méthode et limites dans controle/v13/theatre.
import {color,unit} from './formes.js'
const profile=[[0,355],[8,345],[19,337],[31,331],[44,329],[44,307],[48,294],[54,284],[64,276],[78,269],[91,266],[96,263],[109,265],[116,269],[127,275],[133,280],[270,282],[270,234],[282,228],[282,218],[286,212],[292,221],[293,229],[302,228],[308,204],[313,197],[322,198],[330,190],[333,180],[340,178],[342,189],[356,192],[356,129],[356,119],[356,85],[360,82.4],[366,75.64],[372,69.45],[378,63.78],[384,58.61],[390,53.91],[396,49.65],[402,45.79],[408,42.32],[414,39.21],[420,36.44],[426,33.99],[432,31.84],[438,29.97],[444,28.38],[450,27.05],[456,25.97],[462,25.13],[468,24.53],[474,24.15],[480,24.0],[486,24.08],[492,24.38],[498,24.91],[504,25.67],[510,26.67],[516,27.91],[522,29.41],[528,31.18],[534,33.24],[540,35.58],[546,38.25],[552,41.24],[558,44.59],[564,48.32],[570,52.44],[576,57.0],[582,62.01],[588,67.5],[594,73.52],[600,80.08],[605,86],[605,110],[605,130],[606,187],[616,188],[621,177],[627,176],[631,187],[639,192],[645,191],[652,205],[664,226],[672,229],[674,216],[677,214],[683,219],[685,230],[690,231],[690,281],[839,284],[851,282],[861,272],[881,264],[900,260],[912,259],[917,256],[922,261],[935,263],[944,268],[952,275],[960,285]]
export function frontTheatre(z,site,ground){
 const image=z.m.model.theatre,page=z.aerial?z.page:z.portrait
 if(!image||!page||!site)return false
 const w=z.aerial?Math.min(960,Math.max(500,Math.ceil(z.m.s*68))):1920,h=Math.ceil(w*756/960)
 const uv=page.piece('grand-theatre-13',w,h,(c,W,H)=>{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,0,0,W,H)})
 if(!uv)return false
 const t=z.aerial?2:5,[u,v,U,V]=uv
 const sx=site.l/960,sy=25.7/756,stone=0xcab291,shadow=0x93806e,cap=0xefdbb6
 // X croît de la gauche du spectateur vers la droite. Les profondeurs suivent
 // l'avant-corps en saillie dans l'emprise BD TOPO, en mètres vers la place.
 const P=(x,y,d)=>[site.x+sx*x*site.u-d*site.v,site.y+sx*x*site.v+d*site.u,ground-.24+(756-y)*sy]
 const T=(x,y)=>[u+(U-u)*x/960,v+(V-v)*y/756]
 const rect=(a,b,y,Y,d,k=unit)=>z.quad(P(a,Y,d),P(b,Y,d),P(b,y,d),P(a,y,d),k,[...T(a,y),...T(b,Y)],t)
 const face=(x,y,X,Y,d,e,k)=>z.quad(P(x,y,d),P(X,Y,d),P(X,Y,e),P(x,y,e),k)
 const mid=.89,wing=.11
 // Un échantillon de texture par sommet, partagé sur les diagonales.
 // Les sommets hauts suivent la courbe au lieu de couper des bandes verticales.
 for(let i=1;i<profile.length;i++){
  const [a,y]=profile[i-1],[b,Y]=profile[i]
  const D=(a+b)*.5
  const d=D>270&&D<690?mid:wing
  if(b>a){
   z.tri(P(a,756,d),P(b,756,d),P(b,Y,d),unit,t,T(a,756),T(b,756),T(b,Y))
   z.tri(P(b,Y,d),P(a,y,d),P(a,756,d),unit,t,T(b,Y),T(a,y),T(a,756))
   // Revers et couvertine de l'attique. Le toit LiDAR reste derrière.
   z.quad(P(a,370,-.82),P(b,370,-.82),P(b,Y,-.82),P(a,y,-.82),stone)
  }
  face(a,y,b,Y,d,-.82,y===Y||Math.abs(b-a)>Math.abs(Y-y)?cap:stone)
  if(a>=356&&b<=605&&y<87&&Y<87&&b>a){
   const f=d+.205
   face(a,y,b,Y,d,f,cap)
   z.tri(P(a,y+9,f),P(b,Y+9,f),P(b,Y,f),unit,t,T(a,y+9),T(b,Y+9),T(b,Y))
   z.tri(P(b,Y,f),P(a,y,f),P(a,y+9,f),unit,t,T(b,Y),T(a,y),T(a,y+9))
  }
 }
 for(const x of [270,690])face(x,232,x,756,wing,mid,stone)
 for(const x of [0,960])face(x,x?285:355,x,756,-.82,wing,shadow)
 const band=(a,b,y,Y,d,e)=>{
  rect(a,b,y,Y,e)
  face(a,y,b,y,d,e,cap);face(a,Y,b,Y,d,e,shadow)
  face(a,y,a,Y,d,e,stone);face(b,y,b,Y,d,e,stone)
 }
 for(const [a,b,y,Y,e]of [[356,605,91,105,.26],[270,690,232,248,.31],[270,690,340,355,.17],[270,690,548,560,.27],[367,592,589,602,.26]])band(a,b,y,Y,mid,mid+e)
 for(const [a,b]of [[0,270],[690,960]])for(const [y,Y]of [[352,365],[557,567]])band(a,b,y,Y,wing,wing+.20)
 // Les colonnes reprennent leur propre portion de l'image. Le demi-fût
 // et les retours des chapiteaux restent visibles depuis une rue latérale.
 const column=(x,y,Y,r,d)=>{
  const n=z.aerial?6:14
  for(let i=0;i<n;i++){
   const j=i*Math.PI/n,k=(i+1)*Math.PI/n
   const a=x-r*Math.cos(j),b=x-r*Math.cos(k),l=d+.023+sx*r*Math.sin(j),h=d+.023+sx*r*Math.sin(k)
   z.quad(P(a,Y,l),P(b,Y,h),P(b,y,h),P(a,y,l),color(0xffffff,.93+.065*Math.sin(j+.48)),[...T(a,y),...T(b,Y)],t)
  }
  band(x-r*1.35,x+r*1.35,y-10,y+3,d,d+sx*r+.06)
  band(x-r*1.2,x+r*1.2,Y-3,Y+4,d,d+sx*r+.035)
 }
 for(const x of [442,517])column(x,611,751,8.5,mid)
 for(const x of [292,358,442,518,602,668])column(x,388,540,x===442||x===518?10:8,mid)
 for(const x of [32,101,859,926])column(x,396,546,6.6,wing)
 // Trois médaillons à buste confirmés, distincts des quatre statues en niche.
 for(const x of [408,480,551]){
  const n=z.aerial?12:28,r=18
  for(let i=0;i<n;i++){
   const j=2*Math.PI*i/n,k=2*Math.PI*(i+1)/n
   const a=x+r*Math.cos(j),b=311+r*Math.sin(j),p=x+r*Math.cos(k),q=311+r*Math.sin(k)
   z.tri(P(x,311,mid+.16),P(a,b,mid+.08),P(p,q,mid+.08),unit,t,T(x,311),T(a,b),T(p,q))
   face(a,b,p,q,mid,mid+.08,stone)
  }
 }
 // Fermeture de la façade jusqu'au sol local. Le niveau du centre du
 // bâtiment ne suffit pas au pied de la travée nord-ouest, en dévers.
 const socle=(a,b,d)=>{
  const low=x=>{
   const [u,v]=P(x,756,d)
   return [u,v,Math.min(ground,z.level?.(u,v)??ground,z.terrain?.(u,v)??ground)-2]
  }
  for(let i=0;i<12;i++){
   const x=a+(b-a)*i/12,X=a+(b-a)*(i+1)/12
   z.quad(low(x),low(X),P(X,755,d),P(x,755,d),0x897964)
  }
  for(const x of [a,b]){
   const [u,v]=P(x,755,-.82),q=low(x)
   z.quad(q,[u,v,q[2]],P(x,755,-.82),P(x,755,d),0x917d66)
  }
 }
 for(const [a,b,d]of [[0,270,wing],[270,690,mid],[690,960,wing]])socle(a,b,d+.012)
 // Dans les parties occultées par les terrasses et les plantations, la pierre
 // est reconstruite par lits et les affiches reprennent le panneau central.
 for(const [a,b]of [[0,155],[807,960]]){
  const front=wing+.036,p=a===0?62:896
  for(let i=0;i<12;i++){
   const y=610+10.5*i,k=(i+1)%3
   const D=front+(k===1?.009:0)
   z.quad(P(a,y+10.5,D),P(b,y+10.5,D),P(b,y,D),P(a,y,D),[0xe9d2ae,0xe7cda6,0xe3c9a6][k])
   z.quad(P(a,y+10.5,D+.006),P(b,y+10.5,D+.006),P(b,y+10,D+.006),P(a,y+10,D+.006),0xb2997e)
   for(let x=a+21+26*(i%2);x<b-4;x+=53)
    z.quad(P(x,y,D+.003),P(x+.36,y,D+.003),P(x+.36,y+10.5,D+.003),P(x,y+10.5,D+.003),0xc7ae8d)
  }
  const plinth=front+.037
  z.quad(P(a,756,plinth),P(b,756,plinth),P(b,736,plinth),P(a,736,plinth),0xab9575)
  face(a,736,b,736,front,plinth,0xc0ad8e)
  face(a,756,b,756,wing,plinth,0x806e5b)
  const poster=front+.062
  z.quad(P(p-14,703,poster),P(p+14,703,poster),P(p+14,619,poster),P(p-14,619,poster),unit,[...T(309,675),...T(325,726)],t)
  for(const x of [a,b])face(x,610,x,756,wing,plinth,stone)
 }
 for(let i=0;i<4;i++)z.box(...P(480,750+i*1.8,mid+.14+i*.34),14.45,.37,.11,stone,Math.atan2(site.v,site.u))
 return true
}
