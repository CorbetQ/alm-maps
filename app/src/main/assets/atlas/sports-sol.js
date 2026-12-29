import {aquaPlan} from './sports-eau.js'
// Géométrie métrique commune au plan, à la texture du relief et au sol proche.
// Les polygones du cadastre sportif sont repérés par leur rectangle orienté.
import {aires} from './sites-sportifs.js'
const pi=Math.PI,tau=2*pi,grid=new Map(),cell=480
const traits=new WeakMap(),ids=new Set()
const key=(x,y)=>x*1024+y
for(let i=0;i<aires.length;i++){
 const [id,k,x,y,a,L,W]=aires[i]
 const n=key(Math.floor(x/cell),Math.floor(y/cell))
 if(!grid.has(n))grid.set(n,[])
 grid.get(n).push(i)
 ids.add(id)
}
// Une entrée par centre. La marge inclut l’hippodrome, le plus grand circuit.
export function proches(m,range,fn){
 const ids=[]
 const r=range+500
 for(let x=Math.floor((m.X-r)/cell);x<=Math.floor((m.X+r)/cell);x++){
  for(let y=Math.floor((m.Y-r)/cell);y<=Math.floor((m.Y+r)/cell);y++){
   const group=grid.get(key(x,y))
   if(!group)continue
   for(const i of group){
    const t=aires[i],d=range+.73*Math.max(t[5],t[6])
    if(Math.abs(m.X-t[2])<d&&Math.abs(m.Y-t[3])<d)ids.push(i)
   }
  }
 }
 ids.sort((a,b)=>a-b)
 for(const i of ids)fn(aires[i])
}
const active=m=>m.s>=.19&&!m.layers.photo&&!m.layers.groundPhoto&&!m.layers.recorded&&!m.layers.heights
export const sportActif=(m,id)=>active(m)&&ids.has(id)
const palette={brique:'#ce7759',vert:'#529a75',bleu:'#5292af',gris:'#919e9c',sable:'#d6ba91'}
const teintes={bunker:'#e6ce9e',rough:'#8ab366',driving_range:'#80b976',green:'#98cd71',tee:'#8ec96e',fairway:'#87c276',cheval:'#dbb386',beach:'#edd193',boules:'#dcc8a4',bassin:'#4fbfce',skate:'#aebbc3',piste:'#a8a195'}
const ivoire='#fffdf0'
function path(row){
 if(traits.has(row))return traits.get(row)
 const p=new Path2D(),r=row[12]
 p.moveTo(r[0],r[1]);for(let i=2;i<r.length;i+=2)p.lineTo(r[i],r[i+1])
 if(!['cycle','hippique'].includes(row[1]))p.closePath()
 traits.set(row,p);return p
}
function paint(c,t,scale){
 const [id,k,x,y,a,L,W,l,w,n,hue,surface,R]=t
 const A=l/2,B=w/2,sw=Math.max(.08,.86/scale)
 const line=(x,y,u,v)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
 const circle=(x,y,r,s=0,e=tau)=>{c.beginPath();c.arc(x,y,r,s,e);c.stroke()}
 const dot=(x,y,r,col=ivoire)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 c.translate(x,y);c.rotate(a)
 c.lineJoin='round';c.lineCap='butt'
 if(k==='table'){
  rect(-1.37,-.76,2.74,1.52,'#327c96')
  c.strokeStyle=ivoire;c.lineWidth=.045;c.strokeRect(-1.37,-.76,2.74,1.52);line(0,-.8,0,.8);return
 }
 if(k==='fitness'||k==='projecteur'){
  if(scale>=1.8)dot(0,0,k==='fitness'?.39:.18,'#526776')
  return
 }
 const shape=path(t)
 if(k==='cycle'||k==='hippique'){
  c.lineCap='round';c.strokeStyle=k==='hippique'?'#d1af89':surface==='asphalt'?'#8999a0':'#c9986a'
  c.lineWidth=k==='hippique'?(id.startsWith('T')?11:4.1):1.8
  c.stroke(shape);return
 }
 if(k==='anneau'){
  // Anneau extérieur ovale avec des voies parallèles. Le centre reste libre.
  const b=Math.min(B,A),d=A-b,r=Math.max(.4,b-Math.min(b*.32,n*1.22)),step=(b-r)/n
  function loop(R){
   c.beginPath();c.arc(d,0,R,-pi/2,pi/2);c.arc(-d,0,R,pi/2,3*pi/2);c.closePath();c.stroke()
  }
  c.strokeStyle=id.endsWith('848504')?'#677782':id.endsWith('680747')||surface==='compacted'?'#c29876':'#c96852'
  c.lineWidth=b-r;loop((b+r)*.5)
  c.strokeStyle=ivoire;c.lineWidth=Math.max(.064,.68/scale)
  for(let j=0;j<=n;j++)if(!j||j===n||scale>1.3)loop(r+j*step)
  if(scale>1){
   line(-d,r,-d,b)
   for(let j=0;j<n;j++){
    const a=pi*.5-j*step*tau/(r+j*step)
    line(-d+Math.cos(a)*(r+j*step),Math.sin(a)*(r+j*step),-d+Math.cos(a)*(r+(j+1)*step),Math.sin(a)*(r+(j+1)*step))
   }
  }
  return
 }
 const grass=k==='foot'||k==='rugby'||k==='hockey'
 const turf=surface==='artificial_turf'?'#4a986f':'#75b36c'
 let base=teintes[k]||(k==='sprint'?'#c16d56':grass?((hue==='sable'||hue==='gris')&&surface!=='grass'&&surface!=='artificial_turf'?'#c1aa89':turf):
   surface==='clay'?'#c9684d':palette[hue]||'#719d82')
 c.fillStyle=base;c.fill(shape)
 c.lineWidth=sw;c.strokeStyle=k==='bassin'?'#f5ead0':'rgba(38,67,54,.36)';c.stroke(shape)
 if(k==='tee'||k==='green'||k==='fairway'||k==='bunker'||k==='rough'||k==='driving_range'||k==='terrain')return
 c.clip(shape);c.strokeStyle=ivoire
 if(grass){
  for(let i=0;i<12;i+=2)rect(-L/2+i*L/12,-W/2,L/12,W,'rgba(239,255,194,.105)')
  c.lineWidth=Math.max(.124,.92/scale)
  c.strokeRect(-A,-B,l,w);line(0,-B,0,B)
  if(k==='rugby'){
   for(const side of [-1,1]){
    line(side*A*.56,-B,side*A*.56,B)
    c.setLineDash([3.8,4.2]);line(side*A*.2,-B,side*A*.2,B);line(side*A*.9,-B,side*A*.9,B)
    for(const f of [.56,.85])line(-A,side*B*f,A,side*B*f)
    c.setLineDash([])
   }
   return
  }
  const u=Math.min(1,l/90,w/55)
  circle(0,0,9.15*u);dot(0,0,.19)
  for(const s of [-1,1]){
   c.save();c.scale(s,1);c.translate(-A,0)
   if(k==='hockey'){circle(0,0,14.63*u,-pi/2,pi/2);line(l*.25,-B,l*.25,B)}
   else{
    c.strokeRect(0,-20.16*u,16.5*u,40.32*u);c.strokeRect(0,-9.16*u,5.5*u,18.32*u)
    dot(11*u,0,.18)
    const v=Math.acos(5.5/9.15)
    circle(11*u,0,9.15*u,-v,v)
    for(const j of [-1,1])circle(0,B*j,u)
   }
   c.restore()
  }
  return
 }
 if(k==='sprint'){
  for(let i=0;i<=n;i++)line(-A,i*w/n-B,A,i*w/n-B)
  for(const j of [-1,1])line(j*(A-2),-B,j*(A-2),B)
  return
 }
 if(k==='bassin'){
  c.strokeStyle='rgba(245,255,255,.52)';c.lineWidth=.06
  if(scale>2)for(let y=-B;y<=B;y+=1.46)line(-A,y,A,y-.42)
  for(let j=0;j<n;j++){
   const q=-B+(j+.5)*w/n
   c.strokeStyle='#206988';c.lineWidth=.175;line(-A+1,q,A-1,q)
   for(const x of [-A+1,A-1])line(x,q-.55,x,q+.55)
   if(!j)continue
   const y=q-w/n/2
   c.strokeStyle=j%2?'#f8cb55':'#fdf7de';c.lineWidth=Math.max(.12,.95/scale);line(-A,y,A,y)
   c.strokeStyle='#d75941';for(const s of [-1,1])line(s*(A-4),y,s*A,y)
  }
  return
 }
 if(k==='boules'){
  c.strokeStyle='#b29573'
  for(let i=1,n=Math.max(1,Math.round(w/3.6));i<n;i++)line(-A,i*w/n-B,A,i*w/n-B)
  return
 }
 if(k==='skate'||k==='cheval'||k==='piste')return
 if(k==='tennis'||k==='padel'||k==='volley'||k==='beach'){
  if(k==='tennis'||k==='padel')rect(-A,-B,l,w,hue==='brique'||surface==='clay'?'#d47654':hue==='bleu'?'#337fa5':hue==='gris'?'#638e96':'#41866e')
  c.lineWidth=Math.max(.062,.76/scale);c.strokeRect(-A,-B,l,w)
  const y=k==='tennis'?B*.75:B,d=k==='tennis'?A*.538:k==='padel'?A*.695:A/3
  for(const j of [-1,1]){
   if(k==='tennis')line(-A,y*j,A,y*j)
   if(k!=='beach')line(d*j,-y,d*j,y)
  }
  if(k==='tennis'||k==='padel')line(-d,0,d,0)
  c.strokeStyle='#354f55';line(0,-B-.35,0,B+.35);return
 }
 const hand=k==='multi'||k==='hand'
 c.strokeRect(-A,-B,l,w)
 if(k!=='demi')line(0,-B,0,B)
 if(hand){
  for(const side of [-1,1]){
   c.save();c.translate(side*A,0);c.scale(-side,1)
   const r=Math.min(6,B*.73,A*.6),d=Math.min(1.5,B*.22)
   const area=q=>{line(q,-d,q,d);circle(0,-d,q,-pi/2,0);circle(0,d,q,0,pi/2)}
   area(r);c.setLineDash([.18,.19]);area(1.47*r);c.setLineDash([])
   line(r*1.17,-.55,r*1.17,.55)
   c.restore()
  }
  if(k==='hand')return
 }
 c.strokeStyle=hand?'#ffe587':ivoire
 const u=Math.min(1,(k==='demi'?l*2:l)/27,w/14)
 if(k!=='demi')circle(0,0,1.8*u)
 for(const j of k==='demi'?[-1]:[-1,1]){
  c.save();c.translate(j*A,0);c.scale(-j*u,u)
  rect(0,-2.45,5.8,4.9,'rgba(235,158,104,.48)')
  c.strokeRect(0,-2.45,5.8,4.9);circle(5.8,0,1.8,-pi/2,pi/2)
  circle(1.575,0,6.75,-1.359,1.359)
  for(const s of [-1,1])line(0,s*6.6,3,s*6.6)
  c.restore()
 }
}
// Plages minérales relevées sur les orthos 221 et 224. Les dessiner
// sous les bassins en un passage pour conserver toutes les lignes de nage.
function plages(c,m,range){
 if(m.temps)return
 for(const [x,y,a,l,d]of [
  [5185.4,-359.9,.48727,42,32],[5173,-341.4,.48727,38,23],
  [-4657.64,-7279.02,1.79353,35,23],[-4653.4,-7302.5,1.79353,16,18]
 ]){
  if(Math.hypot(m.X-x,m.Y-y)>range+32)continue
  c.save();c.translate(x,y);c.rotate(a)
  c.fillStyle='#efe5d2';c.fillRect(-l/2,-d/2,l,d)
  if(m.s>=1.55){
   c.fillStyle='#c9bdaa'
   for(let b=2;b<l;b+=2)c.fillRect(b-l/2,-d/2,.055,d)
   for(let b=2;b<d;b+=2)c.fillRect(-l/2,b-d/2,l,.055)
  }
  c.restore()
 }
}

export function terrains(c,m){
 if(!active(m))return
 aquaPlan(c,m)
 const range=Math.hypot(m.w,m.h/Math.max(.24,m.cp||1))*.51/m.s+12
 plages(c,m,range)
 proches(m,range,t=>{
  if(Math.max(t[5],t[6])*m.s<2.1)return
  c.save();paint(c,t,m.s);c.restore()
 })
}
