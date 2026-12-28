import {bitume,dalleRoutiere,plaqueTablier} from './enrobe.js'
import {galeries,encadrement,gabarit,famille,commun} from './galeries.js'
import {profilUtile,appuisLibres,preparerOuvrages,liaison,couleurPont,marquesPont,riveLibre,finitions,bouche,retourSol} from './raccords-ouvrages.js'
import {passerelleDelibes,palierDelibes} from './parcs-releves.js'
import {profil as profilTram,apsPont} from './tram-profil.js'
// Ouvrages en promenade. Les profils sont en mètres NGF, les sommets en
// coordonnées locales de la scène. Deux sols indépendants au franchissement.
import {color,clamp} from './formes.js'
const steel=0x465864,rim=0xdce3da,concrete=0xc4bda9,stone=0xe6d7b8,shadow=0x61717a
const lerp=(a,b,t)=>a+(b-a)*t
const xyz=(p,d=0,h=0,l=0)=>[p.x-p.v*d+p.u*(l+d*p.k),p.y+p.u*d+p.v*(l+d*p.k),p.z+h]
import {pieceLibre,zebrasPonts} from './carrefours-ponts.js'
function tween(a,b,t){
 const q={}
 for(const k of ['x','y','u','v','w','z','s','f','k'])q[k]=lerp(a[k],b[k],t)
 return q
}
function pos(line,s){
 let i=1
 while(i<line.length-1&&line[i].s<s)i++
 const a=line[i-1],b=line[i]
 return tween(a,b,clamp((s-a.s)/(b.s-a.s||1),0,1))
}
function profile(r,z,ground){
 const xy=r.xy,line=[]
 let s=0
 for(let i=0;i<xy.length;i++){
  const [x,y]=xy[i],[a,b]=xy[Math.max(0,i-1)],[c,d]=xy[Math.min(xy.length-1,i+1)]
  const prev=Math.hypot(x-a,y-b),next=Math.hypot(c-x,d-y)
  const u=(x-a)/(prev||1)+(c-x)/(next||1),v=(y-b)/(prev||1)+(d-y)/(next||1),n=Math.hypot(u,v)||1
  const w=(r.widths?.[i]||r.w)*.5,f=r.blend?.[i]||0
  const sol=ground(x,y),height=retourSol(r,i,lerp(r.z[i]-z.origin,sol,r.graded?0:f),sol)
  const [dx,dy]=i===0&&r.axis?r.axis:i===xy.length-1&&r.lastAxis?r.lastAxis:[u/n,v/n]
  line.push({x,y,z:height,u:dx,v:dy,w,s:s+=prev,f,k:r.skew?.[i]||0})
 }
 return line
}
const key=(x,y)=>(x>>4)*65536+(y>>4)
function index(sectors,a,b,r){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
 if(len<.001)return
 const g={a,b,r,len,u:dx/len,v:dy/len},e=Math.max(a.w,b.w)*(1+Math.max(Math.abs(a.k),Math.abs(b.k)))+7
 for(let i=Math.floor((Math.min(a.x,b.x)-e)/16);i<=Math.floor((Math.max(a.x,b.x)+e)/16);i++)
  for(let j=Math.floor((Math.min(a.y,b.y)-e)/16);j<=Math.floor((Math.max(a.y,b.y)+e)/16);j++){
   const k=i*65536+j
   if(!sectors.has(k))sectors.set(k,[])
   sectors.get(k).push(g)
  }
}
// Return the upper surface and a separate terrain cap. Carving an approach
// across both roads at once would raise the underpass to deck height.
function lookup(sectors,x,y,pad=0,rail=false){
 const group=sectors.get(key(Math.floor(x),Math.floor(y)))
 if(!group)return null
 let top=-Infinity,cap=Infinity,cut=0,at,nearest=Infinity,skirt=null,dmin=Infinity
 for(const {a,b,r,u,v,len} of group){
  if(rail&&!r.rail)continue
  const X=x-a.x,Y=y-a.y,off=Y*u-X*v,T=X*u+Y*v-off*lerp(a.k,b.k,clamp((X*u+Y*v)/len,0,1)),t=clamp(T/len,0,1),offset=Math.abs(off)-lerp(a.w,b.w,t)
  const d=Math.max(offset,-T,T-len)
  if(d>Math.max(3,pad))continue
  const z=lerp(a.z,b.z,t)
  if(r.kind==='apron'){
   if(d<dmin){
    dmin=d
    skirt={z,f:lerp(a.f,b.f,t),d}
   }
  }else if(d<1.6){
   cap=Math.min(cap,z-.28)
   cut=Math.max(cut,clamp((1.6-d)/1.25,0,1))
  }
  if(d>pad+.05)continue
  const h=z+(r.kind==='deck'?-.12:r.rail?.086:.028)
  const delta=off*off+(T-t*len)**2
  if(at===r?delta<nearest:h>top){top=h;at=r;nearest=delta}
 }
 return at||cut||skirt?{top,cap,cut,at,skirt}:null
}
function submerged(z,x,y){
 for(const f of z.F.water||[]){
  if(f.b&&(x<f.b[0]||x>f.b[2]||y<f.b[1]||y>f.b[3]))continue
  let k=false
  for(const p of f.lines||[])for(let i=0,j=p.length-1;i<p.length;j=i++){
   const a=p[i],b=p[j]
   if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)k=!k
  }
  if(k)return true
 }
 return false
}
export function travees(z){
 const ground=z.level,sectors=new Map(),rows=[]
 const ouvrages=z.F.highways.model
 if(ouvrages.some(r=>(r.kind==='bridge'||r.kind==='apron'||r.kind==='deck')&&!liaison(r)))preparerOuvrages(ouvrages)
 const sousSol=galeries(z,ouvrages,profile,ground)
 for(const r of ouvrages)if(r.kind==='covered'&&r.z){
  const line=profile(r,z,ground),h=r.k>=6?5.25:4.2
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i]
   if(!z.close(a.x,a.y,z.R+24))continue
   slab(z,a,b,-a.w,a.w,h,rim,-b.w,b.w)
   slab(z,a,b,-a.w,a.w,h-.31,steel,-b.w,b.w)
   for(const d of [-1,1])face(z,a,b,a.w*d,b.w*d,h-.31,h,steel)
  }
  for(const p of [line[0],line.at(-1)])if(z.close(p.x,p.y,z.R+24))
   for(const d of [-1,1])z.box(...xyz(p,d*p.w),.26,.26,h,0x657980,Math.atan2(p.v,p.u))
 }
 for(const r of ouvrages)if(r.kind==='tunnel'&&r.z){
  for(const [i,d,on]of [[0,-1,r.start],[r.xy.length-1,1,r.end]]){
   const [x,y]=r.xy[i]
   if(!on||!z.close(x,y,z.R+14))continue
   const p=profile(r,z,ground)[i]
   entreeTunnel(z,p,d,r)
  }
 }
 for(const r of z.F.highways.model){
  if(!['bridge','deck','apron'].includes(r.kind)||!r.z||r.xy.length<2)continue
  if(!r.xy.some(([x,y])=>z.close(x,y,z.R+72)))continue
  if(r.doublon)continue
  const line=profilUtile(r,profile(r,z,ground),h=>h-z.origin),pieces=[]
  if(passerelleDelibes(r)&&r.id===976307934){
   const [a,b]=palierDelibes(z.origin)
   index(sectors,a,b,r)
  }
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i]
   if(b.s-a.s<.001||!pieceLibre(r,a,b)||!z.close(a.x,a.y,z.R+54)&&!z.close(b.x,b.y,z.R+54))continue
   index(sectors,a,b,r)
   pieces.push([a,b])
  }
  if(pieces.length)rows.push({r,line,pieces,len:line.at(-1).s})
 }
 if(!rows.length&&!sousSol)return
 const lower=(x,y)=>{
  const raw=ground(x,y),q=lookup(sectors,x,y)
  if(!q)return raw
  let h=raw
  if(q.skirt){
   const {d,z,f}=q.skirt
   h=lerp(h,z-.14+.065*f,clamp((3-d)/2.75,0,1))
  }
  if(q.cut)h=Math.min(h,lerp(h,q.cap,q.cut))
  // Upper and lower tracks at Angers Saint-Laud.
  if(q.at&&q.at.kind!=='apron'&&x> -50&&x<81&&y+x*.129>595&&y+x*.129<633)h=Math.min(h,39.94-z.origin)
  return h
 }
 const groundZ=(x,y)=>{
  // Prolonger la découpe d’une diagonale de maille sous la paroi.
  const raw=lower(x,y)+z.grade(x,y),q=sousSol?.(x,y,1.7)
  return q?lerp(raw,q.z-(q.tube?.2:0),q.f):raw
 }
 // A previous altitude keeps the camera under the bridge when walking
 // through it, and over the bridge when entering via its access ramp.
 z.crossing=(x,y,prev)=>{
  const q=lookup(sectors,x,y),t=sousSol?.(x,y)
  if(t?.tube){
   const low=t.z,high=Math.max(ground(x,y),low+t.h+.4)
   const under=Number.isFinite(prev)&&Math.abs(low-prev)<Math.abs(high-prev)
   return {h:under?low:high,low,high,choice:true,under}
  }
  if(t&&t.f&&!q?.at)return {h:lerp(lower(x,y),t.z,t.f)}
  const low=lower(x,y),high=q?.top??-Infinity
  if(high<=low)return {h:low}
  const choice=high-low>3.32&&!submerged(z,x,y)&&q.at.kind!=='apron'
  const under=choice&&Number.isFinite(prev)&&Math.abs(low-prev)<Math.abs(high-prev)
  return {h:under?low:high,choice,under,low,high}
 }
 z.floor=(x,y,h)=>z.crossing(x,y,h).h
 const drawn=(x,y)=>{
  const q=sousSol?.(x,y)
  const sol=q?.tube?Math.max(q.z+q.h+.4,ground(x,y)):q?lerp(lower(x,y),q.z,q.f):lower(x,y)
  return Math.max(sol,lookup(sectors,x,y)?.top??-Infinity)
 }
 z.bridgePlan=c=>{
  c.save()
  for(const row of rows)for(const [a,b] of row.pieces){
   const {r}=row
   c.fillStyle=r.kind==='deck'?'#d2c8b4':r.rail?'#948779':r.k<3?'#d2c2aa':'#728697'
   c.beginPath()
   for(const [x,y] of [xyz(a,-a.w),xyz(b,-b.w),xyz(b,b.w),xyz(a,a.w)])c.lineTo(x,y)
   c.closePath();c.fill()
  }
  c.restore()
 }
 z.bed=lower
 z.terrain=groundZ
 z.deck=drawn
 z.trackLevel=(x,y)=>Math.max(lower(x,y),lookup(sectors,x,y,1.22,true)?.top??-Infinity)
 // Separate local texture shadows so the same contact patch is visible
 // both in the close texture and beyond the first 24 metres.
 for(const row of rows)if(row.r.kind==='deck'||row.r.kind==='bridge'&&!row.r.shared){
  const paths=[]
  for(const [a,b] of row.pieces){
   const lit=p=>clamp((p.z-lower(p.x,p.y))*.34,.08,4.2)
   paths.push([xyz(a,-a.w),xyz(b,-b.w),xyz(b,b.w),xyz(a,a.w)].map(([x,y],i)=>{
    const d=lit(i===0||i===3?a:b)
    return [x+d,y+d*.61]
   }))
  }
  for(const c of [z.ctx,z.nearby]){
   c.save();c.fillStyle='rgba(37,43,59,.22)';c.beginPath()
   for(const p of paths){
    c.moveTo(...p[0]);for(let i=1;i<4;i++)c.lineTo(...p[i])
    c.closePath()
   }
   c.fill();c.restore()
  }
  if(!passerelleDelibes(row.r))supports(z,row)
 }
 for(const row of rows)if(row.r.kind!=='deck'&&!passerelleDelibes(row.r))pavement(z,row)
 finitions(rows,'rue',(...args)=>z.quad(...args))
 if(!z.m.layers.recorded)zebrasPonts(rows,(...args)=>z.quad(...args))
 if(z.close(1386,-2341,225)){
  divider(z,rows,565956786,565956785,true)
  divider(z,rows,565956787,565956789,false)
 }
}
function slab(z,a,b,u,v,t,k,w=u,r=v){
 z.quad(xyz(a,u,t),xyz(b,w,t),xyz(b,r,t),xyz(a,v,t),k)
}
function face(z,a,b,u,v,h,t,k){
 z.quad(xyz(a,u,h),xyz(b,v,h),xyz(b,v,t),xyz(a,u,t),k)
}
function supports(z,{r,line,pieces,len}){
 const historic=r.structure==='masonry'||[629103056,729585239].includes(r.id)
 const deep=historic?.92:r.w<4?.45:r.w<9?.77:1.04
 const viaduct=r.id===745958113,blue=r.id===745958130,grey=r.id===629288328,river=r.id===629274949
 const fill=viaduct?0x9a9587:historic?0xc2a287:concrete,cap=historic?stone:rim
 const girder=blue?0x293f65:river?0x424e54:grey?0x9aa3a7:0x687883
 const piers=appuisLibres(r,len)
 const block=(p,d,base,l,w,h,k)=>z.box(...xyz(p,d,base),l,w,h,k,Math.atan2(p.v,p.u))
 for(const s of piers){
  const p=pos(line,s),w=p.w
  if(!z.close(p.x,p.y,z.R+35))continue
  const bottom=Math.min(-2,z.bed(p.x,p.y)-p.z-3)
  const t=viaduct?.85:grey?.91:clamp(w*.17,.65,1.67)
  if(historic){
   block(p,0,bottom,t*2,w*2+.16,-deep-bottom,fill)
   if(viaduct){
    const spring=-6.12
    block(p,0,spring-.18,t*2+.21,w*2+.45,.29,0xbfb8ab)
    block(p,0,spring-.24,t*2+.14,w*2+.32,.07,0x6d6c65)
    const foot=Math.min(spring-.61,z.bed(p.x,p.y)-p.z+.28)
    block(p,0,bottom,t*2+.15,w*2+.28,foot-bottom,0x787970)
    const skin=texture(z,'stone')
    if(skin)for(const d of [-1,1])for(const side of [-1,1]){
     const u=d*(w+.084),v=side*(t+.004)
     z.quad(xyz(p,u,-deep,-t),xyz(p,u,-deep,t),xyz(p,u,foot,t),xyz(p,u,foot,-t),color(fill),skin)
     z.quad(xyz(p,-w,foot,v),xyz(p,w,foot,v),xyz(p,w,spring,v),xyz(p,-w,spring,v),color(fill,.9),skin)
    }
    for(const d of [-1,1])for(const side of [-1,1])for(let h=foot;h<spring-.52;h+=.46)
     z.box(...xyz(p,d*w,h,side*(t-.135)),.30,.23,.404,0xb4ad9c,Math.atan2(p.v,p.u))
   }else block(p,0,bottom,t*2+.3,w*2+.85,Math.max(.35,-3.3-bottom),0x997662)
  }else{
   const row=grey?[-.71,-.24,.24,.71]:river||w<=6?[0]:[-.49,.49]
   const skew=Math.atan(p.k)
   for(const off of row){
    const d=w*off
    const width=river?w*.72:t*1.89
    z.box(...xyz(p,d,bottom),t*1.36,width,-deep-bottom-.44,0xaeb5ab,Math.atan2(p.v,p.u)-skew)
    z.box(...xyz(p,d,-deep-1.11),t*1.51,width+.3,.56,0x939d9d,Math.atan2(p.v,p.u)-skew)
   }
   z.box(...xyz(p,0,-deep-.87),t*1.92,w*1.77/Math.cos(skew),.9,0xaab3b0,Math.atan2(p.v,p.u)-skew)
  }
 }
 for(const [a,b] of pieces){
  slab(z,a,b,-a.w,a.w,-deep,0x63717a,-b.w,b.w)
  slab(z,a,b,-a.w,a.w,-.12,cap,-b.w,b.w)
  for(const side of [-1,1]){
   const u=side*a.w,v=side*b.w
   face(z,a,b,u,v,-deep,-.12,color(fill,side<0?.93:.83))
   face(z,a,b,u+side*.01,v+side*.01,-.32,-.21,steel)
   if(blue||grey||river){
    face(z,a,b,u+side*.015,v+side*.015,-deep,-.35,girder)
    face(z,a,b,u+side*.022,v+side*.022,-.45,.14,rim)
   }
   if(r.kind!=='deck'&&(side===1?r.edgeR:r.edgeL)===false)continue
   edge(z,a,b,side,historic,r)
  }
  if(!historic&&r.w>4&&z.close(a.x,a.y,83)){
   const n=grey?17:Math.max(2,Math.min(9,Math.ceil(r.w/3.3)))
   for(let j=0;j<n;j++){
    const t=(j+.5)/n*1.65-.825
    const u=a.w*t,v=b.w*t
    for(const d of [-.16,.16])face(z,a,b,u+d,v+d,-deep-.33,-deep,color(girder,d<0?.96:.81))
    slab(z,a,b,u-.22,u+.22,-deep-.33,color(girder,.84),v-.22,v+.22)
   }
  }
 }
 for(const [p,base,f] of [[line[0],r.start,-1],[line.at(-1),r.end,1]]){
  if(!base||!z.close(p.x,p.y,z.R+35))continue
  const h=Math.min(-deep-.58,z.bed(p.x,p.y)-p.z-1.6)
  const skew=Math.atan(p.k),theta=Math.atan2(p.v,p.u)-skew
  const height=Math.min(h,z.bed(...xyz(p,-p.w))-p.z-1.6,z.bed(...xyz(p,p.w))-p.z-1.6)
  z.box(...xyz(p,0,height),.71,(p.w*2-.08)/Math.cos(skew),-.13-height,fill,theta)
  z.box(...xyz(p,0,-deep-.47),.92,(p.w*2+.16)/Math.cos(skew),.32,0x959b91,theta)
  if(blue||grey)for(let j=height;j< -deep-1.7;j+=1.36){
   for(let i=-p.w+1;i<p.w-.8;i+=2.1){
    const q=xyz(p,i,j,-f*.39/Math.cos(skew))
    z.box(...q,.1,2.06/Math.cos(skew),1.32,0xb0b3ac,theta)
   }
  }
  for(const d of [-1,1]){
   const q=xyz(p,d*(p.w-.16),h,f*1.07)
   z.box(...q,2.13,.32,-.16-h,fill,Math.atan2(p.v,p.u))
  }
 }
 special(z,r,line,len,piers,deep,historic)
}
function edge(z,a,b,d,stoneWall,r){
 if(!riveLibre(r,d,(a.s+b.s)*.5))return
 const u=d*(a.w-.115),v=d*(b.w-.115)
 const near=z.close(a.x,a.y,77),h=stoneWall?.88:.13
 const metal=r.id===629275889?0x316080:r.id===745899108||r.id===745899109?0x934335:steel
 const river=r.id===629274949,blue=r.id===745958130,grey=r.id===629288328
 if(blue||grey&&d===-1||river){
  const high=river?2.45:1.96
  face(z,a,b,u,v,-.13,.53,0xbabeba)
  slab(z,a,b,u-.16,u+.16,.53,rim,v-.16,v+.16)
  z.pane(xyz(a,u,.53),xyz(b,v,.53),xyz(b,v,high),xyz(a,u,high),river?0x719480:0x819cae,grey?.75:.39)
  for(const f of [.55,high])z.bar(xyz(a,u,f),xyz(b,v,f),.089,steel,4)
  for(let f=.86;f<high-.06;f+=river?.24:.51)z.bar(xyz(a,u,f),xyz(b,v,f),.019,shadow,4)
  for(let s=Math.ceil(a.s/2.5)*2.5;s<b.s;s+=2.5){
   const p=tween(a,b,(s-a.s)/(b.s-a.s)),k=d*(p.w-.115)
   z.bar(xyz(p,k,.47),xyz(p,k,high),.086,steel,4)
  }
  return
 }
 face(z,a,b,d*a.w,d*b.w,-.12,h,stoneWall?0xccb59b:0xb8b8ac)
 face(z,a,b,u-d*.16,v-d*.16,-.12,h,stoneWall?0xd4bea8:0x9ca6a2)
 slab(z,a,b,u-d*.16,d*a.w,h,stoneWall?stone:rim,v-d*.16,d*b.w)
 if(stoneWall){
  face(z,a,b,u-d*.175,v-d*.175,.62,.7,0xab8b6a)
  z.bar(xyz(a,u,.96),xyz(b,v,.96),.046,steel,5)
 }else{
  z.bar(xyz(a,u,1.12),xyz(b,v,1.12),.065,metal,6)
  z.bar(xyz(a,u,1.168),xyz(b,v,1.168),.022,rim,4)
  for(const f of [.28,.71])z.bar(xyz(a,u,f),xyz(b,v,f),.033,shadow,4)
 }
 const step=stoneWall?2.36:2.08
 for(let s=Math.ceil(a.s/step)*step;s<b.s;s+=step){
  const p=tween(a,b,(s-a.s)/(b.s-a.s)),k=d*(p.w-.115)
  z.bar(xyz(p,k,h),xyz(p,k,stoneWall?.98:1.11),.056,metal,4)
 }
 if(!stoneWall&&r.k>=6){
  face(z,a,b,u,v,.46,.74,0x899aa1)
  slab(z,a,b,u-.08,u+.08,.73,rim,v-.08,v+.08)
 }else if(!stoneWall&&near){
  for(let s=Math.ceil(a.s/.26)*.26;s<b.s;s+=.26){
   const p=tween(a,b,(s-a.s)/(b.s-a.s)),k=d*(p.w-.115)
   z.bar(xyz(p,k,.24),xyz(p,k,1.12),.015,shadow,3)
  }
 }
}
function special(z,r,line,len,piers,deep,historic){
 if((historic||r.structure==='arch'&&!r.arch)&&piers.length){
  const spans=[0,...piers,len],high=r.id===745958113
  for(let i=1;i<spans.length;i++){
   const from=spans[i-1],w=spans[i]-from
   if(w<3)continue
   const c=pos(line,from+w*.5)
   if(!z.close(c.x,c.y,z.R+w*.5+15))continue
   const rise=clamp(Math.min(w*(high?.426:.235),c.z-z.bed(c.x,c.y)-1.5),.4,high?5.4:4.2)
   const crown=-deep-.15,depth=high?.64:.42
   const inset=high?.84:0
   const curve=t=>[pos(line,from+inset+(w-2*inset)*(.5-.5*Math.cos(t*Math.PI))),crown-rise*(1-Math.sin(t*Math.PI))]
   for(let j=0;j<25;j++){
    const [a,y]=curve(j/25),[b,h]=curve((j+1)/25)
    z.quad(xyz(a,-a.w,y),xyz(a,a.w,y),xyz(b,b.w,h),xyz(b,-b.w,h),color(0x7d7772,.75+.09*Math.sin(j/25*Math.PI)))
    for(const d of [-1,1]){
     const u=d*a.w,v=d*b.w
     z.quad(xyz(a,u,y),xyz(b,v,h),xyz(b,v,-deep+.03),xyz(a,u,-deep+.03),high?0x9c988c:0xc2aa8d)
     const A=xyz(a,u+.026*d,y),B=xyz(b,v+.026*d,h)
     const dx=B[0]-A[0],dy=B[1]-A[1],t=Math.atan2(h-y,Math.hypot(dx,dy))
     const p=xyz(a,u+.026*d,y+depth*Math.cos(t),-depth*Math.sin(t)),q=xyz(b,v+.026*d,h+depth*Math.cos(t),-depth*Math.sin(t))
     z.quad(A,B,q,p,j%3===0?0xc6bbaa:0xd9d3c5)
    }
   }
  }
 }
 if(r.structure==='truss'||r.id===745982190){
  const high=r.id===629107579?4.8:5.4,n=Math.max(2,Math.round(len/5.5))
  for(let i=0;i<n;i++){
   const a=pos(line,len*i/n),b=pos(line,len*(i+1)/n)
   if(!z.close(a.x,a.y,z.R+25))continue
   const rust=r.id===454902294,paint=r.id===1134528572?0x657657:r.id===745982190?0xd4d7cf:null
   if(rust||r.id===747915877){
    z.bar(xyz(a,-a.w+.13,high),xyz(a,a.w-.13,high),.14,rust?0x805945:0x51656c,4)
    for(const d of [-1,1])z.bar(xyz(a,d*(a.w-.13),high),xyz(b,-d*(b.w-.13),high),.073,rust?0x885742:0x51656c,4)
   }
   for(const d of [-1,1]){
    const u=d*(a.w-.13),v=d*(b.w-.13)
    z.bar(xyz(a,u,high),xyz(b,v,high),.246,rust?0x7d4d3e:paint||0x597474,4)
    z.bar(xyz(a,u,0),xyz(a,u,high),.151,rust?0x835544:paint||0x577675,4)
    z.bar(xyz(a,u,i%2?.1:high),xyz(b,v,i%2?high:.1),.177,rust?0x885747:paint||0x465f63,4)
    z.bar(xyz(a,u-d*.08,high+.11),xyz(b,v-d*.08,high+.11),.067,rust?0xa57452:0x99acaa,4)
   }
  }
 }
 if(r.structure==='suspension'&&piers.length===2){
  const top=14.85,w=r.w*.49,[u,v]=piers
  for(const s of piers){
   const p=pos(line,s),ang=Math.atan2(p.v,p.u)
   for(const d of [-w,w]){
    z.box(...xyz(p,d,-1),1.12,.92,top+1.3,0xd4cabe,ang)
    z.box(...xyz(p,d,top-.12),1.36,1.14,.47,0xf4f1de,ang)
   }
   z.box(...xyz(p,0,top-1.6),.85,w*2,.95,0xb4aea4,ang)
  }
  const cable=s=>s<u?top*s/u:s>v?top*(len-s)/(len-v):top-12.65*(1-((s-u)/(v-u)*2-1)**2)
  for(const d of [-w,w])for(let s=0;s<len;s+=3){
   const a=pos(line,s),b=pos(line,s+3)
   z.bar(xyz(a,d,cable(a.s)),xyz(b,d,cable(b.s)),.145,steel,6)
   if(cable(a.s)>.8)z.bar(xyz(a,d,.42),xyz(a,d,cable(a.s)),.053,steel,5)
  }
 }
 if(r.arch?.length>1){
  const path=profile({xy:r.arch,z:r.arch.map(p=>p[2]),w:1.9},z,z.bed)
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i]
   if(!z.close(a.x,a.y,z.R+35))continue
   for(const d of [-.95,.95])face(z,a,b,d,d,-1.34,0,0xc0ccd0)
   slab(z,a,b,-.95,.95,0,0xfffdf5);slab(z,a,b,-.95,.95,-1.34,0x9aadb8)
   for(let s=Math.ceil(a.s/6)*6;s<b.s;s+=6){
    const p=pos(path,s),q=line.reduce((t,e)=>Math.hypot(e.x-p.x,e.y-p.y)<Math.hypot(t.x-p.x,t.y-p.y)?e:t)
    if(q.z<p.z-1.4)z.bar(xyz(p,0,q.z-p.z),xyz(p,0,-1.25),.071,0x76828b,5)
   }
  }
 }
}
// Tiny deterministic swatches fit in the shared street atlas. Modulation
// leaves the local stone/asphalt palette intact at both zoom scales.
function texture(z,name){
 if(!z.page)return
 return z.page.piece('ouvrage-'+name,192,96,(ctx,w,h)=>{
  ctx.fillStyle='#f8f8f9';ctx.fillRect(0,0,w,h)
  let seed=812
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  if(name==='stone'){
   ctx.fillStyle='#a7a5a3';ctx.fillRect(0,0,w,h)
   for(let j=0;j<h;j+=8)for(let i=j%16?0:-6;i<w;){
    const W=10+Math.round(rnd()*9),v=83+Math.round(rnd()*17)
    ctx.fillStyle='hsl(32 4% '+v+'%)';ctx.fillRect(i,j,W-.8,7.3);i+=W
   }
  }else if(name==='walk'){
   ctx.fillStyle='#d2d2d0'
   for(let j=0;j<h;j+=16){
    ctx.fillRect(0,j,w,1.25)
    for(let i=j%32?0:16;i<w;i+=32)ctx.fillRect(i,j,1.25,16)
   }
  }else if(name==='road'){
   ctx.fillStyle='#ededee'
   for(let j=0;j<4;j++)ctx.fillRect(0,9+j*24,w,5)
  }
  for(let i=0;i<670;i++){
   ctx.fillStyle=i%4?'#a29f9c50':'#ffffff81'
   ctx.fillRect(w*rnd(),h*rnd(),name==='ballast'?3:1.6,name==='ballast'?2:1.4)
  }
 })
}
function pavement(z,{r,pieces,line,len}){
 const walk=r.k<3&&!r.rail,rail=r.rail==='rail',tram=r.rail==='tram'
 const base=r.rail?.086:.028
 const tone=couleurPont(r)
 const tile=(a,b,k,d,h,c)=>slab(z,a,b,k-d,k+d,base+h,c)
 const motif=bitume(r)&&z.m.layers.textures&&z.page&&plaqueTablier(z.page)
 const apron=r.kind==='apron',uv=!motif&&texture(z,walk?'walk':rail?'ballast':'road')
 for(const [a,b] of pieces){
  const u=a.w,v=b.w
  if(r.flange)slab(z,a,b,-u,u,-.59,0x596a70,-v,v)
  const A=xyz(a,-u,base),B=xyz(a,u,base),C=xyz(b,v,base),D=xyz(b,-v,base)
  if(motif)dalleRoutiere(z,A,B,C,D,tone,motif)
  else z.quad(A,B,C,D,color(tone,1.04),uv)
  for(const d of [-1,1]){
   const k=d*u,l=d*v
   face(z,a,b,k,l,apron?-.43:r.flange?-.59:-.13,base,color(tone,.74))
   if(apron){
    const f=z.bed(...xyz(a,k+d*.45)),g=z.bed(...xyz(b,l+d*.45))
    const A=xyz(a,k,base-.035),B=xyz(b,l,base-.035)
    z.quad(A,B,[B[0],B[1],Math.min(B[2]-.1,g-.75)],[A[0],A[1],Math.min(A[2]-.1,f-.75)],0x969185)
   }
  }
  if(rail||tram){
   if(rail)for(let s=Math.ceil(a.s/.61)*.61;s<b.s;s+=.61){
    const p=tween(a,b,(s-a.s)/(b.s-a.s))
    z.box(...xyz(p,0,base-.015),.225,2.52,.083,0xc1b8a8,Math.atan2(p.v,p.u))
   }
   if(tram&&apsPont(r)){
    tile(a,b,0,profilTram.central/2,.006,0x44484a)
    tile(a,b,0,.065,.012,0xcac6b1)
   }
   for(const d of (rail?[-.754,.754]:[-profilTram.axe,profilTram.axe])){
    tile(a,b,d,.114,.003,0x534c48)
    if(rail)for(const e of [-.042,.042])face(z,a,b,d+e,d+e,base+.009,base+.14,0x645751)
    if(tram)tile(a,b,Math.sign(d)*profilTram.creux,profilTram.gorge/2,.012,0x303a3d)
    tile(a,b,d,rail?.054:profilTram.tete/2,rail?.142:.013,0xd5d9d4)
   }
   continue
  }
  if(walk){
   if(!apron&&z.close(a.x,a.y,56))for(let s=Math.ceil(a.s/1.26)*1.26;s<b.s;s+=1.26){
    const p=tween(a,b,(s-a.s)/(b.s-a.s))
    z.quad(xyz(p,-p.w,base+.005),xyz(p,p.w,base+.005),xyz(p,p.w,base+.005,.022),xyz(p,-p.w,base+.005,.022),0xb6b1a3)
   }
   continue
  }
  if(!z.m.layers.recorded)marquesPont(r,a,b,16,(...args)=>z.quad(...args),base+.015)
 }
 if(apron&&!r.jointAcces){
  const p=line.at(-1),u=p.w
  const P=xyz(p,-u,base),Q=xyz(p,u,base)
  const low=Math.min(z.bed(...P),z.bed(...Q),p.z)-.59
  z.quad(P,Q,[Q[0],Q[1],low],[P[0],P[1],low],0x928c81)
 }
 if(!walk&&!rail&&!tram&&!apron&&len>13){
  for(const [s,on] of [[.23,r.start],[len-.23,r.end]])if(on){
   const a=pos(line,s),b=pos(line,s+.10)
   slab(z,a,b,-a.w,a.w,base+.005,0x4d565d,-b.w,b.w)
  }
 }
}
// Rail electrification follows its own track through road crossings. A
// lamp on the road deck and a catenary below it need different altitudes.
export function accessories(z,draw){
 const street=z.F.street
 if(!z.deck||!street)return draw(z)
 const wires=[],objects=[]
 for(const item of [...street.extra||[],...street.equipment||[]]){
  const k=item.type||item.kind
  if(k==='front')continue
  if(k==='wire'||k==='support'&&(item.attach||item.rail))wires.push(item)
  else objects.push(item)
 }
 const view=Object.create(z)
 const run=(equipment,level)=>{
  view.F={...z.F,street:{...street,equipment,extra:[]}}
  view.level=level;view.z=(x,y)=>level(x,y)+z.grade(x,y)
  draw(view)
  z.va=view.va;z.n=view.n
  if(view.anime)z.anime=true
 }
 run(objects,z.deck)
 if(wires.length){
  view.m={...z.m,model:{trees:[]}}
  run(wires,z.trackLevel)
 }
}
// L’Océane. The two roadways end at different bearings. Bridge the space
// between the slip lane and main road from their own independent profiles.
function divider(z,rows,main,ramp,marked){
 const get=id=>rows.filter(t=>t.r.id===id&&t.r.kind!=='deck').flatMap(t=>t.line).sort((a,b)=>a.x-b.x).filter((p,i,v)=>!i||p.x-v[i-1].x>.01)
 const A=get(main),B=get(ramp)
 if(A.length<2||B.length<2)return
 const x0=Math.max(A[0].x,B[0].x),x1=Math.min(A.at(-1).x,B.at(-1).x)
 function point(P,x){
  let j=1;while(j<P.length-1&&P[j].x<x)j++
  const a=P[j-1],b=P[j]
  return tween(a,b,(x-a.x)/(b.x-a.x))
 }
 function edge(x){
  const p=point(A,x),q=point(B,x),dy=Math.sign(q.y-p.y)
  return [[x,p.y+dy*(p.w-.54),p.z+.022],[x,q.y-dy*(q.w-.43),q.z+.024]]
 }
 const mid=(a,b,h)=>[a[0],(a[1]+b[1])*.5,(a[2]+b[2])*.5+h]
 for(let x=x0;x<x1;x+=1.2){
  const [a,b]=edge(x),[c,d]=edge(Math.min(x+1.2,x1))
  z.quad(a,c,d,b,0x63768a)
  if(!marked){
   z.quad(mid(a,b,.02),mid(c,d,.02),mid(c,d,.65),mid(a,b,.65),0x52636c)
   z.bar(mid(a,b,.73),mid(c,d,.73),.1,rim,5)
  }else if(x+2.3<x1&&Math.abs(a[1]-b[1])>1.3&&Math.round((x-x0)/1.2)%3===0){
   const m=mid(a,b,.068);m[0]-=1.16;m[1]+=.22
   for(const v of [a,b]){
    const U=[v[0],v[1],v[2]+.066],off=([x,y,z])=>[x+.48,y-.09,z]
    z.quad(U,m,off(m),off(U),0xf3ecd8)
   }
  }
 }
}

// Encadrement des véritables têtes uniquement. L’intérieur demeure une
// représentation de coupe, le niveau de sol reste celui du modèle local.
function entreeTunnel(z,p,d,r){
 const haut=gabarit(r,p),k=famille(r)
 encadrement(r,p,d,'rue',(...args)=>z.quad(...args))
 const angle=Math.atan2(p.v,p.u),w=p.w+.21
 const box=(s,h,l,L,H,k,t=0)=>z.box(...xyz(p,s,h,d*t),l,L,H,k,angle)
 for(const side of [-1,1]){
  if(side<0&&commun(k))continue
  const u=side*w
  box(u,-.28,1.72,.68,haut+.85,0xb7b8b2)
  for(let n=0;n<3;n++)box(u,.36+n*.65,.1,.23,.24,n%2?0xe1e5d7:0xe9aa44,.89)
 }
 box(0,haut,1.85,w*2+1.12,.51,0xbec1bc)
 box(0,haut+.51,2,w*2+1.42,.19,0xf2e5cf)
 box(0,haut+.39,2.02,w*2+1.17,.095,0x556875)
 bouche(r,p,d,'rue',(...args)=>z.quad(...args))
 for(let i=0;i<r.n&&r.k>=5;i++){
  const u=(i+.5)*2*p.w/r.n-p.w
  box(u,haut-.32,.18,.91,.44,0x243b49,.96)
  box(u,haut-.23,.035,.43,.19,0xf1d697,1.065)
 }
}
