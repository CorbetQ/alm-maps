import {aqua,tournesol} from './sports-eau.js'
// Les fonctions utilisent les mêmes unités que la peinture des sols, en mètres.
import {gradins,salles} from './sites-sportifs.js'
import {proches} from './sports-sol.js'
export {terrains} from './sports-sol.js'
const blanc=0xfffaeb,acier=0x344c5c,alu=0x9caab0,orange=0xe27142,vert=0x28726b
function local(z,x,y,a,base){
 const u=Math.cos(a),v=Math.sin(a)
 const p=(s,d,h)=>{
  const X=x+u*s-v*d,Y=y+v*s+u*d
  return [X,Y,(base??z.z(X,Y))+h]
 }
 const box=(s,d,h,l,w,t,k)=>z.box(...p(s,d,h),l,w,t,k,a)
 const bar=(i,j,h,b,c,d,w,k)=>z.bar(p(i,j,h),p(b,c,d),w,k,4)
 return {p,box,bar}
}
function accessories(z,t){
 const [id,k,x,y,a,L,W,l,w,n,,,R]=t
 const A=l/2,B=w/2
 const detail=z.aerial?z.m.s>=4.2:z.close(x,y,74)
 const {p,box,bar}=local(z,x,y,a)
 const post=(x,y,h,r=.052,c=acier)=>bar(x,y,-.09,x,y,h,r,c)
 function net(x,b,h,col=acier){
  post(x,b,h+.08,.061);post(x,-b,h+.08,.061)
  bar(x,-b,h,x,b,h,.038,blanc)
  if(detail){
   for(let j=1;j<=4;j++)bar(x,-b,h*j/5,x,b,h*j/5,.014,col)
   const N=Math.ceil(b*2.35)
   for(let i=1;i<N;i++)post(x,(i/N-.5)*b*2,h,.013,col)
  }
 }
 function hoop(side,inset=0){
  const u=side*(A+.44-inset),q=side*(A-1.3-inset),r=q-side*.275
  post(u,0,3.54,.088,acier)
  bar(u,0,3.48,q,0,3.48,.068,acier)
  bar(u,0,2.52,q,0,3.46,.06,acier)
  box(q,0,2.94,.09,1.8,1.05,blanc)
  if(detail){
   box(q-.06*side,0,3.075,.035,.61,.475,orange)
   box(q-.08*side,0,3.12,.035,.522,.39,blanc)
  }
  for(let i=0,N=detail?10:5;i<N;i++){
   const j=i*2*Math.PI/N,k=(i+1)*2*Math.PI/N
   bar(r+.23*Math.cos(j),.23*Math.sin(j),3.05,r+.23*Math.cos(k),.23*Math.sin(k),3.05,.024,orange)
   if(detail&&!(i%2))bar(r+.23*Math.cos(j),.23*Math.sin(j),3.05,r+.14*Math.cos(j),.14*Math.sin(j),2.71,.011,blanc)
  }
 }
 function goal(s,b,h,d){
  const u=A*s,q=u+d*s
  for(const side of [-b,b]){
   post(u,side,h,.067,blanc)
   if(detail){
    bar(q,side,.06,u,side,.06,.035,alu)
    bar(q,side,.06,q,side,h*.8,.034,alu)
    bar(q,side,h*.8,u,side,h,.034,alu)
   }
  }
  bar(u,-b,h,u,b,h,.067,blanc)
  if(detail){
   for(let j=-b;j<=b;j+=.46){
    bar(q,j,.04,q,j,h*.8,.015,blanc)
    bar(q,j,h*.8,u,j,h,.015,blanc)
   }
   for(let i=0;i<5;i++)bar(q,-b,h*.2*i,q,b,h*.2*i,.016,blanc)
  }
 }
 switch(k){
  case 'foot':case 'hand':case 'multi':case 'hockey':
   for(const s of [-1,1]){
    goal(s,k==='foot'&&l>=80?3.66:k==='foot'&&l>=50?2.75:1.5,k==='foot'&&l>=80?2.44:2,k==='foot'&&l>=80?1.8:1)
    if(k==='multi')hoop(s,-.75)
    if(k==='foot'&&l>=75&&detail)for(const j of [-1,1]){
     post(s*A,j*B,1.54,.032,blanc)
     z.tri(p(s*A,j*B,1.54),p(s*A-.42,j*B+.11,1.37),p(s*A,j*B,1.18),orange)
    }
   }
   if(k==='multi'&&l>=12&&w>7){
    // Garde-corps bas et pare-ballons en fond de terrain.
    for(const j of [-1,1]){
     for(const side of [-1,1])box(j*(A+.16),side*(B+1.75)/2,.05,.09,Math.max(.35,B-1.75),.7,vert)
     for(const h of [.9,3.8])bar(j*(A+.16),-B,h,j*(A+.16),B,h,.043,acier)
     for(const f of [-1,-.48,.48,1])post(j*(A+.16),B*f,3.8)
     if(detail)for(let h=1.38;h<3.8;h+=.46)bar(j*(A+.16),-B,h,j*(A+.16),B,h,.013,alu)
     for(const f of [-1,1])box(f*(A/2+.5),B*j,.035,A-1,.105,.62,vert)
    }
   }
   break
  case 'rugby':
   for(const s of [-1,1]){
    for(const j of [-1,1]){
     post(A*s,j*2.8,8.4,.073,blanc)
     box(A*s,j*2.8,0,.33,.33,1.55,0x245d86)
    }
    bar(A*s,-2.8,3,A*s,2.8,3,.072,blanc)
   }
   break
  case 'basket':case 'demi':hoop(-1);if(k!=='demi')hoop(1);break
  case 'tennis':case 'padel':case 'volley':case 'beach':
   net(0,B+(k==='padel'?0:.44),k==='tennis'?.96:k==='padel'?.91:2.33)
   if(k==='padel')for(const s of [-1,1]){
    for(let i=-2;i<=2;i++)post(A*s,B*.5*i,3.2)
    bar(A*s,-B,3.2,A*s,B,3.2,.06,acier)
    if(z.pane)z.pane(p(A*s,-B,0),p(A*s,B,0),p(A*s,B,3.15),p(A*s,-B,3.15),0x6daeb2,.24)
   }
   break
  case 'bassin':
   for(let i=1;i<n;i++){
    const d=w*i/n-B
    bar(-A,d,.067,A,d,.067,.062,i%2?0xf9cb42:blanc)
    if(detail)for(const j of [-1,1])bar(j*A,d,.069,j*(A-4),d,.069,.069,orange)
   }
   if(n)for(let i=0;i<n;i++){
    const d=(i+.5)*w/n-B
    box(-A-.19,d,0,.43,.47,.42,blanc)
    box(-A-.19,d,.42,.55,.55,.084,0x2989ad)
   }
   break
  case 'table':
   box(0,0,.704,2.74,1.525,.06,0x347993)
   for(const i of [-1,1])box(i*.87,0,-.04,.17,1.17,.77,alu)
   box(0,0,.764,.03,1.8,.152,blanc);break
  case 'fitness':{
   const high=t[11]==='horizontal_bar'||t[11]==='horizontal_ladder'
   if(!t[11])break
   const h=high?2.15:t[11]==='balance_beam'?.36:1.14
   for(const v of high?[0]:[-.34,.34]){
    for(const i of [-1,1])post(i*.67,v,h,.065,vert)
    bar(-.67,v,h,.67,v,h,.045,orange)
   }
   break
  }
  case 'projecteur':
   post(0,0,12,.14,alu);box(0,0,11.44,.24,2.2,.83,acier)
   for(const j of [-.7,0,.7])box(.13,j,11.53,.1,.59,.65,blanc)
   break
  case 'green':
   post(0,0,1.88,.027,blanc)
   z.tri(p(0,0,1.87),p(.58,.14,1.71),p(0,0,1.52),orange)
   break
  case 'boules':
   if(L<30&&W<14&&R.length===8){
    for(const j of [-1,1]){
     box(0,j*B,-.02,l,.11,.135,0x8c684e)
     box(j*A,0,-.02,.11,w,.135,0x8c684e)
    }
   }
   break
 }
}
// Les tribunes sont ouvertes côté pelouse. Les longs pans restent horizontaux
// et les fondations descendent sous le terrain sur les bords en pente.
function stand(z,id,x,y,a,L,D,H,kopa=false){
 const base=z.level(x,y),{p,box,bar}=local(z,x,y,a,base)
 const detail=!z.aerial||z.m.s>2.45
 const back=-D*.5,front=D*.5,stage=Math.min(H*.63,D*.52)
 const tone=kopa?0x303741:0x426781,roof=id===44284433?0x69717d:0xabb9c3
 if(z.aerial)z.code=z.codes.get(id)||0
 box(0,back+.44,-2,L,.88,H+1.55,tone)
 box(0,0,-1.7,L,D,.98+1.12,0xadb7b9)
 const n=detail?Math.max(4,Math.min(30,Math.floor(D/.86))):5
 for(let i=0;i<n;i++){
  const h=stage*(i+1)/n,d=front-D*(i+.5)/n
  box(0,d,.29,L,D/n+.01,h,i%2?tone:kopa?0x505664:0x627d8b)
  if(detail){
   box(0,d,.3+h,L,.115,.22,kopa?0x1d2634:0x355d7a)
   if(i%4===0)box(0,d+D/(2*n),h+.21,L,.11,.11,blanc)
  }
 }
 const count=Math.max(2,Math.round(L/11))
 for(let i=0;i<=count;i++){
  const u=(i/count-.5)*(L-.55)
  box(u,back+.69,.21,.23,.23,H-.25,alu)
  if(i&&i<count){
   const w=Math.min(.59,L*.055)
   z.quad(p(u-w,front,.39+stage/n),p(u+w,front,.39+stage/n),p(u+w,back,.39+stage),p(u-w,back,.39+stage),0xdbd6c6)
  }
  if(detail){
   bar(u,back+1,H*.68,u,front-.45,H-.28,.12,acier)
   bar(u,back+.36,H-.41,u,front-.45,H-.41,.12,acier)
  }
 }
 box(0,0,H-.34,L+.56,D+.64,.34,roof)
 box(0,front+.27,H-.59,L+.7,.24,.63,blanc)
 if(detail){
  for(let i=-L/2;i<L/2;i+=Math.max(3,L/28))box(i,0,H,.117,D+.49,.076,0xd3dadb)
  for(const j of [-1,1])box(j*(L/2-.06),0,-1,.21,D,stage*.74+1,tone)
 }
 if(kopa){
  const n=Math.round(L/2.5)
  for(let j=0;j<n;j++){
   const u=L*((j+.5)/n-.5)
   box(u,back-.08,.21,L/n-.081,.22,H*.78,j%3?0x404a55:0x596370)
   box(u,back-.23,H*.38,L/n-.022,.25,H*.19,0x628293)
  }
  for(const j of [-1,1]){
   bar(j*.33*L,front-.21,H-.79,j*.33*L+L*.08,front-.21,H-.79,.18,blanc)
  }
 }
}
const KOPA=[19576128,44282390,44284109,44284210,44284433]
function stade(z,done){
 const X=1822.414,Y=1068.51,a=.394
 if(z.aerial?!z.inView(X,Y,124,28):!z.close(X,Y,245))return
 if(KOPA.includes(z.m.selected))return
 for(const id of KOPA)done.add(id)
 const {p,box}=local(z,X,Y,a)
 for(const [id,u,v,da,l,d,h]of [
  [19576128,0,-57.1,0,185,34.3,22.1],
  [44282390,-75.5,0,-Math.PI/2,80,34,16],
  [44284210,75.5,0,Math.PI/2,80,34,19],
  [44284433,0,52.4,Math.PI,116,24.3,15]
 ]){
  const [x,y]=p(u,v,0)
  stand(z,id,x,y,a+da,l,d,h,true)
 }
 for(const s of [-1,1]){
  box(0,s*37.9,.05,110,.2,.91,0x2d4559)
  box(s*56.6,0,.05,.2,67,.91,0x294357)
  for(const j of [-1,1])box(27*j,s*37.72,.38,16,.22,.35,blanc)
  box(s*10,36.64,.01,8.2,1.32,.68,0x34465a)
  box(s*10,36.95,1.95,8.2,1.89,.12,alu)
  box(s*10,37.59,.66,8.2,.1,1.34,acier)
 }
}
export function sports3D(z){
 const {m}=z,L=m.layers
 if(!active3D(L))return
 const range=z.aerial?z.range:122
 if(L.buildings){
  const done=new Set()
  stade(z,done)
  tournesol(z,done)
  aqua(z)
  for(const r of gradins){
   const [id,x,y,,l]=r
   if(m.selected===id||!(z.aerial?z.inView(x,y,l*.61,20):z.close(x,y,125+l*.5)))continue
   stand(z,...r);done.add(id)
  }
  if(done.size)z.F.bati=z.F.bati.filter(f=>!done.has(f.id))
  if(z.aerial)z.code=0
  for(const [id,x,y,a,l,h,pool]of salles){
   if(id===17961197||id===4169699)continue
   if(m.selected===id||!(z.aerial?z.inView(x,y,l*.45,22):z.close(x,y,114)))continue
   const {box}=local(z,x,y,a,z.level(x,y)),length=Math.min(l*.74,25),top=Math.min(h*.71,5.6)
   // Les volumes des salles sont conservés. Une lame claire protège le bandeau vitré.
   box(0,-.16,top-1.08,length,.34,1.02,pool?0x449cb0:0x477084)
   box(0,-.55,top,length,.97,.135,pool?0xf1eddc:0xc2c9ca)
   for(let u=-length*.5;u<length*.5;u+=2.5)box(u,-.28,top-1.1,.084,.26,1.16,alu)
  }
 }
 if(!L.furniture)return
 proches(m,range,t=>{
  if(z.aerial&&!z.inView(t[2],t[3],Math.max(t[5],t[6])*.62+3,18))return
  if(z.aerial&&m.s<1.35&&t[5]<32)return
  accessories(z,t)
 })
}
function active3D(L){return !(L.photo||L.groundPhoto||L.recorded||L.heights)}
