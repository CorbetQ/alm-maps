// Irigo • local coordinates along each platform, positive Y toward the right.
// Passenger shelters, signs and edges share their geometry across all views.
import {network} from './quais-irigo.js'
import {flag,led,timetable,terminal,tramT} from './signal-irigo.js'
import {abordsTram,planAbords} from './abords-tram.js'
import {tree} from './objets.js'
import {clamp} from './formes.js'

const proxies=new Set([44271494,44960323,44263753,44263751,44265135,44265131,44271490,44272621,44272622,44297851,44282916,44297883,44297875,44301870,44301721,44301717,44301630,44301302,44301300,44963015,44963028,44960886,44957546,44957652,44957650])
export const stationProxy=id=>proxies.has(id)
const steel=0x20323d,post=0x304551,light=0xb9c7c7,white=0xf5f2e3
const railBlue=0x526776
const historic=new Set(['RALL','MOLIE','LGAR','STGI','HDVA','FMBL','HARA','CECO','STSE'])
const recent=new Set(['BBCA','BEAU','BARR','PATT','ELYS','FARC','QUAI','DOUT','MOLIE','CONS','MTAI','CROI','BRIS','DUNA','EURO','MONP'])
const boarding=d=>d.n?[-d.n]:[-1,1]
const ramp=d=>Math.min(3.55,d.l*.085)
function edge(d,x,n){
 const a=d.edges
 if(!a)return n*d.w/2
 const j=n<0?1:2
 for(let i=1;i<a.length;i++){
  const p=a[i-1],q=a[i]
  if(x<=q[0])return p[j]+(q[j]-p[j])*clamp((x-p[0])/(q[0]-p[0]),0,1)
 }
 return a.at(-1)[j]
}
function strip(d,x,y){
 if(!d.edges)return y
 const w=.5*d.w
 const a=edge(d,x,-1),b=edge(d,x,1)
 if(y<=-w+.60)return a+y+w
 if(y>=w-.60)return b+y-w
 const v=.5+.5*y/(w-.60)
 return (a+.6)*(1-v)+(b-.6)*v
}
function inside(d,x,y,pad=0){
 const C=Math.cos(d.a),S=Math.sin(d.a),u=x-d.x,v=y-d.y,t=u*C+v*S,b=v*C-u*S
 return Math.abs(t)<d.l*.5+pad&&b>edge(d,t,-1)-pad&&b<edge(d,t,1)+pad
}
const deckCache=new WeakMap()
function layout(s,d){
 if(deckCache.has(d))return deckCache.get(d)
 const L=d.l/2,W=d.w/2,free=L-ramp(d)-.44
 const H=d.h[0],x0=H?.[0]||0,dir=x0>0?-1:1,hub=x0+dir*(H?H[2]/2:0)
 const slots=d.h.map(([x,y,w])=>[x,w/2+.03])
 const back=(x,w)=>d.n?edge(d,x,d.n)-d.n*w:strip(d,x,0)
 const points=[]
 function put(type,x,r,w,max=0){
  for(let i=0;i<=Math.ceil(max/.25);i++)for(const p of (i?[x+dir*i*.25,x-dir*i*.25]:[x])){
   if(Math.abs(p)>free-r||slots.some(([u,v])=>Math.abs(p-u)<v+r))continue
   slots.push([p,r]);points.push([type,p,back(p,w)]);return
  }
 }
 for(const x of d.seats||[])put('bench',x,.88,.62,.48)
 if(H&&s.c!=='STGI')put('machine',hub+dir*.86,.64,.59,8.5)
 put('led',hub+dir*2.85,.94,.46,22)
 if(s.c==='MOLIE')put('totem',dir*(free-1),.68,.64,9)
 for(const x of d.plant||[])put('tree',x,.64,.68,1.4)
 put('bin',dir*(free-1.6),.33,.48,10)
 const a=-L+ramp(d),b=L-ramp(d),N=Math.ceil((b-a)/1.34)
 const xs=[-L,...Array.from({length:N+1},(_,i)=>a+(b-a)*i/N),L]
 for(const [x]of d.edges||[])if(x>-L&&x<L&&xs.every(u=>Math.abs(u-x)>.01))xs.push(x)
 xs.sort((a,b)=>a-b)
 const out={points,xs}
 deckCache.set(d,out);return out
}
function drawDeck(z,s,d){
 const C=Math.cos(d.a),S=Math.sin(d.a),L=d.l*.5,W=d.w*.5
 const glass=s.c==='RALL',station=s.c==='LGAR',special=glass||station,fresh=recent.has(s.c)
 const edges=boarding(d),detail=z.close(d.x,d.y,58),fine=detail&&(!z.aerial||z.m.s>6)
 const {points,xs}=layout(s,d)
 const world=(x,y)=>[d.x+x*C-y*S,d.y+x*S+y*C]
 const surface=x=>{
  const [u,v]=world(x,station?-d.n*(W+1.338):0)
  const lift=station&&z.aerial?z.m.roads?.track(u,v)||0:0
  return z.level(u,v)+.315+lift
 }
 const heights=xs.map(surface)
 const plane=x=>{
  for(let i=1;i<xs.length;i++)if(x<=xs[i])return heights[i-1]+(heights[i]-heights[i-1])*clamp((x-xs[i-1])/(xs[i]-xs[i-1]),0,1)
  return heights.at(-1)
 }
 const foot=(x,y,h=0)=>[...world(x,y),plane(x)+h]
 const box=(x,y,b,w,a,h,k)=>z.box(...foot(x,y,b),w,a,h,k,d.a)
 const bar=(x,y,h,u,v,H,r,k,n=5)=>z.bar(foot(x,y,h),foot(u,v,H),r,k,n)
 const tile=(x,a,y,b,h,k)=>z.quad(foot(x,y,h),foot(a,y,h),foot(a,b,h),foot(x,b,h),k)
 const face=(x,y,H,w,h,t,uv)=>{
  const l=x-t*w*.5,r=x+t*w*.5
  if(uv)z.quad(foot(l,y,H),foot(r,y,H),foot(r,y,H+h),foot(l,y,H+h),undefined,uv)
 }
 const shade=(x,w,y,h,k)=>z.quad(foot(x-w/2,y-h/2,.016),foot(x+w/2,y-h/2,.016),foot(x+w/2,y+h/2,.016),foot(x-w/2,y+h/2,.016),k)
 const apron=historic.has(s.c)?[0xd7d0bc,0xded7c7]:fresh?[0xd8d4c8,0xe3dfd1]:[0xc4bda9,0xcbcabf]
 const lower=x=>-.299*clamp((Math.abs(x)-L+ramp(d))/ramp(d),0,1)
 const p=(x,y,h=0)=>foot(x,strip(d,x,y),h+lower(x))
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],mid=(a+b)*.5
  const pave=(u,v,h,k)=>z.quad(p(a,u,h),p(b,u,h),p(b,v,h),p(a,v,h),k)
  pave(-W,W,0,apron[i%2])
  for(const n of [-1,1]){
   const w=n*W
   z.quad(p(a,w,-.58),p(b,w,-.58),p(b,w),p(a,w),0x897e70)
   pave(w,w-n*.184,.009,n===d.n?0xb1a893:0xf9f4e3)
   pave(w-n*.187,w-n*.208,.011,0x897f71)
  }
  if(Math.abs(mid)>L-ramp(d))continue
  if(detail){
   for(const y of [-.5,0,.5])pave(y*W,y*W+.013,.003,0xa9a498)
   z.quad(p(a,-W),p(a+.023,-W),p(a+.023,W),p(a,W),0xaba498)
  }
  for(const n of edges){
   const b0=W-.29
   pave(n*b0,n*(b0-.36),.012,fresh?0xffefc6:0xeee1bc)
   if(detail)for(let k=0;k<4;k++){
    const u=a+(b-a)*(k+.5)/4
    z.quad(p(u-.012,n*b0,.016),p(u+.012,n*b0,.016),p(u+.012,n*(b0-.36),.016),p(u-.012,n*(b0-.36),.016),0xc2b498)
   }
   if(fine&&Math.abs(mid)<15)for(let j=0;j<3;j++)for(let k=0;k<9;k++){
    const u=a+(b-a)*(k+.25+.5*(j%2))/9,v=n*(b0-.066-j*.11)
    const t=.023
    z.quad(p(u-t,v,.02),p(u,v-t,.02),p(u+t,v,.02),p(u,v+t,.02),0xb9a77f)
   }
  }
 }
 const sign=z.page.piece('quai:'+s.c,548,62,(c,w,h)=>flag(c,s,w,h))
 const map=detail&&z.page.piece('fiche:'+s.c,225,282,(c,w,h)=>timetable(c,s,w,h))
 const sale=detail&&z.page.piece('billets',168,202,terminal)
 function seat(x,y,w,n){
  shade(x,w+.13,y,.52,0xa19d90)
  box(x,y,.41,w,.38,.064,railBlue)
  for(let i=-1;i<=1;i++)box(x,y+.135*i,.473,w,.115,.029,light)
  for(const u of [-.37,.37])box(x+w*u,y,0,.078,.26,.45,steel)
  if(detail)for(let i=-1;i<=1;i++){
   const a=x+w*.45*i
   bar(a,y-.15,.52,a,y,.71,.023,steel)
   bar(a,y,.71,a,y+.15,.52,.023,steel)
  }
 }
 function pane(x,y,X,Y,H){
  const A=(u,h)=>foot(x+u*(X-x),y+u*(Y-y),h)
  z.pane?.(A(0,.19),A(1,.19),A(1,H),A(0,H),0x649bb0,.30)
  if(!detail)return
  z.pane?.(A(.10,.19),A(.18,.19),A(.58,H),A(.50,H),0xe6fbff,.34)
  for(const h of [.9,1.42]){
   z.bar(A(0,h),A(1,h),.014,0xd5e4d7,4)
   if(fine)for(let i=0;i<8;i++)z.quad(A(i/8,h+.035),A(i/8+.047,h+.035),A(i/8+.047,h+.074),A(i/8,h+.074),0xd9e6da)
  }
 }
 function poster(x,y){
  box(x,y,.50,1.1,.143,1.63,steel)
  for(const n of [-1,1])face(x,y+n*.079,.555,1.01,1.52,n,map)
 }
 for(const [x,y,w,dw]of d.h){
  const b=w*.5,dep=dw*.5,modules=Math.max(2,Math.round(w/(special?2.54:2.06)))
  const H=glass?3.62:station?3.76:fresh?2.95:2.81
  const ink=station?0xd4ddda:glass?0x3c5459:steel
  const f=y+d.n*(dep-.17)
  const panels=station?0x9ac4ce:glass?0x6a949b:fresh?0x455b67:0x384957
  // At Ralliement the cadastral glazing is an asymmetric polygon, also covering
  // the entrance behind the stop. Interpolate between its front and rear beams.
  if(d.roof){
   const a=d.roof
   const corners=glass?(d.n<0?[a[2],a[1],a[0],a[5]]:[a[3],a[0],a[1],a[2]]):[a[3],a[2],a[1],a[0]]
   const mix=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]
   const R=(t,h,r=0)=>foot(...mix(mix(corners[0],corners[1],t),mix(corners[3],corners[2],t),h),H+r+h*.18)
   const M=glass?11:9,N=glass&&d.n<0?7:3
   for(let j=0;j<=M;j++){
    const t=j/M
    z.bar(R(t,0,.04),R(t,1,.04),j%3===0?.105:.053,ink,5)
    if(j===M)break
    for(let i=0;i<N;i++){
     const a=i/N,b=(i+1)/N,e=(j+1)/M
     z.bar(R(t,a,.054),R(e,a,.054),.046,ink,4)
     z.pane?.(R(t,a),R(e,a),R(e,b),R(t,b),(i+j)%3===1?0x91c4c9:panels,.64)
     if(detail)z.bar(R(t,a,.012),R(e,b,.012),.019,0xc1dbd8,4)
    }
   }
   for(const b of [0,1])z.bar(R(0,b),R(1,b),.136,ink,6)
   for(const t of [.08,.48,.92]){
    for(const v of [.14,.91]){
     const top=R(t,v),A=[top[0],top[1],z.level(top[0],top[1])-.12]
     z.bar(A,top,.122,ink,8)
     if(detail)z.bar([A[0],A[1],top[2]-.82],R(t+.064,v),.066,ink,6)
    }
   }
  }else{
   // A narrow central spine carries the two overhangs on an island.
   const wing=fresh?.124:.075
   for(let j=0;j<=modules;j++){
    const u=x-b+w*j/modules,v=u+w/modules
    bar(u,y-dep,H+wing,u,y,H,.046,ink,5)
    bar(u,y,H,u,y+dep,H+wing,.046,ink,5)
    if(j===modules)continue
    for(const n of [-1,1]){
     const r=y+n*dep
     z.quad(foot(u,y,H),foot(v,y,H),foot(v,r,H+wing),foot(u,r,H+wing),j%2?panels:station?0xb9dada:0x536973)
     if(detail)bar(u,r,H+wing+.036,v,r,H+wing+.036,.032,0x90a7a5,4)
    }
   }
  }
  for(let j=0;j<=modules;j++){
   const u=x-b+w*j/modules,v=u+w/modules
   if(!special||!d.roof){
    box(u,f,-.028,.116,.13,H+.047,ink)
    if(detail){
     box(u,f,0,.21,.23,.123,steel)
     for(const n of [-1,1])bar(u,f,H-.5,u,y+n*dep*.91,H-.04,.041,ink,6)
    }
   }
   if(j===modules)continue
   if(!special||!d.roof||j%3===0){
    pane(u,f,v,f,H-.21)
    bar(u,f,.19,v,f,.19,.031,ink,5)
   }
  }
  if(!special){
   const e=x+b
   for(const n of edges){
    const t=y+n*(dep-.081)
    bar(e,t,.03,e,t,H,.041,steel,5)
    pane(e,f,e,t,H-.29)
   }
  }
  for(const n of [-1,1]){
   const r=y+n*(dep-.022),sw=Math.min(w-.25,5.25)
   const beamY=glass&&n===-d.n?edge(d,x,n)-n*.055:glass&&d.n===-1&&n<0?f:r
   for(let j=0;j<modules;j++){
    const a=x-b+w*j/modules,t=x-b+w*(j+1)/modules
    z.quad(foot(a,beamY,H-.32),foot(t,beamY,H-.32),foot(t,beamY,H+.071),foot(a,beamY,H+.071),ink)
    bar(a,beamY,H-.31,t,beamY,H-.31,.021,light,4)
   }
   const base=H-(special?.714:.415)
   box(x,beamY,base,sw+.05,.093,.533,steel)
   face(x,beamY+n*.055,base+.009,sw,.51,n,sign)
   if(special)for(const i of [-1,1])bar(x+sw*.4*i,beamY,H-.35,x+sw*.4*i,beamY,H,.032,ink)
   if(detail)bar(x-sw*.42,beamY-n*.21,H-.245,x+sw*.42,beamY-n*.21,H-.245,.046,0xffedb5,6)
  }
  poster(x-w*.27,f)
  for(const n of edges){
   seat(x+w*.16,f+n*.34,Math.min(w*.38,3.3),n)
   if(special&&w>12)seat(x-w*.075,f+n*.34,2.38,n)
  }
 }

 const parts=[...points]
 // At the covered side of Les Gares the canopy spans the entire platform.
 if(station&&d.n>0){
  parts.push(['machine',-13.25,1.43],['led',10.3,1.51],['bin',12.22,1.82])
 }
 for(const [type,x,y] of parts){
  if(type==='bench'){seat(x,y,1.68,-d.n||1);continue}
  if(type==='tree'){
   if(z.m.layers.trees===false)continue
   const [u,v]=world(x,y)
   const area=fresh?1.06:1.24
   shade(x,area,y,area,0x646354)
   if(detail)for(let i=-4;i<=4;i++)tile(x-area*.46,x+area*.46,y+i*.106,y+i*.106+.041,.024,0x464d46)
   if(!z.nativeTramTrees)z.nativeTramTrees=(z.m.model?.trees||[]).filter(([a,b])=>Math.abs(a*.1-z.x)<(z.range||z.R||135)+60&&Math.abs(b*.1-z.y)<(z.range||z.R||135)+60)
   if(z.nativeTramTrees.some(([a,b])=>Math.hypot(u-a*.1,v-b*.1)<1.9))continue
   const seed=Math.floor(Math.abs(13*u+v))
   const h=(fresh?4.3:5.7)+(seed%6)*.17,r=(fresh?1.12:1.52)+(seed%5)*.11
   if(z.aerial&&z.m.s<4.2)z.crowns.push([u,v,h,r])
   else tree(z,u,v,h,r,seed)
   if(detail&&fresh)for(let i of [-1,1]){
    bar(x+.38*i,y,0,x+.38*i,y,1.85,.049,0x997149,5)
    bar(x+.38*i,y,1.46,x,y,1.46,.032,0x716146)
   }
   continue
  }
  if(type==='machine'){
   shade(x,1.11,y,.82,0x9a9888)
   box(x,y,-.04,.91,.63,2.1,steel)
   box(x,y,2.038,.947,.68,.113,post)
   for(const n of edges){
    box(x,y+n*.324,.49,.76,.03,1.34,0x637687)
    box(x,y+n*.353,1.014,.56,.05,.721,steel)
    face(x,y+n*.382,1.068,.49,.596,n,sale)
    box(x,y+n*.345,.75,.41,.026,.084,0x14252e)
    box(x+.33*n,y+n*.35,1.19,.073,.028,.16,0xf5c24e)
    box(x,y+n*.353,1.94,.76,.023,.052,0xf4ca70)
    if(detail)for(let j=0;j<7;j++)box(x,y+n*.329,.075+j*.046,.62,.026,.02,0x3c535e)
   }
   continue
  }
  if(type==='led'){
   const H=2.44
   bar(x,y,-.028,x,y,H+.58,.091,steel,8)
   box(x,y,H,1.95,.19,.562,0x1b2b35)
   box(x,y,H+.555,2.01,.31,.053,post)
   for(const n of edges){
    const uv=z.page.piece('direction:'+s.c+':'+n,324,78,(c,w,h)=>led(c,d.dirs[n],w,h))
    face(x,y+n*.105,H+.048,1.83,.451,n,uv)
   }
   if(!d.h.length){
    box(x,y,1.91,3.54,.136,.428,steel)
    for(const n of [-1,1])face(x,y+n*.076,1.92,3.49,.405,n,sign)
   }
   continue
  }
  if(type==='totem'){
   box(x,y,0,.98,.4,3.75,steel)
   const T=z.page.piece('quai:T',96,96,tramT)
   for(const n of [-1,1])face(x,y+n*.211,2.68,.951,.951,n,T)
   continue
  }
  if(type==='bin'&&detail){
   bar(x,y,.07,x,y,.81,.207,0x5e756e,12)
   bar(x,y,.81,x,y,.872,.224,0x48885e,12)
   bar(x,y,.86,x,y,.883,.144,0x273b3a,12)
   if(fine)for(let i=0;i<10;i++){
    const u=x+.202*Math.cos(i*.6283),v=y+.202*Math.sin(i*.6283)
    bar(u,v,.12,u,v,.81,.012,light,4)
   }
  }
 }
}
function chevron(z,s){
 const p=s.retreat
 if(!p||!z.close(...p[0],110))return
 const pt=(i,h)=>[...p[i],z.level(...p[i])+h],H=2.57
 for(const [i,j,k,l]of [[0,1,2,5],[2,3,4,5]]){
  z.quad(pt(i,H),pt(j,H),pt(k,H),pt(l,H),railBlue)
  z.bar(pt(j,H),pt(k,H),.1,steel)
  z.bar(pt(i,H),pt(l,H),.1,steel)
  z.pane?.(pt(j,.23),pt(k,.23),pt(k,H),pt(j,H),0x6ab3ca,.31)
  z.bar(pt(j,1.1),pt(k,1.1),.027,white)
 }
 for(const i of [1,2,3])z.bar(pt(i,-.06),pt(i,H),.068,steel,6)
}
export function stations(z){
 const near=[]
 for(const s of network){
  if(!s.d.some(d=>z.close(d.x,d.y,180)))continue
  abordsTram(z,s)
  if(s.retreat)chevron(z,s)
  for(const d of s.d)if(z.close(d.x,d.y,128)){
   near.push(d);drawDeck(z,s,d)
  }
 }
 if(!near.length)return
 const contains=(x,y,pad)=>near.some(d=>inside(d,x,y,pad))
 const street=z.F.street
 if(street){
  street.equipment=(street.equipment||[]).filter(q=>![239104,239105,239167].includes(q.uid)&&(!['shelter','bench','bin'].includes(q.kind)||!contains(...q.xy[0],.21)))
  street.extra=(street.extra||[]).filter(q=>!['bench','bin','tree','shelter'].includes(q.type)||!contains(...q.xy[0],.13))
 }
 // Low mapped canopy proxies can otherwise turn into a wall across the stop.
 if(z.F.bati)z.F.bati=z.F.bati.filter(q=>!stationProxy(q.id)&&(q.p.h>6||!contains(q.X,q.Y,.32)||Math.min(q.b[2]-q.b[0],q.b[3]-q.b[1])>9))
}
export function quais(c,m){
 if(m.eye||m.pitch>.005||m.s<=.17||m.layers?.trams===false||m.layers?.photo||m.layers?.groundPhoto||m.layers?.recorded)return
 const maxR=.54*Math.hypot(m.w,m.h)/m.s+64
 const visible=d=>Math.abs(m.X-d.x)<maxR&&Math.abs(m.Y-d.y)<maxR
 const poly=(a,k)=>{
  c.beginPath();for(const [x,y]of a)c.lineTo(x,y)
  c.closePath();c.fillStyle=k;c.fill()
 }
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x-w/2,y-h/2,w,h)}
 const circle=(x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 for(const s of network){
  if(!s.d.some(visible))continue
  planAbords(c,m,s)
  if(s.retreat)poly(s.retreat,'#435862')
  for(const d of s.d){
   if(!visible(d))continue
   c.save();c.translate(d.x,d.y);c.rotate(d.a)
   const {points,xs}=layout(s,d),W=d.w*.5,back=xs.slice().reverse()
   const band=(u,v,k)=>poly([...xs.map(x=>[x,strip(d,x,u)]),...back.map(x=>[x,strip(d,x,v)])],k)
   band(-W,W,'#766e62');band(-W+.135,W-.135,historic.has(s.c)?'#d8ceb6':'#dbd6ca')
   if(m.s>1.3)for(const x of xs.slice(1,-1)){
    const a=edge(d,x,-1),b=edge(d,x,1)
    rect(x,(a+b)*.5,.04,b-a-.1,'#afa896')
   }
   for(const n of boarding(d)){
    band(n*W,n*(W-.15),'#fffdf3');band(n*(W-.27),n*(W-.6),'#ffe3a3')
   }
   for(const [t,x,y] of points){
    if(t==='tree'&&m.layers.trees!==false){
     circle(x+.21,y+.36,1.51,'#45634f55');circle(x,y,1.42,'#719a55')
     circle(x-.22,y-.27,1.16,'#92ba68')
    }else if(t==='machine'||t==='totem'){
     rect(x,y,.92,.72,'#253948');rect(x,y-.23,.68,.11,'#ffd267')
    }else if(m.s>3.5&&t!=='tree')rect(x,y,t==='bin'?.4:1.7,t==='bin'?.4:.31,t==='bench'?'#778289':'#33444f')
   }
   for(const [x,y,w,h]of d.h){
    const special=s.c==='LGAR'||s.c==='RALL'
    if(d.roof){
     poly(d.roof,'#485a60');c.save();c.clip()
     const b=d.roof.map(p=>p[0]),v=d.roof.map(p=>p[1])
     const l=Math.min(...b),r=Math.max(...b),a=Math.min(...v),e=Math.max(...v)
     rect((l+r)/2,(a+e)/2,r-l,e-a,'#85afb8')
     for(let k=l;k<r;k+=1.65)rect(k,(a+e)/2,.144,e-a,'#4c6874')
     for(let k=a;k<e;k+=1.69)rect((l+r)/2,k,r-l,.095,'#d7e3da')
     c.restore();c.lineWidth=.165;c.strokeStyle='#294451';c.stroke()
    }else{
     rect(x+.33,y+.4,w,h,'#2333424d');rect(x,y,w,h,'#30434e')
     rect(x,y,w-.21,h-.24,special?'#88b2bb':'#586c75')
     const N=Math.max(2,Math.round(w/2))
     for(let j=1;j<N;j++)rect(x-w*.5+j*w/N,y,.082,h-.1,'#b7cdd0')
     rect(x,y,w-.17,.095,'#2a404b')
    }
   }
   c.restore()
  }
 }
}
