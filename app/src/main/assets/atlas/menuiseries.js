// Détails illustrés des modules Maison d’Adam. Calcul unique par prototype,
// partagé par le worker sans DOM et les textures de promenade.
import {lectures} from './photo-styles.js'
import {modules} from './modules-angers.js'
import {clamp,color} from './formes.js'

const stone=new Set([1,2,3,8,14,15,16,17,18,19,27,29,38,40,41,43,44])
const offices=new Set([28,32,36,37,42])
const vitres=new Map()
function ton(k,f){
 return (Math.min(255,Math.round((k>>16)*f))<<16)|
        (Math.min(255,Math.round((k>>8&255)*f))<<8)|Math.min(255,Math.round((k&255)*f))
}
function fondu(a,b,t){
 const c=d=>Math.round((a>>d&255)*(1-t)+(b>>d&255)*t)
 return c(16)<<16|c(8)<<8|c(0)
}

// La traverse, les pieds des montants et les tableaux suivent les cotes
// de la baie Blender. Repère centimétrique depuis le pied du module.
export function vitrage(s,part){
 const key=s.id+'/'+part
 if(vitres.has(key))return vitres.get(key)
 const [v,faces]=modules[s.id][part]
 let l=Infinity,r=-Infinity,b=Infinity,h=-Infinity
 for(const [k,...face] of faces){
  if(k!==0x243b51)continue
  for(const i of face){
   l=Math.min(l,v[3*i]);r=Math.max(r,v[3*i])
   b=Math.min(b,v[3*i+2]);h=Math.max(h,v[3*i+2])
  }
 }
 const forme=r>l&&h>b?{l,r,b,h}:null
 vitres.set(key,forme)
 return forme
}

function palette(s){
 const [ombres,jour,chaud]=lectures[s.id]
 // L'orientation, la saison et le ciel influencent la scène. Bornage
 // volontaire du contraste et de la dominante chaude des tons clairs.
 const relief=clamp((jour-ombres-40)/110,0,1)
 const dose=clamp((chaud+15)/45,0,1)
 const frame=fondu(s.cadre,0xffe6bd,.22*dose)
 const ombre=fondu(0x46647a,0x182d44,.3+.57*relief)
 const ciel=fondu(offices.has(s.id)?0x6999b7:0x769db2,0xa9aea3,dose*.51)
 return {frame,ombre,ciel}
}

export function reprises(s,part,pix,scale){
 if(part!=='baie'&&part!=='porte'&&part!=='boutique'&&part!=='garage')return
 const id=s.id,{frame,ombre,ciel}=palette(s)
 const factor=scale/320
 function rect(x,y,w,h,k){
  const first=clamp(Math.round((160+x)*factor),0,scale)
  const end=clamp(Math.round((160+x+w)*factor),0,scale)
  const top=clamp(Math.round((320-y-h)*factor),0,scale)
  const bottom=clamp(Math.round((320-y)*factor),0,scale)
  for(let j=top;j<bottom;j++)pix.fill(k,j*scale+first,j*scale+end)
 }
 const filet=ton(frame,.69)
 if(part==='porte'){
  // Porte à panneaux et imposte, ou porte vitrée du hall.
  const metal=s.moderne||s.type==='commerce'
  for(const x of [-55,4]){
   if(metal){
    rect(x,29,51,162,ombre)
    rect(x+3,101,45,87,ciel)
    rect(x+3,33,45,62,fondu(ombre,ciel,.32))
    rect(x+5,118,4,70,ton(ciel,1.22))
   }else{
    for(const [y,h] of [[22,54],[85,94]]){
     rect(x,y,51,h,ton(s.accent,.55))
     rect(x+2,y,49,h-3,ton(s.accent,1.26))
     rect(x+4,y+4,44,h-11,ton(s.accent,.83))
    }
   }
  }
  rect(-54,207,108,5,ton(ciel,.9))
  rect(0,200,4,43,frame)
  rect(43,99,9,25,0xeeb15c)
  rect(31,116,19,4,0xffebad)
  if(stone.has(id)){
   rect(-95,264,190,10,filet)
   rect(-99,271,198,7,frame)
   rect(-15,254,30,22,ton(frame,.92))
  }
  return
 }
 if(part==='garage'){
  for(let x=-117;x<110;x+=50){
   rect(x,181,35,21,ombre);rect(x+3,192,29,7,ciel)
  }
  return
 }
 const box=vitrage(s,part)
 if(!box)return
 const {l,r,b,h}=box,w=r-l,H=h-b,shop=part==='boutique'
 const bureau=offices.has(id)
 const vitrageBas=fondu(ciel,ombre,.69)
 const reflet=fondu(ciel,0xf2fbfe,.28)
 // Reflet du ciel, ligne des constructions opposées et traits de lumière
 // uniquement sur le verre. Préserver les petits bois et l'encadrement.
 for(let j=Math.floor((320-h)*factor);j<Math.ceil((320-b)*factor);j++){
  const y=((320-(j+.5)/factor)-b)/H
  for(let i=Math.floor((l+160)*factor);i<Math.ceil((r+160)*factor);i++){
   const off=j*scale+i,k=pix[off]
   if(k!==0x7595a2&&k!==0x3c6075)continue
   const x=((i+.5)/factor-160-l)/w
   const ligne=.43-.16*x+.1*((x*6|0)%3)
   const raie=x-y*(id%3===0?.34:.46)+(id%5)*.045
   let c=y>ligne?ciel:vitrageBas
   if(raie>-.095&&raie<.023||raie>.071&&raie<.099||raie>.53&&raie<.59)c=y>ligne?reflet:ton(vitrageBas,1.24)
   if(y>.86||x<.094)c=y>ligne?ton(ciel,.65):ombre
   pix[off]=c
  }
 }
 if(shop){
  if(id>=46){
   // Les volumes de périphérie reçoivent des meneaux métalliques et un
   // seuil plein. Pas de présentoir ou d'enseigne sur ces grands vitrages.
   for(const x of [-74,70])rect(x,b,5,H,s.accent)
   rect(l,56,w,6,ton(s.accent,.72))
   rect(l,13,w,29,ton(s.mur,.78))
   rect(l,40,w,4,s.cadre)
   rect(l,196,w,5,s.accent)
   return
  }
  // Encadrement, soubassement, imposte, points de lumière et présentoirs.
  rect(l+5,b+5,w-10,H*.35,ombre)
  for(const x of [-109,-2,89]){
   rect(x,182,2,54,0x354153)
   rect(x-12,179,26,8,0xb09d78)
   rect(x-10,174,22,6,0xffdb91)
  }
  for(const x of [-132,8]){
   rect(x,31,124,11,0xd1ad7f)
   rect(x,29,124,4,0x976f55)
   for(let i=0;i<5;i++){
    const height=14+((i*17+id*13)%31)
    rect(x+5+i*22,42,18,height,i%2?0xa98b72:0xd9cfac)
    rect(x+5+i*22,42+height-5,18,5,0xffebc3)
   }
  }
  rect(l,207,w,6,s.accent)
  rect(l,202,w,4,frame)
  rect(-3,b,6,H,s.accent)
  rect(-151,245,302,5,ton(s.accent,.61))
  return
 }
 if(stone.has(id)){
  rect(l-20,h+12,w+40,7,filet)
  rect(l-22,h+18,w+44,6,frame)
  for(const x of [l-13,r])for(let y=b+24;y<h-5;y+=43)rect(x,y,13,2,filet)
  if([1,2,3,15,17,18,19,27,29,41].includes(id)){
   rect(-12,h-2,24,24,ton(frame,.91));rect(-10,h+1,19,21,frame)
  }
 }
 if(s.volets){
  for(const sign of [-1,1]){
   const x=(r+40.7)*sign-25.2
   const k=id===1?fondu(s.accent,frame,.85):id===8?fondu(s.accent,frame,.23):s.accent
   rect(x,b,50,H,ton(k,.69));rect(x+3,b+4,44,H-7,k)
   for(let y=b+11;y<h-8;y+=13){
    rect(x+6,y,38,5,ton(k,.75))
    rect(x+6,y+5,38,2,ton(k,1.11))
   }
   for(const y of [b+20,h-23])rect(x+(sign===1?-2:38),y,14,5,0x4a4b4a)
  }
 }
 if(bureau){
  for(const x of [-w*.25,w*.25])rect(x-2,b,4,H,ton(frame,.74))
 }else if(!s.moderne&&id!==8){
  for(const t of [.29,.768])rect(l+5,b+H*t,w-10,3,ton(frame,.93))
 }
 // Appui en pierre et ligne d'ombre portée.
 rect(l-21,b-21,w+42,5,ton(frame,.58))
 rect(l-22,b-12,w+44,5,frame)
}

// L'alternance reste attachée aux travées, indépendamment de la caméra.
// Les modules de verre continu des bureaux ne reçoivent pas de rideau.
export const residentiel=s=>!offices.has(s.id)&&s.id<46
export function occulter(s,i,n,j){
 return residentiel(s)&&(s.id+n+i*3+j*2)%7<2
}
export function store(s,source,scale){
 const pix=source.slice(),{l,r,b,h}=vitrage(s,'baie')
 const {frame,ombre}=palette(s)
 const bas=s.volets?.58:s.moderne?.68:.49
 const y0=Math.round((320-h+5)*scale/320),y1=Math.round((320-b-(h-b)*bas)*scale/320)
 const volet=fondu(frame,0xf4ead8,.65)
 const rail=fondu(volet,ombre,.36),latte=ton(volet,.90)
 for(let y=y0;y<y1;y++){
  const k=y===y1-1?rail:y===y1-2?volet:(y-y0)%5===0?latte:volet
  pix.fill(k,y*scale+Math.round((160+l+5)*scale/320),y*scale+Math.round((160+r-5)*scale/320))
 }
 return pix
}

// Les joues relient le contour Blender au nu du mur, sans recouvrir le
// dessin du verre. Le linteau porte une ombre et les côtés restent lisibles
// depuis une vue rasante. Seize triangles, uniquement à courte distance.
export function tableaux(z,s,part,P,mid,base,dx,dy){
 if(part!=='baie'&&part!=='boutique')return
 const {l,r,b,h}=vitrage(s,part)
 const boutique=part==='boutique'
 const cadre=boutique?s.accent:s.cadre
 const front=s.moderne?.085:.124
 const point=(x,d,y)=>P(mid+x*dx/320,d,base+y*dy/320)
 const pan=(a,b,c,d,k)=>{
  const rgb=color(cadre,k)
  z.tri(a,b,c,rgb);z.tri(c,d,a,rgb)
 }
 const seuil=b-3,haut=h+1,w=boutique?6:9
 for(const x of [l,r]){
  const y=x+Math.sign(x)*w
  const p=point(x,front,seuil),q=point(x,front,haut)
  pan(point(x,.002,seuil),p,q,point(x,.002,haut),x<0?.58:.76)
  const e=point(y,front,seuil),f=point(y,front,haut)
  pan(p,e,f,q,x<0?.95:.82)
  pan(e,point(y,.002,seuil),point(y,.002,haut),f,x<0?.74:.67)
 }
 const A=point(l,front,haut),B=point(r,front,haut)
 pan(A,point(l,.002,haut),point(r,.002,haut),B,.58)
 pan(point(l-w,front,haut),point(r+w,front,haut),point(r+w,front,haut+w),point(l-w,front,haut+w),.94)
}

// Côté ou travée sans entrée d’un grand volume commercial. Les plages
// transparentes laissent apparaître le bardage réellement affecté au bâtiment.
export function cotefond(s,scale){
 const pix=new Uint32Array(scale*scale)
 const sombre=ton(s.mur,.65),clair=ton(s.mur,1.1)
 for(let j=0;j<scale;j++){
  const y=j*scale
  if(j<5||j>=119)pix.fill(sombre,y,y+scale)
  else if(j===5||j===118)pix.fill(clair,y,y+scale)
  else if(j===55||j===96)pix.fill(ton(s.mur,.84),y,y+scale)
  else{
   pix[y]=sombre;pix[y+1]=clair
  }
 }
 return pix
}
