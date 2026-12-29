// Édifices de l'est au millésime 1925. Axes locaux en mètres, y vers le sud.
// Sources, dates et limites de la restitution dans Est1925.md.
import {color} from './formes.js'

const pierre=0xe6d2b2,clair=0xffedd0,socle=0xa79983,ardoise=0x465b73,
 bois=0x744132,ombre=0x243d50,verre=0x657980,laiton=0xd6ac60
const pi=Math.PI,signes=[-1,1]
const rectangle=(x,y,l,d)=>[[x-l/2,y-d/2],[x+l/2,y-d/2],[x+l/2,y+d/2],[x-l/2,y+d/2]]

function volume(g,x,y,l,d,h,pente,c=pierre,hip=false){
 g.socle(rectangle(x,y,l,d))
 g.box(x,y,-1.7,l,d,h+1.7,c)
 g.box(x,y,-.55,l+.2,d+.2,1.18,socle)
 g.box(x,y,h-.32,l+.3,d+.31,.34,clair)
 if(pente)g.toit(x,y,h,l+.49,d+.49,pente,ardoise,hip)
}

// Anneaux horizontaux pour les chœurs, les calottes et les flèches.
// Pas de triangles dégénérés au sommet.
function rond(g,x,y,n,k,cercles,phase=0){
 const {z,p}=g
 for(let i=0;i<n;i++){
  const a=phase+2*pi*i/n,b=phase+2*pi*(i+1)/n
  const point=([r,h],t)=>p(x+r*Math.cos(t),y+r*Math.sin(t),h)
  const c=color(k,.93+.14*Math.sin(a)-.08*Math.cos(a))
  for(let j=1;j<cercles.length;j++){
   const u=cercles[j-1],v=cercles[j]
   if(v[0])z.quad(point(u,a),point(u,b),point(v,b),point(v,a),c)
   else z.tri(point(u,a),point(u,b),point(v,a),c)
  }
 }
}

function baie(g,x,y,h,l,d,a=0,c=ombre){
 const {plaque,detail}=g
 plaque(x,y,h,a,l,d,clair)
 const u=-Math.sin(a),v=Math.cos(a)
 plaque(x+u*.026,y+v*.026,h+.16,a,l-.32,d-.29,c)
 if(detail===2&&c!==bois){
  g.box(x+u*.05,y+v*.05,h+.16,.088,.08,d-.29,clair,a)
  g.box(x+u*.05,y+v*.05,h+d*.62,l-.26,.08,.105,clair,a)
 }
}

function briancon(g){
 const {box,detail,toit}=g
 // Les travées centrales et les deux pavillons encadrent la façade ouest.
 volume(g,-10.65,8.5,12,43,14.2,0)
 volume(g,6.1,-15.8,31,11.8,14.2,5.25,pierre,true)
 for(const [x,y,l,d] of [[-12.5,-13,9.5,10],[-8,31.2,18.6,8.35],[27.3,-12.1,12.4,14]]){
  volume(g,x,y,l,d,14.4,7.3,0xe0c49f,true)
  for(const s of signes)box(x+s*l*.38,y,16,1.12,1.22,5.36,0xa3694d)
 }
 // Toit de l’aile longue, faîtage nord-sud.
 const a=-16.96,b=-4.35
 g.quad(0x415369,[a,-11,14.19],[a,30.2,14.19],[-10.6,30.2,19.65],[-10.6,-11,19.65])
 g.quad(0x566a7e,[b,-11,14.19],[b,30.2,14.19],[-10.6,30.2,19.65],[-10.6,-11,19.65])
 for(const s of signes){
  const x=-10.65+s*6
  box(x,8.5,.1,1.35,10.05,14.45,0xf2dab1)
  toit(x,8.5,14.51,7.5,10.44,6.5)
  for(const h of [4.5,9.36,13.66]){
   box(x,8.5,h,.32,37.5,.29,clair)
   box(x+s*.68,8.5,h,.23,10.19,.25,clair)
  }
 }
 if(!detail)return
 for(const s of signes){
  for(let j=-4;j<=4;j++){
   const y=8.5+j*3.64,x=-10.65+s*(Math.abs(j)<=1?6.73:6.04)
   for(const h of [.9,5.32,10.34])baie(g,x,y,h,1.85,3.04,-s*pi/2,h===.9&&!j?bois:ombre)
   if(j===0||Math.abs(j)===3){
    box(x-s*1.35,y,14.31,2.95,2.11,1.68,pierre)
    toit(x-s*1.35,y,15.95,3.44,2.51,1.1)
    baie(g,x+s*.16,y,14.42,1.49,1.61,-s*pi/2)
   }
  }
  for(const [x,y,d,n]of [[6,-15.8,11.8,6],[27.3,-12.1,14,3],[-8,31.2,8.35,4]])
   for(let j=0;j<n;j++)for(const h of [.9,5.32,10.34])
    baie(g,x+3.83*(j-(n-1)/2),y+s*(d/2+.03),h,1.84,2.98,s===1?0:pi)
 }
 for(const x of [1.73,9.3,17.1]){
  box(x,-10.07,14.22,1.98,2.28,1.92,pierre)
  toit(x,-10.07,16.14,2.46,2.5,1.22)
  baie(g,x,-8.89,14.36,1.38,1.63)
 }
 for(const v of [-13,31.2])for(const h of [.9,5.32,10.34])
  for(const s of signes)baie(g,v<0?-17.29:-17.34,v+s*1.72,h,1.79,2.94,pi/2)
 box(-18,8.5,.02,3.2,10.54,.51,socle)
 box(-17.8,8.5,4.41,1.6,10.4,.31,clair)
 if(detail===2){
  for(let i=-12;i<=12;i++)box(-18.44,8.5+i*.42,4.71,.075,.075,.99,ombre)
  box(-18.44,8.5,5.69,.097,10.24,.096,ombre)
 }
}

function tour(g,x,y,w,h,r,forme,c=pierre){
 const {box,detail}=g
 box(x,y,-1,w,w,h+1,c)
 const toit=forme==='dome'?[[w*.53,h],[w*.49,h+r*.38],[w*.37,h+r*.75],[w*.23,h+r*.92],[0,h+r]]:
  [[w*.72,h],[w*.48,h+.85],[0,h+r]]
 if(r)rond(g,x,y,forme==='dome'?16:8,ardoise,toit,pi/8)
 for(const H of [h-5.8,h-.38])box(x,y,H,w+.48,w+.48,.38,clair)
 if(!detail)return
 for(const s of signes)for(const d of signes){
  arc(g,x+s*w*.196,y+d*(w/2+.03),h-4.9,w*.29,3.13,d>0?0:pi)
  arc(g,x+d*(w/2+.03),y+s*w*.196,h-4.9,w*.29,3.13,-d*pi/2)
 }
 if(!r)return
 g.bar([x,y,h+r-.16],[x,y,h+r+1.65],.073,ombre)
 g.bar([x,y-.53,h+r+1],[x,y+.53,h+r+1],.064,ombre)
}

function dagueniere(g){
 nef(g,-5,.4,39.6,14.9,12.7,5.9,0xc3ac8f)
 retour(g,13.2,0,10.4,23.85,11,5.7)
 rond(g,17.1,0,16,pierre,[[6.52,-1],[6.52,10.45]])
 rond(g,17.1,0,16,ardoise,[[6.78,10.45],[0,15.44]])
 tour(g,-21.74,.4,6.73,24.6,7.1,'fleche',0xb69b77)
 if(g.detail){
  portail(g,-25.16,.4,3.48,5.54)
  fronton(g,-25.11,.4,7.2,6.67,1.98)
  for(const s of signes)for(let i=0;i<5;i++){
   const x=-20+i*6.28
   arc(g,x,.4+s*7.5,3.02,2.45,7,s>0?0:pi)
   g.box(x-3.1,.4+s*7.66,.25,.83,.94,11.8,clair)
  }
 }
}

// Pignons fermés en maçonnerie, couverture suivant le faîtage. Les toits
// en retour ne reprennent pas le faîtage de la nef.
function pignon(g,x,y,w,h,t,k=pierre){
 g.z.tri(g.p(x,y-w/2,h),g.p(x,y+w/2,h),g.p(x,y,h+t),k)
}
function nef(g,x,y,l,w,h,t,c=pierre){
 volume(g,x,y,l,w,h,0,c)
 const a=x-l/2-.23,b=x+l/2+.23
 for(const s of signes){
  const u=y+(w/2+.28)*s
  g.quad(s>0?0x51677e:0x394b60,[a,u,h],[b,u,h],[b,y,h+t],[a,y,h+t])
  pignon(g,x+s*l/2,y,w,h,t,c)
 }
 if(g.detail)g.bar([a,y,h+t],[b,y,h+t],.11,0x768395)
}
function retour(g,x,y,w,d,h,t){
 volume(g,x,y,w,d,h,0)
 const r=w/2+.22,a=y-d/2-.21,b=y+d/2+.21
 for(const s of signes){
  const v=y+d/2*s
  g.quad(s>0?0x51677e:0x394b60,[x+r*s,a,h],[x+r*s,b,h],[x,b,h+t],[x,a,h+t])
  g.z.tri(g.p(x-w/2,v,h),g.p(x+w/2,v,h),g.p(x,v,h+t),pierre)
  if(g.detail)baie(g,x,v+s*.04,2.4,2.1,h-3,s>0?0:pi)
 }
}
function arc(g,x,y,h,l,d,a,c=ombre){
 baie(g,x,y,h,l,d,a,c)
 const {z,p}=g,co=Math.cos(a),si=Math.sin(a)
 const q=(u,v)=>p(x+co*u-.054*si,y+si*u+.054*co,h+d-.14+v)
 const r=(l-.32)/2
 for(let i=0;i<6;i++){
  const t=i*pi/6,b=t+pi/6
  const p1=q(r*Math.cos(t),r*Math.sin(t)),p2=q(r*Math.cos(b),r*Math.sin(b))
  z.tri(q(0,0),p1,p2,c)
  z.quad(p1,p2,q((r+.17)*Math.cos(b),(r+.17)*Math.sin(b)),q((r+.17)*Math.cos(t),(r+.17)*Math.sin(t)),clair)
 }
}
function fronton(g,x,y,w,h,t){
 g.box(x,y,h-.27,.59,w+.36,.34,clair)
 pignon(g,x-.2,y,w,h,t,0xe4caa5)
 for(const s of signes)g.bar([x-.25,y+s*w/2,h],[x-.25,y,h+t],.2,clair,5)
}
function portail(g,x,y,w,h){
 g.box(x-.4,y,-.55,1.53,w+2.35,.8,socle)
 arc(g,x-.045,y,.21,w,h,pi/2,bois)
 for(const s of signes)g.box(x-.14,y+s*(w/2+.26),.18,.43,.45,h+.1,clair)
 g.box(x-.12,y,.21,.13,.11,h-.23,0x482d25)
}

// Les églises de la levée présentent leur façade au sud. La Bohalle
// possède une nef unique, Saint-Mathurin un portique et deux bas-côtés.
function levee(g,mathurin){
 const {box,detail,bar}=g
 const h=mathurin?16.2:13.9,w=mathurin?13.5:14.1,x=mathurin?-21:-26.4
 const end=mathurin?21.9:17.2
 nef(g,(x+end)/2,0,end-x,w,h,4.35)
 rond(g,end,0,18,pierre,[[6.52,-2],[6.52,h-1]])
 rond(g,end,0,18,ardoise,[[6.84,h-1],[0,h+3.54]])
 if(mathurin){
  for(const s of signes){
   volume(g,.45,s*9.54,42.9,6.65,10,0,0xdbbf99)
   const d=s*13.21
   for(const u of [-21,21.9])g.z.tri(g.p(u,d,10),g.p(u,s*6.32,10),g.p(u,s*6.32,14.14),0xdbbf99)
   g.quad(s>0?0x52667c:0x3c5166,[-21.18,d,10],[22.08,d,10],[22.08,s*6.32,14.14],[-21.18,s*6.32,14.14])
  }
 }else{
  volume(g,14.9,0,10.5,23.72,7.15,3.98,pierre,true)
  for(const s of signes)for(let i=0;i<5;i++){
   const u=-14.71+i*5.87
   box(u,s*8.46,-1.7,.95,3.13,8.52,0xc3ac92)
   if(detail)bar([u,s*7.06,12.83],[u,s*9.79,6.72],.69,clair,4)
  }
 }
 const tx=x+4.4,t=mathurin?32.8:26.3,b=mathurin?8.21:7.75
 tour(g,tx,0,b,t,mathurin?4.7:2.61,'dome',0xe8cda7)
 if(mathurin){
  box(tx,0,t-10.43,b+.42,b+.42,.34,clair)
  rond(g,tx,0,10,ardoise,[[1.65,t+3.78],[1.32,t+6.32],[0,t+7.61]])
  bar([tx,0,t+7.42],[tx,0,t+8.8],.088,ombre)
 }
 const prof=mathurin?5.7:2.32,large=mathurin?13.44:7.92
 const hx=mathurin?10.3:8
 box(x-prof*.5,0,-1.82,prof+.81,large+.6,2.17,socle)
 box(x-prof*.5,0,hx-.37,prof,large,.48,clair)
 g.toit(x-prof*.5,0,hx,prof+.45,large+.36,2.66,ardoise,false)
 fronton(g,x-prof-.21,0,large,hx,2.66)
 for(let i=0;i<(mathurin?4:2);i++){
  const v=mathurin?(i-1.5)*3.84:(i-.5)*6.32
  bar([x-prof+.51,v,.32],[x-prof+.51,v,hx],mathurin?.65:.44,pierre,10)
  box(x-prof+.51,v,hx-.95,1.51,1.51,.59,clair)
  box(x-prof+.51,v,.33,1.47,1.47,.85,clair)
 }
 if(!detail)return
 portail(g,x,0,3.84,5.25)
 if(mathurin)for(const s of signes)arc(g,-21.06,s*9.41,2.32,1.95,5.36,pi/2)
 if(!mathurin)fronton(g,x-.21,0,w,h,4.4)
 for(let j=-1;j<=1;j++){
  arc(g,x-.045,j*3.48,mathurin?12.42:10,1.62,2.8,pi/2,verre)
  if(mathurin)for(const s of signes){
   arc(g,tx+s*(b/2+.04),j*2.35,t-9.78,1.68,2.93,-s*pi/2)
   arc(g,tx+j*2.35,s*(b/2+.04),t-9.78,1.68,2.93,s>0?0:pi)
  }
 }
 for(const s of signes){
  const a=s>0?0:pi
  const v=(mathurin?12.92:w/2+.043)*s
  for(let j=0;j<(mathurin?7:4);j++){
   const u=mathurin?-17.6+j*5.99:-11.84+j*5.89
   arc(g,u,v,3,mathurin?1.99:2.54,mathurin?4.83:7.74,a,verre)
   if(mathurin)box(u-2.95,s*12.98,.2,.53,.42,9.52,clair)
  }
 }
 bar([tx-b/2-.02,0,t-(mathurin?12.3:8.7)],[tx-b/2-.13,0,t-(mathurin?12.3:8.7)],1.02,clair,16)
}

// Dimensions locales des nefs, volumes annexes et tours. Les profils ont
// été lus séparément. Le cadrage du bourg ne sert pas au calage des tours.
const profils={
 andard:{nef:[-1,0,29.8,10.35,7.55,5.72],retour:[5.3,.34,10.8,20.5,7.72,4.12],tour:[4,9,6.2,15.92,9.54],baies:[-12.5,4.46,3]},
 brain:{nef:[-6.46,.65,27.23,14.24,9.88,5.51],retour:[5.56,-1.61,12.6,19.4,8.29,4.21],tour:[9.6,5.1,6.33,16.3,14.24],baies:[-17.26,4.31,4]},
 corne:{nef:[-.87,.31,34.4,12.96,9.81,7.1],tour:[1.23,3.83,6.39,17.89,6.84],baies:[-15.35,5.61,6]},
 baune:{nef:[-.32,.38,31.7,11.43,11.7,6.12],retour:[3.8,.22,10.04,23.74,11.73,5.73],tour:[-19.1,.42,6,24,13.43],baies:[-13.48,5,3]},
 foudon:{nef:[-3.66,.25,28.63,9.33,5.83,4.62],retour:[8.54,.48,6.25,18.3,5.87,3.65],tour:[7.85,.13,5.84,14.72,10.99],baies:[-14.4,5.35,4]},
 sarrigne:{nef:[.19,-1.43,21.03,9.72,8.63,5.03],tour:[-11.78,-1.42,5.35,15.93,0],baies:[-6.93,4.77,4]}
}
function bourg(g,id){
 const {box,detail}=g,{nef:n,retour:r,tour:t,baies:f}=profils[id]
 const [x,y,l,w,h]=n,[tx,ty,b,H,T]=t
 nef(g,...n,id==='corne'?0xd3b596:pierre)
 if(r)retour(g,...r)
 if(id==='brain'){
  volume(g,14.3,1.1,11.55,14.24,7.35,4.32,pierre,true)
  volume(g,-20.71,.56,2.2,5.61,5.38,1.64)
  fronton(g,-21.89,.56,5.71,5.38,1.64)
 }
 if(id==='baune')volume(g,12,-6.61,7.41,6.21,6.32,2.86)
 if(id==='foudon')volume(g,12.6,-5.86,6.61,5.95,4.69,3.25)
 if(id==='sarrigne'){
  // Chevet plat. L'annexe sud est plus basse, il n'y a pas de transept.
  volume(g,5.39,6.69,7.04,6.23,4.22,2.71)
  box(tx,ty,H,b+.51,b+.51,.45,clair)
  box(tx,ty,H+.46,b-.49,b-.49,.12,ardoise)
 }
 tour(g,...t,'fleche',id==='corne'?0xbb8964:id==='andard'?0xf1d3a6:pierre)
 if(id==='andard'){
  box(tx,ty,H-3.86,b+.07,b+.07,3.94,ardoise)
  volume(g,tx,ty,8.33,8.71,3.52,2.57,pierre,true)
 }
 if(!detail)return
 if(id==='baune'||id==='sarrigne'){
  portail(g,tx-b/2,ty,2.93,4.83)
  for(const s of signes)for(const v of signes){
   box(tx+s*(b/2-.19),ty+v*(b/2-.17),0,.86,.92,H-.34,clair)
   if(id==='baune')rond(g,tx+s*b*.46,ty+v*b*.46,6,ardoise,[[.74,H-.33],[0,H+3.62]])
  }
 }else portail(g,id==='brain'?-21.83:x-l/2,y,2.58,3.67)
 for(const s of signes){
  const v=y+s*(w/2+.046)
  for(let i=0;i<f[2];i++){
   const u=f[0]+i*f[1]
   if(Math.abs(u-tx)<b/2+1&&Math.abs(v-ty)<b/2+1)continue
   arc(g,u,v,h*.29,Math.min(w*.2,2.12),h*.47,s>0?0:pi)
   box(u-f[1]*.45,v,.19,.57,.98,h*.86,clair)
  }
 }
 if(id==='corne'||id==='sarrigne'){
  g.bar([tx-b/2-.05,ty,H-7.3],[tx-b/2-.16,ty,H-7.3],.74,ombre,12)
  g.bar([tx-b/2-.19,ty,H-7.3],[tx-b/2-.19,ty,H-6.69],.048,laiton)
 }
}

// Façade de la carte Morlet de 1912. L’attribution de la parcelle d’angle
// reste une hypothèse de perspective, sans enseigne affirmée pour 1925.
function hotel(g){
 const {box,toit,detail,bar}=g
 volume(g,.05,1.02,19.73,10.36,7.43,4.35,0xe7d2ab,true)
 volume(g,-3.87,-5.56,11.89,3.54,6.93,2.1,0xdac6a7,true)
 for(const x of [-7.65,7.65])box(x,.35,9.21,1.04,1.28,3.9,0xc0ad8e)
 for(const x of [-8.28,0,8.28]){
  box(x,4.93,7.28,1.47,2.66,1.8,pierre)
  toit(x,4.94,9.08,1.93,2.93,.79)
  if(detail)baie(g,x,6.3,7.51,1.12,1.38)
 }
 if(!detail)return
 for(const h of [3.42,6.92])box(0,6.31,h,19.85,.19,.18,clair)
 for(const x of [-9.5,9.5])for(let i=0;i<12;i++)
  box(x,6.25,.44+i*.54,.64+i%2*.25,.22,.46,clair)
 for(let i=0;i<5;i++){
  const x=(i-2)*4.11
  baie(g,x,6.25,i===2?.22:.78,1.65,i===2?2.93:2.41,0,i===2?bois:ombre)
  baie(g,x,6.25,i%4?4.31:3.72,1.72,i%4?2.12:2.71)
  for(const s of signes){
   if(i!==2)box(x+s*1.14,6.28,.93,.6,.16,2.14,0xb7b9a2)
   if(i%4)box(x+s*1.17,6.28,4.45,.65,.16,1.88,0xb7b9a2)
  }
  if(i%4===0){
   box(x,6.67,3.42,2.47,1.03,.22,clair)
   box(x,7.08,4.52,2.46,.078,.088,ombre)
   for(let j=-5;j<=5;j++)box(x+j*.23,7.08,3.53,.042,.049,1,ombre)
  }
 }
 for(const v of [-1.6,2.61])for(const h of [.84,4.11])baie(g,-9.87,v,h,1.66,2.35,pi/2)
 bar([-5.91,6.27,5.92],[-5.91,7.16,5.92],.049,ombre)
 box(-5.91,7.16,5.48,.29,.26,.44,laiton)
}

function abords(g,id){
 const {z,p,detail}=g
 if(!z.level)return
 const q=(x,y,h)=>{
  const [a,b]=p(x,y)
  return [a,b,z.level(a,b)+h]
 }
 // Les allées suivent le relief. Pas de surface horizontale flottante.
 function allee(points,w){
  const pos=[]
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i]
   const n=Math.ceil(Math.hypot(u-x,v-y)/4)
   for(let j=0;j<n;j++)pos.push([x+(u-x)*j/n,y+(v-y)*j/n])
  }
  pos.push(points[points.length-1])
  const paire=pos.map(([x,y],i)=>{
   const a=pos[i-1]||pos[i],b=pos[i+1]||pos[i]
   const t=Math.atan2(b[1]-a[1],b[0]-a[0])
   const u=w*.5*Math.sin(t),v=-w*.5*Math.cos(t)
   return [q(x+u,y+v,.095),q(x-u,y-v,.095)]
  })
  for(let i=1;i<paire.length;i++)z.quad(...paire[i-1],paire[i][1],paire[i][0],0xd8c6a9)
 }
 function arbre(x,y,r){
  if(z.m?.layers?.trees===false)return
  const [u,v,h]=q(x,y,0)
  z.box(u,v,h-.43,.45,.45,4.96,bois)
  const t=h-p(0,0)[2],k=r>3.64?0x5f9144:r>3.18?0x73a655:0x66904d
  rond(g,x,y,8,k,[[.5,t+2.55],[r,t+4.43],[r*.89,t+6.32],[r*.58,t+7.82],[0,t+8.54]])
 }
 if(id==='briancon'){
  allee([[-36,-16],[-33,-14],[-29,-11],[-26,-7],[-25,3],[-25,39],[-23,47],[-19,53]],4.15)
  allee([[-25,9],[-18.54,9]],7)
  allee([[-19,53],[-13,56],[-8,61],[-7,69],[-8.5,77.4]],2.63)
  for(let i=0;i<11;i++){
   if(i!==3)arbre(-33+i*7.42,57+Math.sin(i)*3.47,3.54+.81*Math.sin(i*7.17))
   arbre(-19+i*6.37,-35+Math.cos(i)*3.1,3.66+.78*Math.cos(i))
   if(i%2)arbre(-16+i*6.55,-41+Math.sin(i)*2.1,4.35)
  }
 }else if(id==='dagueniere'){
  // Négatif 1522-0391 n° 3. Alignement sur le chemin à l'ouest.
  allee([[-33.8,4.31],[-30.6,2.77],[-25.6,.41]],3.82)
  arbre(-31.8,-6.45,3.1)
  arbre(19.2,-16.3,2.95)
 }else if(id==='foudon'){
  // Enclos vu depuis la ruelle. Calvaire et clôture de la carte Allard.
  const sol=(x,y)=>q(x,y,0)[2]-p(0,0)[2]
  const x=-12,y=14,h=sol(x,y)
  g.box(x,y,h-.44,1.91,1.81,1.1,socle)
  g.box(x,y,h+.66,1.34,1.21,.69,pierre)
  g.box(x,y,h+1.35,.27,.25,4.23,bois)
  g.box(x,y,h+4.56,2.05,.26,.27,bois)
  for(const v of [-16.6,18.3])for(let j=0;j<9;j++){
   const u=-18.3+4*j,l=sol(u,v)
   g.box(u,v,l-.56,4.02,.37,1.51,socle)
   if(!detail)continue
   g.box(u,v,l+.94,4.04,.47,.12,clair)
   g.box(u,v,l+1.91,4.03,.052,.064,ombre)
   for(let i=0;i<9;i++)g.box(u-1.91+i*.44,v,l+1,.049,.048,1,ombre)
  }
  arbre(-19.9,10.68,2.43)
  arbre(15.86,-14.08,2.11)
 }
}

const sites=[
 ['boule-or',44187854,[-.31882224,47.49923778],95.3,16,[[0,1.02,19.73,10.36],[-3.87,-5.56,11.89,3.54]],hotel],

 ['bohalle',44610418,[-0.39107079, 47.4208771],-92,36,[[-2, 0, 49, 14.2], [15, 0, 12, 24]],g=>levee(g,false)],
 ['andard',44182078,[-0.39715313, 47.45737911],12,36,[[-1.2, 1.7, 31.4, 22.9]],g=>bourg(g,'andard')],
 ['brain',44180341,[-0.41139707, 47.44615451],20,36,[[-1.0, -1.3, 42.5, 20.7]],g=>bourg(g,'brain')],
 ['corne',44184931,[-0.35113049, 47.47119637],24,36,[[-0.6, 0.3, 37.2, 15.9]],g=>bourg(g,'corne')],
 ['baune',44188023,[-0.31734675, 47.49916643],10,36,[[-2.7, 0.5, 39.7, 25.6]],g=>bourg(g,'baune')],
 ['foudon',44588639,[-0.4249796, 47.4921943],13,36,[[-1.2, 0.3, 34.2, 18.7]],g=>bourg(g,'foudon')],
 ['sarrigne',44186976,[-0.38373423, 47.50150007],-8,36,[[-1.5, 1.6, 25.4, 16.5]],g=>bourg(g,'sarrigne')],
 ['mathurin',44611992,[-0.3200342, 47.40968186],-68,36,[[-2, 0, 49, 26], [15, 0, 12, 24]],g=>levee(g,true)],
 ['briancon',44187552,[-.35012757,47.50188976],12,84,[[-10.6,9,12,52],[6,-16,48,12],[27,-12,12,14],[-8,31,18,8]],briancon],
 ['dagueniere',44788094,[-.43640792,47.41990993],-3,38,[[-5,0,40,15],[13,0,11,24],[17,0,6.6]],dagueniere]
]
const remplaces=new Set(sites.map(s=>s[1]).filter(Boolean))
export function recouvertEst(id,an){return an===1925&&remplaces.has(id)}
export function est1925(plan){
 return sites.map(([id,batiId,position,a,r,empreintes,dessiner])=>({
  id:'est-'+id,batiId,xy:plan(position),a,r,debut:1925,fin:1926,empreintes,
  dessiner(g,an=1925){dessiner(g);if(an===1925)abords(g,id)}
 }))
}
