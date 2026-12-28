// Portails des souterrains de l'agglomération, d'après les cadrages associés
// à docs/rocade/ouvrages.csv. Dimensions secondaires estimées en mètres.
import {rive,marquesPont} from './raccords-ouvrages.js'

import {famille,gabarit,commun} from './profils-tunnels.js'
export {famille,gabarit,commun}
const courbe=k=>k==='pierre'||k==='gabarit'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const zhaut=(k,p,h,x)=>courbe(k)?h-p.w*.67*(1-Math.sqrt(Math.max(0,1-(x/p.w)**2))):h
const ref=(p,d,h,s)=>{
 const a=rive(p,d,h)
 a[0]+=(p.dx??p.u)*s;a[1]+=(p.dy??p.v)*s
 return a
}
const beton=0xbcbeb5
export function encadrement(r,p,sign,mode,emit){
 const k=famille(r),h=gabarit(r,p),w=p.w
 const at=(d,z,s=.91)=>ref(p,d,z,s*sign)
 const barre=(x,y,b,t,d,col)=>emit(at(x,b,d),at(y,b,d),at(y,t,d),at(x,t,d),col)
 const sol=mode==='plan',face=mode==='survol'
 const maçon=k==='pierre',cadre=k==='gabarit'
 const teinte=maçon?0x998070:cadre?0xf0edde:beton
 const n=courbe(k)?16:1
 for(let j=0;j<n;j++){
  const x=-w+2*w*j/n,y=-w+2*w*(j+1)/n
  const X=zhaut(k,p,h,x),Y=zhaut(k,p,h,y)
  if(face)emit(at(x,.015,.24),at(y,.015,.24),at(y,Y,.24),at(x,X,.24),0x212c34)
  if(!sol&&courbe(k)){
   emit(at(x,X),at(y,Y),at(y,h+.38),at(x,h+.38),teinte)
   emit(at(x,X,.95),at(y,Y,.95),at(y,Y+.25,.95),at(x,X+.25,.95),maçon?(j%2?0xd4c0a7:0xc2aa92):0xfffcf4)
  }
 }
 if(sol)return
 if(cadre&&(r.id===141273608?sign<0:sign>0)){
  for(const cote of [-1,1])for(let i=0;i<6;i++)barre(cote*(w+.18),cote*(w+.32),i*.465,(i+1)*.465,3.8,i%2?0xd04535:0xffffed)
  for(let i=0;i<9;i++){
   const x=(w+.32)*(2*i/9-1)
   barre(x,x+(w+.32)*2/9,2.65,2.8,3.8,i%2?0xf7f6ee:0xba3c35)
   if(i%2)barre(x,x+.03,2.18,2.65,3.8,0xcb4a3f)
  }
 }
 if(k==='berges'||k==='bazin'||k==='avrille'){
  const col=k==='berges'?0x584e4e:0x758586
  barre(-w,w,h+.58,h+.74,1.08,col);barre(-w,w,h+1.6,h+1.68,1.08,col)
  for(let x=-w;x<w;x+=.46)barre(x,x+.052,h+.58,h+1.66,1.08,col)
 }
 if(k==='avrille'&&mode==='rue'){
  for(const d of [-1,1]){
   const x=d*(w+.16)
   const bande=(haut,bas,profondeur,col)=>{
    const a=at(x,haut,1),b=at(x,bas,1),c=at(x,bas*.87,profondeur),e=at(x,haut*.87,profondeur)
    emit(a,b,c,e,col)
   }
   bande(h+.53,-.42,12,0xb7b9b4)
   for(let i=1;i<6;i++){
    const y=d*(w+.132)
    emit(at(y,i*.81,1),at(y,i*.81*.87,12),at(y,(i*.81+.04)*.87,12),at(y,i*.81+.04,1),0x7f8888)
   }
   for(let j=1;j<=4;j++){
    const t=j*2.7+.8,y=d*(w+.13),top=(h+.53)*(1-(t-1)*.13/11)
    emit(at(y,0,t),at(y,0,t+.049),at(y,top,t+.049),at(y,top,t),0x8e9794)
   }
  }
 }
}
const cle=(x,y)=>Math.floor(x/16)*8192+Math.floor(y/16)
// Le mur de soutènement du quai de Ligny est vertical. Le drapage de
// l'orthophoto sur la seule maille de 1,1 m produisait des dents colorées
// dans la trémie. Raccorder le haut du parement à la terrasse extérieure.
function soutenementLigny(a,b,r,L,sol,face){
 const profil=p=>{
  const s=r.basAmont?p.s:L-p.s
  const pied=(d,h)=>rive(p,p.w+d,h)
  const point=pied(3.55,0)
  const terrain=sol(point[0],point[1])-p.z
  const effet=clamp(1-s/36,0,1)
  const h=clamp(Math.max(terrain+.14,4.91*effet),.32,6.8)
  const retrait=clamp((s-23)/13,0,1)
  const hauteur=h*(1-retrait)+Math.max(.26,terrain)*retrait
  return {
   bas:pied(.04,-.35),plinthe:pied(.04,.31),haut:pied(.04,hauteur),
   avant:pied(-.063,hauteur-.07),dalle:pied(-.063,hauteur+.09),
   rive:pied(.44,hauteur+.09),terrasse:pied(3.55,terrain+.065),
   bord:pied(-.15,.095),socle:pied(-.15,-.075),
   median:rive(p,-p.w+.036,.19),muret:rive(p,-p.w+.036,-.32),
   centre:rive(p,-p.w-.54,.19)
  }
 }
 const A=profil(a),B=profil(b)
 const ruban=(p,q,teinte)=>face(A[p],B[p],B[q],A[q],teinte)
 ruban('bas','plinthe',0x817873)
 ruban('plinthe','haut',0x82716b)
 ruban('haut','avant',0x695f59)
 ruban('avant','dalle',0xb7ada0)
 ruban('dalle','rive',0xe0d5c1)
 ruban('rive','terrasse',0xc6bca9)
 ruban('socle','bord',0x8e8d85)
 ruban('bord','plinthe',0xc5c0b5)
 ruban('muret','median',0x908d80)
 ruban('median','centre',0xd1c9b2)
}
// La grille supérieure garde le revêtement de la rue qui franchit le
// souterrain. La galerie a une seconde chaussée et sa propre altitude.
export function galeries(z,ouvrages,profil,sol){
 const grille=new Map(),nu=(a,b,c,d,k)=>z.quad(a,b,c,d,k)
 const fond=(a,b,c,d)=>{
  const R=z.R*2,uv=p=>[.5+(p[0]-z.x)/R,.5+(p[1]-z.y)/R]
  if(!Number.isFinite(z.x)||!z.tri)return
  const [A,B,C,D]=[a,b,c,d].map(uv)
  z.tri(a,b,c,[1,1,1],1,A,B,C);z.tri(a,c,d,[1,1,1],1,A,C,D)
 }
 for(const r of ouvrages){
  const tube=r.kind==='tunnel'
  if(!(tube||r.basAmont||r.basAval)||!r.z||!r.xy.some(([x,y])=>z.close(x,y,z.R+35)))continue
  const line=profil(r,z,sol),L=line.at(-1).s,k=famille(r),mitoyen=commun(k)
  const h=gabarit(r,line[0])
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],len=b.s-a.s
   if(len<.01||!z.close(a.x,a.y,z.R+28)&&!z.close(b.x,b.y,z.R+28))continue
   if(!tube&&(!r.basAmont||a.s>36)&&(!r.basAval||L-b.s>36))continue
   const pad=Math.max(a.w,b.w)+2
   const seg={a,b,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,h,tube,L,r}
   for(let x=Math.floor((Math.min(a.x,b.x)-pad)/16);x<=Math.floor((Math.max(a.x,b.x)+pad)/16);x++)
    for(let y=Math.floor((Math.min(a.y,b.y)-pad)/16);y<=Math.floor((Math.max(a.y,b.y)+pad)/16);y++){
     const m=x*8192+y
     if(!grille.has(m))grille.set(m,[])
     grille.get(m).push(seg)
    }
   if(!tube){
    if([757949510,5458651,4924415,600126425].includes(r.id))soutenementLigny(a,b,r,L,sol,nu)
    continue
   }
   const bande=(g,d,e,c)=>nu(rive(a,g,e),rive(b,g,e),rive(b,d,e),rive(a,d,e),c)
   const mur=(d,f,t,c)=>nu(rive(a,d,f),rive(b,d,f),rive(b,d,t),rive(a,d,t),c)
   const w=a.w
   bande(-w-.035,w+.035,0,r.k<3?0x898983:k==='double'?0x646e77:0x445164)
   if(!z.m.layers.recorded)marquesPont(r,a,b,12,nu,.016)
   for(const d of [-1,1]){
    const central=mitoyen&&d<0,haut=zhaut(k,a,h,w)
    if(central){
     mur(-w,0,.33,0x939797)
     bande(-w,-w+.22,.33,0xd4d0be)
     if(k==='bazin'&&i%2===0)z.box(...rive(a,-w),.62,.35,h,0x92908a,Math.atan2(a.v,a.u))
     continue
    }
    mur(d*w,-.19,haut,k==='pierre'?0x826f63:k==='berges'?0x756861:i%2?0x90918a:0x969892)
    mur(d*(w-.016),.1,.37,0x60696d)
    bande(d*(w-.18),d*w,.21,0xc0bfb7)
    if(k==='avrille'){
     for(let j=1;j<=4;j++)mur(d*(w-.021),j*.83,j*.83+.03,0x75797c)
    }
    if(['avrille','orves','bazin','berges'].includes(k)){
     const x=d*(w-(k==='avrille'?.82:.25))
     bande(x-.16,x+.16,h-.18,0x4a4b4a)
     const pas=k==='avrille'?5.2:3.1
     for(let t=Math.ceil(a.s/pas)*pas;t<b.s;t+=pas){
      const U=t-a.s,V=Math.min(U+1.4,len)
      const lampe=(d,s)=>ref(a,d,h-.22,s)
      nu(lampe(x-.128,U),lampe(x+.128,U),lampe(x+.128,V),lampe(x-.128,V),0xffedb5)
     }
    }
   }
   if(courbe(k))for(let j=0;j<12;j++){
    const u=w*(j/6-1),v=w*((j+1)/6-1),H=x=>zhaut(k,a,h,x)
    nu(rive(a,u,H(u)),rive(a,v,H(v)),rive(b,v,H(v)),rive(b,u,H(u)),j%2?0x67605c:0x736d68)
   }
   else bande(-w-.04,w+.04,h,0x494b4e)
   if(k==='poutres')for(let t=0;t<len;t+=1.8)z.box(...ref(a,0,h-.19,t),.20,w*2,.19,0x6a6a64,Math.atan2(a.v,a.u))
   const toit=(p,d)=>{
    const q=rive(p,d*(p.w+1.94))
    q[2]=Math.max(p.z+h+.4,sol(q[0],q[1]))
    return q
   }
   fond(toit(a,-1),toit(a,1),toit(b,1),toit(b,-1))
  }
 }
 if(!grille.size)return
 return function niveaux(x,y,marge=.45){
  const groupe=grille.get(cle(x,y))
  let best,score=Infinity
  if(!groupe)return
  for(const {a,b,u,v,len,tube,h,L,r} of groupe){
   const X=x-a.x,Y=y-a.y,T=X*u+Y*v,t=clamp(T/len,0,1)
   const d=Math.abs(X*v-Y*u),e=Math.max(d-a.w,-T,T-len)
   if(e>marge)continue
   const loss=(T-len*t)**2+d*d
   if(loss>=score)continue
   score=loss
   const f=tube?1:clamp((34-Math.min(r.basAmont?a.s+len*t:Infinity,r.basAval?L-a.s-len*t:Infinity))/14,0,1)
   const z=a.z+(b.z-a.z)*t
   best={z,h,tube,f}
  }
  return best
 }
}
