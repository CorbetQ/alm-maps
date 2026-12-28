import {luminaireTram} from './lampes-irigo.js'
import {catenaire} from './catenaire.js'
import {supportTram} from './tram-supports.js'
import {lacPas} from './tram-profil.js'
// Orthographic model in atlas metres. Project round tubes and boxes into the
// same depth buffer as the roofs, bridges and transit. No CSS object sprites.
const bound=(a,l,h)=>Math.max(l,Math.min(a,h))
const steel=0x455b67, dark=0x263e49, silver=0x94a9ac, light=0xe3e6dc, cream=0xffefb5
const limits={wire:1.55,support:1.55,lamp:1.7,signal:1.8,pedLight:2.4,shelter:1.8,bench:2.3,bollard:4,bin:3,stopPost:2.4,hydrant:3,cycleRack:3,recycling:2.2}
export function keepObject(r,L,s){
 return (r.kind==='wire'||r.kind==='support'?L.contact:L.furniture)&&s>=(limits[r.kind]||2.4)
}
function blend(a,b,t){
 const f=1-t
 return 0xff000000|((a&255)*f+(b&255)*t)|(((a>>8&255)*f+(b>>8&255)*t)<<8)|(((a>>16&255)*f+(b>>16&255)*t)<<16)
}
function tint(col,q){
 return 0xff000000|Math.min(255,(col>>16)*q)|(Math.min(255,(col>>8&255)*q)<<8)|(Math.min(255,(col&255)*q)<<16)
}
export function furnish({list,lights,m,W,H,T,sca,ssa,s,proj,baseY,front,pix,pick,get,exag,ref,sx,sy}){
 if(!list?.length||m.sp<.015||m.layers.heights)return
 const {cp,sp}=m, scale=m.s
 const point=(x,y,z)=>{
  const v=ssa*x+sca*y+sy
  return [sca*x-ssa*y+sx,baseY+v*cp-proj*z,v]
 }
 const terrain=(x,y)=>(get(x,y)-ref)*exag
 function dot(i,v,color,alpha,lift){
  if(v+lift<front[i])return
  pix[i]=alpha>.98?color:blend(pix[i],color,alpha)
  if(alpha>.37){front[i]=v;pick[i]=0}
 }
 function tube(A,B,r,color,min=.5,alpha=1,flat=false,lift=1.05){
  const [x,y,z]=A,dx=B[0]-x,dy=B[1]-y,dz=B[2]-z
  const rad=Math.max(min,r*s),size=rad+.65
  if(Math.max(x,B[0])< -size||Math.min(x,B[0])>W+size||Math.max(y,B[1])< -size||Math.min(y,B[1])>H+size)return
  const L=dx*dx+dy*dy,len=Math.sqrt(L)||1,shade=tint(color,1)
  const t0=Math.max(0,Math.floor(Math.min(y,B[1])-size)),t1=Math.min(H-1,Math.ceil(Math.max(y,B[1])+size))
  for(let j=t0;j<=t1;j++){
   const h=j-y
   let lo=Math.min(x,B[0])-size,hi=Math.max(x,B[0])+size
   if(Math.abs(dy)>.002){
    const c=x+dx*h/dy,b=size*len/Math.abs(dy)
    lo=Math.max(c-b,lo);hi=Math.min(c+b,hi)
   }
   for(let i=Math.max(0,Math.ceil(lo)),end=Math.min(W-1,Math.floor(hi));i<=end;i++){
    const t=L?bound(((i-x)*dx+h*dy)/L,0,1):0
    const u=i-x-dx*t,v=h-dy*t,d=u*u+v*v
    if(d>size*size)continue
    const fade=bound(rad+.52-Math.sqrt(d),0,1)*alpha
    if(fade<=.007)continue
    const thick=Math.sqrt(Math.max(0,rad*rad-d))
    const col=flat||rad<1?shade:tint(color,bound(.68+.39*thick/rad-(u*.18+v*.16)/rad,.56,1.3))
    dot(j*W+i,z+t*dz+thick*sp,col,fade,lift)
   }
  }
 }
 function tri(A,B,C,color,alpha=1){
  const [x,y,z]=A,u=B[0]-x,v=B[1]-y,a=C[0]-x,b=C[1]-y,k=u*b-v*a
  if(Math.abs(k)<.01)return
  const l=Math.max(0,Math.ceil(Math.min(x,B[0],C[0]))),r=Math.min(W-1,Math.max(x,B[0],C[0]))
  const t=Math.max(0,Math.ceil(Math.min(y,B[1],C[1]))),end=Math.min(H-1,Math.max(y,B[1],C[1]))
  for(let j=t;j<=end;j++)for(let i=l;i<=r;i++){
   const w=((i-x)*b-(j-y)*a)/k,q=((j-y)*u-(i-x)*v)/k
   if(w<-.00001||q<-.00001||w+q>1.00001)continue
   dot(j*W+i,z+(B[2]-z)*w+(C[2]-z)*q,color,alpha,.6)
  }
 }
 function wire(r){
  const a=r.xy,rail=r.rail==='rail',base=r.h||(rail?5.7:5.5)
  let d=0
  for(let j=1;j<a.length;j++){
   const [x,y]=a[j-1],dx=a[j][0]-x,dy=a[j][1]-y
   const len=Math.hypot(dx,dy)
   if(len<.08)continue
   const n=Math.ceil(len/(rail?4.5:r.rail==='tram'?lacPas:9))
   let prev,above
   for(let i=0;i<=n;i++){
    const t=i/n,X=x+t*dx,Y=y+t*dy,z=terrain(X,Y)+(r.levels?r.levels[j-1]*(1-t)+r.levels[j]*t:0)+base
    const p=point(X,Y,z)
    if(i)tube(prev,p,rail?.024:.025,0x354752,Math.min(.95,.39+s*.024),.9,true)
    if(rail&&scale>3){
     const u=((d+t*len)/49)%1,top=point(X,Y,z+.58+2.25*(u-.5)**2)
     if(i)tube(above,top,.019,steel,.44,.8,true)
     if(i&&scale>5&&Math.floor((d+i*len/n)/6)!==Math.floor((d+(i-1)*len/n)/6))tube(p,top,.011,steel,.34,.8,true)
     above=top
    }
    prev=p
   }
   d+=len
  }
 }
 for(const r of list){
  if(r.kind==='wire'){wire(r);continue}
  const [x,y]=r.xy[0],floor=terrain(x,y)+.095+(r.lift||0),h=r.h||1
  const o=point(x,y,floor),pad=s*(r.kind==='support'?12:Math.max(4,r.arm||0))
  if(o[0]<-pad||o[0]>W+pad||o[1]<-pad||o[1]>H+proj*(h+1)+pad)continue
  const ux=Math.cos(r.angle||0),uy=Math.sin(r.angle||0)
  const p=(a,b,z)=>point(x+a*ux-b*uy,y+a*uy+b*ux,floor+z)
  function bar(a,b,z,A,B,Z,radius,col,min=.6,alpha=1){
   tube(p(a,b,z),p(A,B,Z),radius,col,min,alpha)
  }
  function pole(z,Z,radius,col,min=.62){bar(0,0,z,0,0,Z,radius,col,min)}
  function box(a,b,z,d,w,h,col,alpha=1){
   const b0=[p(a-d/2,b-w/2,z),p(a+d/2,b-w/2,z),p(a+d/2,b+w/2,z),p(a-d/2,b+w/2,z)]
   const b1=b0.map(([x,y,v])=>[x,y-h*proj,v])
   function face(A,B,C,D,g){
    const c=tint(col,g)
    tri(A,B,C,c,alpha);tri(A,C,D,c,alpha)
   }
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    if(b0[i][0]>b0[j][0])face(b0[i],b0[j],b1[j],b1[i],[.92,.81,.75,.91][i])
   }
   face(...b1,1.12)
  }
  switch(r.kind){
   case 'lamp':{
    const arm=Math.max(0,r.arm??(h>=6?1.18:.12))
    const led=r.lampType==='led'
    const mast=led?0x304550:h>7?0x566976:0x36545b
    if(lights&&m.night)lights.push([p(arm,0,h-.14),p(arm,0,.03),h,led])
    if(r.form){luminaireTram(r,(a,d,w,c)=>bar(...a,...d,w,c),box,scale>=4);break}
    pole(0,h-.31,h>7?.091:.075,mast,.76)
    pole(.6,h*.41,h>7?.116:.095,mast,.9)
    if(scale>4){
     pole(.66,.72,.125,silver)
     box(.073,0,.99,.048,.081,.29,dark)
    }
    pole(.03,.46,.137,dark)
    pole(.39,.54,.129,silver)
    if(arm>.21){
     let prev=p(0,0,h-.87)
     for(let j=1;j<=6;j++){
      const t=j/6,q=p(arm*t*t,0,h-.87*(1-t)*(1-t))
      tube(prev,q,.064,steel,.68);prev=q
     }
     if(h>7)bar(0,0,h-1.11,arm*.72,0,h-.08,.037,mast,.46)
     if(led){
      box(arm,0,h-.09,.81,.34,.09,0xfff8d3)
      box(arm,0,h,.86,.37,.09,mast)
     }else bar(arm-.22,0,h-.08,arm+.27,0,h-.08,.161,0xffe6a2,.89)
     if(!led)bar(arm-.25,0,h+.016,arm+.28,0,h+.016,.15,steel,.87)
     bar(arm-.19,-.08,h+.093,arm+.23,-.08,h+.093,.068,0xaabdc0,.41)
    }else{
     pole(h-.79,h-.69,.128,silver)
     pole(h-.56,h-.38,.225,dark)
     pole(h-.37,h-.10,.209,0xffeaac,1.17)
     for(const i of [-1,1])bar(0,i*.16,h-.38,0,i*.206,h-.06,.024,mast,.35)
     pole(h-.07,h,.246,mast,.99)
     pole(h+.04,h+.12,.105,steel)
    }
    break
   }
   case 'signal':
   case 'pedLight':{
    const ped=r.kind==='pedLight',hh=ped?.49:.9,w=ped?.29:.38
    pole(0,h-.11,.078,dark,.84)
    pole(0,.35,.129,steel)
    const shift=ped&&r.shared?.29:0
    if(shift)bar(0,0,h-.23,0,shift,h-.23,.059,dark)
    const lights=(t,small=false)=>{
     const f=small?.54:1
     box(.11,shift,t-hh*f,.29*f,w*f,hh*f,dark)
     bar(.12,shift,t-hh*f+.1*f,.12,shift,t-.11*f,w*f*.44,dark,.9)
     if((ux*m.sa+uy*m.ca)<-.13)return
     const n=ped?2:3
     for(let i=0;i<n;i++){
      const z=t-(.5+i)*hh*f/n
      bar(.26*f,shift,z+.087*f,.34*f,shift,z+.087*f,.085*f,0x18272c,.64)
      const col=i===0?0xf55647:i===1&&!ped?0x976440:0x347069
      tube(p(.315*f,shift,z),p(.34*f,shift,z),w*.254*f,col,Math.min(.93,s*.105*f),1,false,1.45)
     }
    }
    lights(h)
    if(!ped&&h>2.9&&scale>=6)lights(1.7,true)
    break
   }
   case 'pole':
    pole(0,h,.12,0x879594,.72)
    pole(.03,.53,.159,steel)
    pole(h-.41,h-.29,.155,dark)
    break
   case 'support':{
    const model=r.rail==='tram'?supportTram:catenaire
    model(r,floor,terrain,(a,d,w,col)=>tube(point(...a),point(...d),w,col,w>.09?.74:w>.03?.47:.325),scale>=5)
    break
   }
   case 'bench':{
    const w=bound(r.w||1.7,.75,4.2)
    for(const k of [-.35,.35]){
     box(0,w*k,0,.4,.105,.48,steel)
     if(r.back!==false)bar(-.16,w*k,.18,-.31,w*k,.86,.036,dark)
    }
    for(let i=-1;i<=1;i++)box(i*.164,0,.435,.144,w,.079,0xbd8452)
    if(r.back!==false)for(let i=0;i<2;i++)box(-.252-i*.031,0,.608+i*.145,.072,w,.121,0xbd895d)
    break
   }
   case 'shelter':{
    const w=bound(r.w||3,1.55,9),u=Math.max(h,2.24)
    box(-.49,0,.23,.06,w,u-.38,0x8dbdbb,.55)
    for(const sign of [-1,1])bar(-.47,w*.47*sign,0,-.47,w*.47*sign,u,.062,dark)
    box(-.24,0,.48,.31,w*.57,.105,0xc18957)
    box(0,0,u-.12,1.55,w+.26,.12,steel)
    box(.02,0,u,1.42,w+.14,.04,0xb7d2d1)
    box(.78,0,u-.18,.05,w+.24,.14,0x287a76)
    break
   }
   case 'hydrant':
    pole(0,.13,.166,dark);pole(.15,.83,.143,0xdd4c39);pole(.84,.9,.119,0xf48759)
    bar(0,-.165,.57,0,.165,.57,.089,steel)
    break
   case 'bin':
    pole(.07,.82,.22,0x4b7066,1.05);pole(.82,.88,.235,dark);pole(.89,.93,.158,0x243b37)
    break
   case 'recycling':
    box(0,0,0,.88,.86,1.13,0x3e8475);box(0,0,1.13,.91,.89,.16,0x8cb5a2)
    box(.45,0,.84,.04,.47,.14,dark)
    break
   case 'cycleRack':
    for(const k of [-.35,.35]){
     bar(k,-.34,.04,k,-.34,.82,.035,steel)
     bar(k,-.34,.82,k,.34,.82,.035,silver)
     bar(k,.34,.82,k,.34,.04,.035,steel)
    }
    break
   case 'bollard':
    pole(.04,h,.088,dark);pole(h-.18,h-.092,.094,light);break
   default:
    pole(0,Math.max(h,2.4),.065,steel)
    box(0,0,Math.max(h,2.4)-.51,.13,.52,.52,0x008475)
    box(0,0,Math.max(h,2.4)-.2,.15,.44,.14,0xffdf8d)
  }
 }
}

export function symbols(c,items,m,volume){
 if(!items.length||m.s<1.6)return
 c.save();c.lineCap='round'
 const col={lamp:'#3c5962',signal:'#bc4036',pedLight:'#116d62',shelter:'#478783',support:'#485566',bench:'#946e4c',hydrant:'#c84e41',bin:'#4f7c68',cycleRack:'#46757c'}
 for(const r of items){
  const [x,y]=r.xy[0]
  if(r.kind==='wire'){
   if(!volume){
    c.lineWidth=Math.max(.08,.99/m.s);c.strokeStyle=r.rail==='tram'?'#755028':'#445763'
    c.beginPath();c.moveTo(x,y)
    for(const pt of r.xy.slice(1))c.lineTo(...pt)
    c.stroke()
   }
   continue
  }
  const h=r.h||1
  if(volume&&m.layers.shadows&&m.s>=2.6){
   c.lineWidth=Math.max(.16,.88/m.s);c.strokeStyle='rgba(40,54,76,.22)'
   const a=m.ca+m.sa,b=m.ca-m.sa
   c.beginPath();c.moveTo(x,y);c.lineTo(x+a*h*.65,y+b*h*.65);c.stroke()
  }
  if(!volume&&r.kind==='support'&&r.metal&&m.s>=3.2){
   c.lineWidth=Math.max(.074,.86/m.s);c.strokeStyle='#475967'
   c.beginPath()
   for(const [a,b]of r.attach){
    c.moveTo(x,y);c.lineTo(a,b)
    if(r.span)c.lineTo(...r.span)
   }
   c.stroke()
  }
  c.save();c.translate(x,y);c.rotate(r.angle||0)
  if(volume){
   c.fillStyle='rgba(45,52,61,.19)';c.beginPath()
   c.ellipse(.09,.06,r.kind==='bench'?.39:.22,r.kind==='bench'?r.w*.56:.21,0,0,Math.PI*2);c.fill()
  }else{
   const w=Math.max(.26,2.45/m.s)
   c.strokeStyle='#fff9eb';c.fillStyle=col[r.kind]||'#45586a';c.lineWidth=Math.max(.092,1.12/m.s)
   c.beginPath()
   if(r.kind==='lamp'||r.kind==='support'||r.kind==='bin'||r.kind==='bollard'||r.kind==='hydrant'){
    if(r.kind==='lamp'&&r.arm){
     c.strokeStyle=col.lamp;c.moveTo(0,0);c.lineTo(r.arm,0);c.stroke()
     c.beginPath();c.strokeStyle='#fff9eb'
    }
    c.arc(0,0,w,0,Math.PI*2)
   }else if(r.kind==='bench')c.rect(-.22,-r.w*.5,.46,r.w)
   else if(r.kind==='shelter')c.rect(-.64,-r.w*.5,1.28,r.w)
   else c.rect(-w,-w,w*2,w*2)
   c.stroke();c.fill()
   if(r.kind==='lamp'){
    const d=r.arm??0
    c.fillStyle='#ffedab';c.strokeStyle=col.lamp;c.beginPath()
    if(r.form==='dalle')c.rect(d-w*.86,-w*.45,w*1.72,w*.9)
    else c.arc(d,0,w*.64,0,Math.PI*2)
    c.fill();c.stroke()
   }
  }
  c.restore()
 }
 c.restore()
}
