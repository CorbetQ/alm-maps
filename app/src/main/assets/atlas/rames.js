import {cotePortes} from './cote-portes.js'
import {archet} from './tram-contact.js'
import {profil} from './tram-profil.js'
// Rames de la promenade. Les cinq caisses reprennent l'empattement de
// citadis.js (vue aérienne) et les positions du simulateur de réseau.
const stations=[-16.2,-9.6,-2.75,2.75,9.6,16.2]
const arc=[0xe04447,0xf49324,0xf5cd36,0x73b853,0x29a1ab,0x4065bc,0x713b8b]
const lines={A:0xa8123b,B:0x00569d,C:0x007b57}
const glass=0x172b3b,skirt=0x293946,roof=0xf5f8f6
const fronts={
 A:[[0,0,0,4],[2,0,2,4],[0,2,2,2],[0,4,2,4]],
 B:[[0,0,0,4],[2,0,2,4],[0,2,2,2],[0,4,2,4],[0,0,2,0]],
 C:[[0,0,0,4],[0,4,2,4],[0,0,2,0]]
}
function section(z,t,A,B,j,near,medium,cote){
 const park=t.status==='depot',modern=t.model?.includes('305')
 const first=j===0,last=j===4,end=first||last
 const H=modern?3.29:3.22,L=Math.hypot(B.x-A.x,B.y-A.y)
 if(L<.1)return
 const dx=(B.x-A.x)/L,dy=(B.y-A.y)/L
 const l=first?.56:0,r=last?L-.56:L
 const p=(u,v,h)=>{
  const f=u/L
  // A shared normal on the two ends of each articulation closes the gap
  // on the outside of tight bends, without shearing every window.
  const k=u<.3?A:u>L-.3?B:null
  return [A.x+u*dx-v*(k?k.sn:dy),A.y+u*dy+v*(k?k.cs:dx),A.z+(B.z-A.z)*f+h]
 }
 const quad=(k,a,b,c,d)=>z.quad(p(...a),p(...b),p(...c),p(...d),k)
 const top=(a,b,w,h,k)=>quad(k,[a,-w,h],[b,-w,h],[b,w,h],[a,w,h])
 const stripe=l+(r-l)*.29
 top(l,r,1.2,H,roof)
 if(medium){
  top(l+.21,r-.28,.78,H+.037,0x9eafb6)
  top(l+.42,r-.42,.63,H+.06,0xc1cccd)
  if(near)for(let u=l+.6;u<l+1.6;u+=.18)top(u,u+.08,.51,H+.07,0x687a80)
 }
 for(const s of [-1,1]){
  const side=(a,b,h,k,c,off=0)=>{
   const w=s*(1.2+off)
   quad(c,[a,w,h],[b,w,h],[b,w,k],[a,w,k])
  }
  side(l,r,.075,.42,skirt)
  side(l,r,.42,H,s===1?0xe6edef:0xccd9de)
  side(l+.045,r-.045,1.06,2.77,glass,.011)
  const n=end?3:4,step=(r-l)/n
  if(medium){
   for(let i=0;i<n;i++){
    const a=l+i*step,b=a+step
    const door=j!==2&&(i===1||i===3)
    if(door){
     const margin=end&&!modern?.48:.12
     side(a+margin,b-margin,.27,2.76,glass,.021)
     side(a+margin+.08,b-margin-.08,.84,2.59,park?0x263542:0x405361,.034)
     if(near){
      if(!end||modern)side(a+step*.48,a+step*.52,.31,2.64,glass,.045)
      side(a+margin,b-margin,.27,.325,cote===s?0x59fc9f:0xf2da77,.041)
      side(b-margin-.105,b-margin-.04,1.08,1.18,cote===s?0x59fc9f:0x91a3aa,.044)
     }
    }else{
     side(a+.086,b-.086,1.24,2.6,park?0x2d3942:i===0?0x516979:0x475c6d,.022)
     if(near)side(a+.096,b-.094,2.44,2.53,0x8caab6,.034)
    }
   }
  }else side(l+.18,r-.18,1.26,2.6,park?0x2e414e:0x516979,.03)
  if(near||medium&&end){
   for(let i=0;i<arc.length;i++){
    const a=stripe+.195*i
    side(a,a+.196,.43,1.06,arc[i],.055)
    if(near)side(a,a+.196,2.77,H,arc[i],.03)
   }
  }
  if(!last)side(L-.175,L,.32,H,0x3e4e58,.061)
  if(near&&!last)for(let k=0;k<4;k++)side(L-.17+k*.043,L-.15+k*.043,.34,H-.06,0x708087,.068)
  if(!first)side(0,.175,.32,H,0x3e4e58,.061)
 }
 if(!first)top(0,.18,1.2,H+.019,0x36434d)
 if(!last)top(L-.18,L,1.2,H+.019,0x36434d)
 if(end){
  const u=first?l:r,d=first?-1:1,b=first?0:L
  const sideShade=modern?0x304758:0xd9e4e6
  for(const s of [-1,1]){
   quad(0xe4eeed,[u,s*1.2,.36],[b,s*.86,.51],[b,s*.86,1.1],[u,s*1.2,1.06])
   quad(sideShade,[u,s*1.2,1.06],[b,s*.86,1.1],[u,s*1.04,H],[u,s*1.2,H])
  }
  quad(0xecf4f3,[b,-.86,.51],[b,.86,.51],[b,.86,1.1],[b,-.86,1.1])
  quad(glass,[b,-.86,1.1],[b,.86,1.1],[u,1.04,H],[u,-1.04,H])
  const nose=(v,h,off=.025)=>p(b-d*(h-1.1)*.56/(H-1.1)+d*off,v,h)
  z.quad(nose(-.742,1.36),nose(.742,1.36),nose(.857,2.63),nose(-.857,2.63),park?0x33444f:0x526d7d)
  if(!park)for(const v of [-.61,.61]){
   const head=b+d*.022
   quad(last?0xfffcd3:0xf04139,[head,v-.133,.747],[head,v+.133,.747],[head,v+.133,.874],[head,v-.133,.874])
  }
  if(!park&&medium&&lines[t.line]){
   const led=(x,y)=>nose(d*x,y,.056)
   z.quad(led(-.68,2.72),led(-.32,2.72),led(-.32,3.10),led(-.68,3.10),lines[t.line])
   if(near)for(const [x,y,X,Y]of fronts[t.line]){
    const x0=-.578+x*.077,y0=2.803+y*.053,x1=-.548+X*.077,y1=2.833+Y*.053
    z.quad(nose(d*x0,y0,.074),nose(d*x1,y0,.074),nose(d*x1,y1,.074),nose(d*x0,y1,.074),0xfff7ce)
   }
   z.quad(led(-.19,2.86),led(.53,2.86),led(.53,2.94),led(-.19,2.94),0xffbc53)
  }
 }
 if(j===2&&!park){
  const [x,y,floor]=p(2.6,0,0)
  const q=archet(x,y,dx,dy,floor-.045,z.level,z.F?.street?.equipment)
  const contact=v=>[q.x-v*dy,q.y+v*dx,q.z]
  for(const v of [-.25,.25]){
   const elbow=p(4.38-.38*q.factor,v,H+.18+.79*q.factor)
   z.bar(p(2,v,H+.08),elbow,.042,skirt,4)
   z.bar(elbow,contact(v),.042,skirt,4)
  }
  z.bar(contact(-.93),contact(.93),.053,0x273546,4)
 }
}
export function rames(z,trains){
 if(!trains?.length)return
 const sample=z.sample||z.m?.transit?.sim?.sample
 for(const t of trains){
  const dist=Math.hypot(t.x-z.x,t.y-z.y)
  if(!(dist<=111))continue
  // Roues au droit de leur propre abscisse, y compris dans une courbe.
  if(dist<45)for(const centre of [-12.9,0,12.9])for(const offset of [-.79,.79]){
   const u=centre+offset,a=sample?sample(t,u):{x:t.x+u*Math.cos(t.angle),y:t.y+u*Math.sin(t.angle),angle:t.angle}
   const x=a.x,y=a.y,dx=Math.cos(a.angle),dy=Math.sin(a.angle)
   const wheel=v=>[x-v*dy,y+v*dx,z.level(x-v*dy,y+v*dx)+.23]
   z.bar(wheel(-profil.axe),wheel(profil.axe),.074,skirt,6)
   for(const v of [-profil.axe,profil.axe])z.bar(wheel(v-.052),wheel(v+.052),.23,0x424c50,12)
  }
  const pts=stations.map(u=>{
   const a=sample?sample(t,u):{x:t.x+u*Math.cos(t.angle),y:t.y+u*Math.sin(t.angle),angle:t.angle}
   return {x:a.x,y:a.y,z:z.level(a.x,a.y)+.045,sn:Math.sin(a.angle),cs:Math.cos(a.angle)}
  })
  if(t.status!=='depot'){
   const f=pts[4]
   if(!z.beam||Math.hypot(f.x-z.x,f.y-z.y)<Math.hypot(z.beam[0],z.beam[1]))z.beam=[f.x-z.x,f.y-z.y,f.cs,f.sn]
  }
  const cote=cotePortes(t)
  for(let i=0;i<5;i++)section(z,t,pts[i],pts[i+1],i,dist<42,dist<76,cote)
 }
}
