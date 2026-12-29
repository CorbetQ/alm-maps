import {files,profil} from './tram-profil.js'
import {sections} from './tram-sections.js'
import {solsTram} from './tram-sols.js'
// Arc de Bézier tangent à chaque côté. Le déplacement à mi-corde
// est borné à 7 cm. Les extrémités, branchements et tabliers restent fixes.
// La simulation, les mesures d'écartement et les fils utilisent leurs axes.
export function courbeRail(line,fixes){
 if(line.length<3)return line
 // Aux raccords courts, amortir le bruit du levé en pondérant les
 // voisins par la longueur opposée. Budget partagé entre lissage et arc.
 const court=line.map(([x,y],j)=>{
  if(line.length<4||!j||j===line.length-1||fixes.has(x+','+y))return line[j]
  const [a,b]=line[j-1],[u,v]=line[j+1]
  const p=Math.hypot(x-a,y-b),q=Math.hypot(x-u,y-v)
  if(Math.min(p,q)<.25||Math.min(p,q)>2.8||Math.max(p,q)>6)return line[j]
  const dx=(a-x)*q+(u-x)*p,dy=(b-y)*q+(v-y)*p
  const d=Math.hypot(dx,dy),angle=d/(p*q)
  if(angle<.08||angle>.30)return line[j]
  const t=Math.min(.035/d,.32/(p+q))
  return [x+dx*t,y+dy*t]
 })
 const points=[line[0]]
 for(let j=1;j<line.length-1;j++){
  const [x,y]=court[j],a=court[j-1],b=court[j+1]
  const u=x-a[0],v=y-a[1],U=b[0]-x,V=b[1]-y
  const p=Math.hypot(u,v),q=Math.hypot(U,V)
  if(p<.08||q<.08||fixes.has(x+','+y)){points.push(court[j]);continue}
  const i=u/p,k=v/p,I=U/q,K=V/q,angle=Math.hypot(I-i,K-k)
  if(angle<.022||angle>.72){points.push(court[j]);continue}
  const courtVoisin=court[j]!==line[j]||a!==line[j-1]||b!==line[j+1]
  const d=Math.min(.48*p,.48*q,1.9,(courtVoisin?.14:.28)/angle)
  const pas=courtVoisin?Math.max(4,Math.ceil(angle/.032)):4
  for(let n=0;n<=pas;n++){
   const h=d*(1-n/pas)**2,H=d*(n/pas)**2
   points.push([x-h*i+H*I,y-h*k+H*K])
  }
 }
 points.push(line[line.length-1])
 return points
}
const cache=new WeakMap()
function prepare(axes,bridges){
 const fixed=cache.get(axes)
 if(fixed&&fixed.bridges===bridges&&fixed.size===(bridges?.length||0))return fixed.paths
 // Les tabliers et leurs rampes ont leur propre volume. N'effacer que la
 // portion parallèle à la même voie, jamais la voie voisine d'un pont.
 const spans=(bridges||[]).flatMap(r=>r.xy.slice(1).map(([x,y],i)=>{
  const [a,b]=r.xy[i],u=x-a,v=y-b,L=Math.hypot(u,v)||1
  return {a,b,u:u/L,v:v/L,L}
 }))
 const paths=[],fixes=new Set()
 for(const a of axes)if(a.length){fixes.add(a[0].join(','));fixes.add(a[a.length-1].join(','))}
 for(let id=0;id<axes.length;id++){
  const line=axes[id],central=sections[id]?.[1]==='APS'
  let group=[]
  function finish(){
   if(group.length>1){
    group=courbeRail(group,fixes)
    const p=new Path2D(),rails=new Path2D(),gorges=new Path2D()
    const X=group.map(q=>q[0]),Y=group.map(q=>q[1])
    p.moveTo(...group[0]);for(let i=1;i<group.length;i++)p.lineTo(...group[i])
    files(group,rails,gorges)
    paths.push({p,rails,gorges,central,l:Math.min(...X),r:Math.max(...X),t:Math.min(...Y),b:Math.max(...Y)})
   }
   group=[]
  }
  for(let j=1;j<line.length;j++){
   const [x,y]=line[j-1],u=line[j][0]-x,v=line[j][1]-y,L=Math.hypot(u,v)
   if(!L)continue
   const clips=[]
   for(const s of spans){
    const tx=s.a-x,ty=s.b-y
    if(Math.abs(tx)>L+s.L+1||Math.abs(ty)>L+s.L+1||Math.abs(s.u*u+s.v*v)<L*.975)continue
    if(Math.abs(tx*v-ty*u)>L*.17)continue
    const a=(tx*u+ty*v)/(L*L),b=a+(s.u*u+s.v*v)*s.L/(L*L)
    if(Math.max(a,b)>0&&Math.min(a,b)<1)clips.push([Math.min(a,b),Math.max(a,b)])
   }
   let start=0
   function piece(end){
    if(end-start<.025/L)return
    if(!group.length)group.push(start===0?line[j-1]:[x+start*u,y+start*v])
    group.push(end===1?line[j]:[x+end*u,y+end*v])
   }
   for(const [a,b] of clips.sort((a,b)=>a[0]-b[0])){
    if(b<=start)continue
    piece(a);finish();start=b
   }
   piece(1)
  }
  finish()
 }
 cache.set(axes,{paths,bridges,size:bridges?.length||0});return paths
}
export function voies(m,sim,radius,volume){
 const {c,s,X,Y,layers:L}=m
 if(!sim?.rails?.length)return false
 const paths=prepare(sim.rails,volume?m.roads?.tram:null)
 const visible=paths.filter(o=>o.l<X+radius&&o.r>X-radius&&o.t<Y+radius&&o.b>Y-radius)
 if(!L.photo&&!L.groundPhoto&&!L.recorded)solsTram(m,radius,visible)
 c.save();c.lineCap='round';c.lineJoin='round';c.setLineDash([])
 const ink=(path,width,color)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(path)}
 for(const {p,central} of visible)if(central){
  ink(p,Math.max(profil.central,.85/s),'#404549')
  if(s>3){c.setLineDash([8,3]);ink(p,.13,'#c7c4ae');c.setLineDash([])}
 }
 if(s>=4)for(const {rails} of visible)ink(rails,.246,'#605e5466')
 for(const {rails} of visible)ink(rails,Math.max(.161,.89/s),'#404951')
 if(s>=4)for(const {rails,gorges} of visible){
  ink(rails,profil.tete,'#d7dcde')
  if(s>=7)ink(gorges,profil.gorge,'#303a3d')
 }
 c.restore()
 return true
}
