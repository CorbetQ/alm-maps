import {cotePortes} from './cote-portes.js'
import {captageAerien} from './tram-contact.js'
import {arrangeBadges} from './tram/labels.js'
// Articulated vehicles. Model dimensions in metres. All sections sample the
// curving track separately. The camera is shared with the terrain renderer.
const rainbow=['#e04447','#f49324','#f5cd36','#73b853','#29a1ab','#4065bc','#713b8b']
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
function polygon(ctx,c,pts){
 ctx.beginPath();ctx.moveTo(...pts[0])
 for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i])
 ctx.closePath();ctx.fillStyle=c;ctx.fill()
}
function stroke(ctx,c,w,pts){
 ctx.beginPath();ctx.moveTo(...pts[0])
 for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i])
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
}
function disk(c,x,y,r,fill,line,width){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
}
const body='#f8faf8',glass='#152936',dark='#253240'
function carriage(ctx,m,A,B,first,last,newer,center,lit,parked,cote){
 let L=Math.hypot(B.x-A.x,B.y-A.y)
 if(L<.2)return
 const dx=(B.x-A.x)/L,dy=(B.y-A.y)/L
 const tx=dx*m.ca-dy*m.sa,ty=dy*m.ca+dx*m.sa
 const h=newer?3.29:3.22,w=1.2
 const [x0,y0]=m.trackScreen(A.x,A.y),[x1,y1]=m.trackScreen(B.x,B.y)
 const P=(u,v,z)=>[x0+(x1-x0)*u/L-v*ty*m.s,y0+(y1-y0)*u/L+(v*tx*m.cp-z*m.sp)*m.s]
 const quad=(c,p,q,r,t)=>polygon(ctx,c,[P(...p),P(...q),P(...r),P(...t)])
 const top=(c,a,b,w,z)=>quad(c,[a,-w,z],[b,-w,z],[b,w,z],[a,w,z])
 const sign=tx>=0?1:-1,near=sign*w
 const side=(c,a,b,z,t)=>quad(c,[a,near,z],[b,near,z],[b,near,t],[a,near,t])
 const front=ty>0?last:first
 const l=first?.56:0,r=last?L-.56:L,darken=tx<0
 side('#283340',0,L,.09,.42)
 side(darken?'#c3d0d5':'#e6edef',l,r,.36,h)
 side(glass,l+.04,r-.04,1.05,2.77)
 const nr=first||last?3:4
 for(let j=0;j<nr;j++){
  const unit=(r-l)/nr,u=l+j*unit
  side(parked?'#293542':j%2?'#536776':'#405466',u+.1,u+unit-.09,1.28,2.62)
  side('#98b5bf',u+.12,u+unit-.09,2.46,2.53)
  if(!center&&(j===1||j===3)){
   const single=(first||last)&&!newer,margin=single?.48:.12
   side('#243444',u+margin,u+unit-margin,.315,2.75)
   side('#405362',u+margin+.08,u+unit-margin-.08,.85,2.58)
   if(!single)side('#192634',u+unit*.48,u+unit*.53,.35,2.6)
   side(cote===sign?'#59fc9f':'#f2da77',u+margin,u+unit-margin,.315,.37)
  }
 }
 const stripe=(r-l)*.29,sw=.195
 for(let i=0;i<7;i++){
  const u=l+stripe+sw*i
  for(const [a,b] of [[.36,1.08],[2.65,h]])side(rainbow[i],u,u+sw+.03,a,b)
 }
 if(first||last){
  const a=first?l:r,b=first?0:L
  const p=(v,z)=>P(a,v,z),nose=(v,z)=>P(b,v,z)
  polygon(ctx,body,[p(near,.35),nose(sign*.85,.52),nose(sign*.89,1.37),p(sign*1.07,h),p(near,h)])
  if(front){
   polygon(ctx,'#edf4f4',[p(-w,.36),nose(-.86,.42),nose(.86,.42),p(w,.36),p(w,h-.14),p(-w,h-.14)])
   polygon(ctx,'#172a39',[nose(-.8,1.03),nose(.8,1.03),p(1.02,h-.45),p(.83,h-.07),p(-.83,h-.07),p(-1.02,h-.45)])
   polygon(ctx,'#536f79',[nose(-.68,1.38),nose(.68,1.38),p(.82,2.56),p(-.82,2.56)])
   if(!parked)for(const v of [-.64,.64]){
    const [x,y]=nose(v,.82)
    disk(ctx,x,y,Math.max(.7,m.s*.12),lit?'#fffccd':'#ec4044','#3e4553',.6)
   }
  }
 }
 top('#f6f7f5',l,r,1.17,h)
 for(let i=0;i<7;i++)top(rainbow[i],l+stripe+i*sw,l+stripe+(i+1)*sw+.025,1.18,h+.01)
 top('#a4aeb5',l+.23,r-.24,.79,h+.05)
 top('#c9d1d0',l+.46,r-.37,.65,h+.09)
 for(let u=l+.6;u<l+1.6;u+=.21)top('#626f76',u,u+.087,.55,h+.14)
 if(!first)top('#3f4b52',0,.19,1.18,h+.01)
 if(!last)top('#3f4b52',L-.17,L,1.18,h+.01)
 if(first||last){
  const a=first?l:r,sgn=first?-1:1
  quad('#e8eff0',[a,-1.16,h],[a,1.16,h],[a+sgn*.28,.81,h-.14],[a+sgn*.28,-.81,h-.14])
  top(newer?'#263748':'#dde6e8',a,a-sgn*.27,1.17,h+.05)
 }
 if(center&&!parked&&m.s>2){
  const x=A.x+dx*2.6,y=A.y+dy*2.6,q=captageAerien(m,x,y,dx,dy)
  const [sx,sy]=m.trackScreen(x,y,q.h)
  const contact=v=>[sx-(v+q.lateral)*ty*m.s,sy+(v+q.lateral)*tx*m.cp*m.s]
  for(const v of [-.25,.25])stroke(ctx,'#39444f',Math.max(.72,m.s*.09),[P(2,v,h+.1),P(4.38-.38*q.factor,v,h+.18+.79*q.factor),contact(v)])
  stroke(ctx,'#202834',Math.max(1,m.s*.14),[contact(-.93),contact(.93)])
 }
}
export function drawTram(ctx,m,train,sample,colour,focus=false){
 const parked=train.status==='depot',newer=train.model.includes('305')
 const seq=[-16.2,-9.6,-2.75,2.75,9.6,16.2]
 const pts=seq.map(u=>sample(train,u))
 const [x,y]=m.trackScreen(train.x,train.y)
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
 const ground=pts.map(p=>m.trackScreen(p.x,p.y))
 if(!parked&&m.sky?.night>.08&&m.s>.74){
  const [x,y]=ground.at(-1),[u,v]=ground.at(-2),L=Math.hypot(x-u,y-v)||1
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-v,x-u))
  ctx.globalAlpha=m.sky.night
  const w=Math.min(75,m.s*10),g=ctx.createLinearGradient(0,0,w,0)
  g.addColorStop(0,'#ffffcdcc');g.addColorStop(1,'#ffec9b00')
  polygon(ctx,g,[[0,-.8*m.s],[w,-3*m.s],[w,3*m.s],[0,.8*m.s]])
  for(const v of [-.67,.67])disk(ctx,0,v*m.s,Math.max(1,m.s*.17),'#fffdd1')
  ctx.restore()
 }
 if(focus)stroke(ctx,'#fcfffcb0',2.8*m.s+4,ground)
 if(focus)stroke(ctx,colour,2.65*m.s+1,ground)
 if(m.layers.shadows&&m.sp>.1)stroke(ctx,'rgba(15,24,36,.40)',m.s*2.35,ground.map(([x,y])=>[x+m.s*1.5,y+m.s*.76]))
 const order=[0,1,2,3,4].sort((a,b)=>(ground[a][1]+ground[a+1][1])-(ground[b][1]+ground[b+1][1]))
 const cote=cotePortes(train)
 for(const i of order)carriage(ctx,m,pts[i],pts[i+1],i===0,i===4,newer,i===2,i===4,parked,cote)
 ctx.restore()
 return {x,y,ground}
}

// Occlusion uses the terrain depth buffer. Clip individual strips against the
// depth of the closest point on the curved body; leave callouts readable.
function clipTrain(ctx,m,train,sample){
 const buf=m.model.depth
 if(!m.rendered3D||!buf||m.sp<.08)return
 const {W,H}=m.model,px=W/m.w,py=H/m.h,scale=m.s*px
 const p=[]
 for(let i=-16;i<=16;i+=4){
  const a=sample(train,i),z=m.trackScreen(a.x,a.y,1.6)
  p.push([z[0]*px,z[1]*py,((a.x-m.X)*m.sa+(a.y-m.Y)*m.ca)*scale*4])
 }
 const l=Math.max(0,Math.floor(Math.min(...p.map(a=>a[0]))-6*scale))
 const r=Math.min(W,Math.ceil(Math.max(...p.map(a=>a[0]))+6*scale))
 const t=Math.max(0,Math.floor(Math.min(...p.map(a=>a[1]))-7*scale))
 const b=Math.min(H,Math.ceil(Math.max(...p.map(a=>a[1]))+5*scale))
 const lo=Math.min(...p.map(a=>a[2]))+scale*10
 const holes=new Path2D()
 let any=false
 for(let j=t;j<b;j++){
  let start=-1
  for(let i=l;i<=r;i++){
   let hide=false
   if(i<r&&buf[j*W+i]>lo){
    let best=Infinity,d=0
    for(const a of p){
     const dist=(i-a[0])**2+(j-a[1])**2
     if(dist<best){best=dist;d=a[2]}
    }
    hide=buf[j*W+i]>d+scale*11
   }
   if(hide&&start===-1)start=i
   if(!hide&&start!==-1){
    holes.rect(start/px,j/py,(i-start)/px,1/py);start=-1;any=true
   }
  }
 }
 if(any){holes.rect(0,0,m.w,m.h);ctx.clip(holes,'evenodd')}
}
function label(ctx,x,y,key,c,focus=false){
 const radius=focus?13:10
 disk(ctx,x+.5,y+1,radius+1.3,'#11243555')
 disk(ctx,x,y,radius,c,'#fff',focus?2.3:1.75)
 ctx.fillStyle='#fff';ctx.font='750 '+(focus?14:11)+'px Atlas, sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(key,x,y+.55)
}
// Clip a leader at the last obstacle it crosses. Keep text and controls intact.
function leaderStart(ax,ay,x,y,boxes){
 const dx=x-ax,dy=y-ay
 let start=0
 for(const [l,t,r,b] of boxes){
  if(Math.max(ax,x)<l||Math.min(ax,x)>r||Math.max(ay,y)<t||Math.min(ay,y)>b)continue
  const xa=dx?(l-ax)/dx:0,xb=dx?(r-ax)/dx:1,ya=dy?(t-ay)/dy:0,yb=dy?(b-ay)/dy:1
  const enter=Math.max(0,Math.min(xa,xb),Math.min(ya,yb))
  const exit=Math.min(1,Math.max(xa,xb),Math.max(ya,yb))
  if(enter<=exit)start=Math.max(start,exit)
 }
 return start
}
export function paintTrains(ctx,m,sim,trains,colours,selected,active,boxes=[]){
 const inFrame=[],hits=[],badges=[]
 for(const t of trains){
  const [x,y]=m.trackScreen(t.x,t.y),focus=t.id===selected
  if(x<-22*m.s-24||y<-22*m.s-24||x>m.w+22*m.s+24||y>m.h+22*m.s+24)continue
  if(t.status==='depot'&&m.s<1.6&&!focus)continue
  if(!active&&!focus&&m.s<.115)continue
  inFrame.push({t,x,y,focus})
 }
 inFrame.sort((a,b)=>a.y-b.y)
 for(const {t,x,y,focus} of inFrame){
  let c=colours[t.line]||'#344e5b',icon=t.line||'D'
  if(t.status==='deadhead'){icon='↗';c='#475c68'}
  if(m.s>=1.02){
   ctx.save()
   if(!focus)clipTrain(ctx,m,t,sim.sample)
   const {ground}=drawTram(ctx,m,t,sim.sample,c,focus)
   ctx.restore()
   hits.push({t,line:ground.map(([a,b])=>[a,b-m.sp*1.5*m.s]),r:Math.max(9,2.8*m.s)})
  }
  if(m.s<1.02||focus||(active&&m.s<2.8&&t.status!=='depot')){
   let h=m.s>=1.02?y-5*m.sp*m.s-16:y
   badges.push({x,y:h,icon,c,focus,t,groundY:y-m.s*m.sp*2.2})
  }
 }
 const arranged=arrangeBadges(badges,boxes,m.w,m.h)
 for(const {x,y,ax,ay,groundY,c} of arranged){
  if(x===ax&&y===ay&&m.s<1.02)continue
  const to=m.s>=1.02?groundY:ay
  const start=leaderStart(ax,to,x,y,boxes)
  const segment=[[ax+start*(x-ax),to+start*(y-to)],[x,y]]
  stroke(ctx,'#fff',3,segment)
  stroke(ctx,c,1.3,segment)
  if(!start&&m.s<1.02)disk(ctx,ax,to,2.4,c,'#fff',1.2)
 }
 for(const {x,y,icon,c,focus,t} of arranged){
  label(ctx,x,y,icon,c,focus);hits.push({t,line:[[x,y]],r:14})
 }
 return hits
}
export function findTrain(hits,x,y){
 let id,dist=Infinity
 for(const h of hits)for(let i=0;i<h.line.length;i++){
  const [a,b]=h.line[i],[u,v]=h.line[i+1]||[a,b],dx=u-a,dy=v-b
  const f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1)
  const d=Math.hypot(x-a-dx*f,y-b-dy*f)
  if(d<h.r&&d<=dist){dist=d;id=h.t.id}
 }
 return id
}
