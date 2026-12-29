// Les tours sont des compléments du maillage LiDAR. Elles ne doivent ni
// dessiner un socle au plan, ni supprimer les volumes qui portent les nefs.
// Identifiant de nef, centre de tour, angle, largeur, corniche, coiffe,
// silhouette et hauteur du pied. Mesures et sources dans Bourgs1925.md.
import {color} from './formes.js'
const clochers=
[
 [44502822,[-0.63252092,47.4743618],26,4,11,11,"ardoise",6],
 [44804215,[-0.60916874,47.42225242],14,4,16,10,"ardoise",14],
 [44384214,[-0.50961174,47.56357185],9,6.1,18,14,"fleche",7],
 [44604258,[-0.56941682,47.53073099],-23,5.8,19,3,"pyramide",13],
 [44927800,[-0.52987714,47.52822197],35,6.3,20,3.8,"pyramide",12],
 [44620689,[-0.53428283,47.40014478],4,5.4,18,12.7,"fleche",10],
 [44589495,[-0.43029183,47.50064108],21,6,16,11,"cone",9],
 [44646030,[-0.4955747,47.46869254],-16,5.6,18,13,"lanterne",7],
 [44139947,[-0.74542176,47.52505192],23,6,21,1,"corniche",14],
 [44506768,[-0.67792872,47.48336312],-28,5.2,14,10,"fleche",6],
 [44499817,[-0.70945431,47.4593962],43,4.7,17,11,"fleche",12],
 [44501526,[-0.70456506,47.43126894],26,3.2,14,6,"ardoise",11],
 [21319967,[-0.46925237,47.51941366],40,6.2,20.5,13,"lanterne",15],
 [44186976,[-0.38364785,47.50151803],-5,5.8,14,2,"terrasse",10],
 [44317516,[-0.52277797,47.36433589],-16,5.5,16,3,"dome",12],
 [44649195,[-0.46470087,47.44593196],0,6.2,22,4,"dome",14],
 [44599224,[-0.42223327,47.56053773],20,4.7,18,11,"fleche",10]
]
// Seuils de représentation, pas des dates de construction. Le symbole
// d’état-major est insuffisant pour prolonger les deux tours ci-dessous
// en 1900. Voir versions/controles/Epoques/Bourgs.md.
const apres1900=new Set([44139947,21319967])
const debutTour=id=>apres1900.has(id)?1925:1900
const reperes=new Map(clochers.map(([id])=>[id,debutTour(id)]))
for(const id of [
 // Retour et bas-côté de Saint-Gilles, maison en retour.
 44502823,44502827,44502821,44502824,44502825,44502826,44502677,
 // Groupe à cour de Saint-Pierre d’Érigné et petit volume à l’ouest.
 12252289,44621033,
 // Dépendances au nord-ouest de Notre-Dame de Soulaines.
 44317411,44317489,44317490,44317443,
 // Couverture en équerre et annexe à l’ouest de Saint-Pierre de Trélazé.
 44649138,44649250
])reperes.set(id,1925)
// Saint-Pierre d’Érigné. Le relevé du groupe reconstruit en 2015 ne
// date pas la nef ancienne. Presbytère à cour restitué par analogie
// avec le cliché 1522-0391 n°49. L'annexe ouest reste limitée à 1925+.
reperes.set(12252289,1900)

export function batiBourgs(id,an){
 const debut=reperes.get(id)
 if(debut&&an>=debut&&an<=2010)return true
 // Sans indice propre à l’emprise, laisser décider la chronologie de base.
}

const pierre=0xe6d7b8,tuile=0x465573,zinc=0x88969e,ombre=0x354153
const tau=2*Math.PI
function tour(g,[id,,a,w,h,haut,forme,pied]){
 const {box,bar,z,p,quad,detail}=g
 if(!z.level)return
 const bois=forme==='ardoise',chapiteau=forme==='lanterne'
 const base=Math.min(h-2,pied-1)
 const coin=bois?0x52667c:pierre
 box(0,0,base,w,w,h-base,coin)
 box(0,0,h-.3,w+.28,w+.28,.34,bois?zinc:0xffe6bb)
 if(!bois){
  box(0,0,h-4.1,w+.19,w+.19,.17,0xf2e5cb)
  for(const s of [-1,1])for(const t of [-1,1])
   box((w/2-.16)*s,(w/2-.16)*t,h-3.85,.45,.45,3.55,0xf9ebcc)
 }
 if(detail){
  const n=bois||id===44317516?1:2,largeur=w*(n===1?.36:.19)
  for(let i=0;i<4;i++){
   const ang=i*tau/4,c=Math.cos(ang),s=Math.sin(ang)
   const face=(x,d,h)=>[c*x-s*(w*.5+d),s*x+c*(w*.5+d),h]
   // Les cadrans sont portés par le fût et suivent la rotation de la nef.
   if((i===1&&(id===44317516||id===44506768))||
       (i===0&&(id===44649195||id===44599224))){
    const milieu=h-5.31,r=Math.min(.99,.168*w)
    const disque=(t,d)=>p(...face(r*Math.cos(t),d,milieu+r*Math.sin(t)))
    const centre=p(...face(0,.1,milieu))
    for(let k=0;k<16;k++){
     const a=k*tau/16,b=(k+1)*tau/16
     z.tri(centre,disque(a,.1),disque(b,.1),0xffedc5)
     if(detail===2)z.bar(disque(a,.1),disque(b,.1),.065,ombre,4)
    }
    const axe=face(0,.15,milieu)
    bar(axe,face(.41*r,.15,milieu+.34*r),.058,ombre,4)
    bar(axe,face(-.63*r,.15,milieu+.45*r),.051,ombre,4)
   }
   for(let j=0;j<n;j++){
    const u=(j-(n-1)/2)*w*.28,b=h-(bois?1.9:3.55),l=h-.72
    g.plaque(...face(u,.04,b),ang,largeur,l-b,ombre)
    const centre=p(...face(u,.04,l))
    for(let k=0;k<6;k++){
     const arc=t=>p(...face(u+.5*largeur*Math.cos(t*tau/12),.04,l+.45*Math.sin(t*tau/12)))
     z.tri(centre,arc(k),arc(k+1),ombre)
    }
    if(detail>1)for(let k=b+.21;k<l;k+=.37)
     g.plaque(...face(u,.06,k),ang,largeur,.09,0x697984)
   }
  }
 }
 const n=forme==='pyramide'||forme==='terrasse'||forme==='corniche'?4:8
 const section=(i,r,t)=>[r*Math.cos(tau*(i+.5)/n),r*Math.sin(tau*(i+.5)/n),h+t*haut]
 const f=w*(n===4?.76:.56)
 const courbe=forme==='dome'?[[1,0],[.96,.28],[.72,.6],[.39,.87],[0,1]]:
  chapiteau?[[1,0],[.82,.19],[.62,.24],[.61,.34],[.51,.36],[0,1]]:
  forme==='terrasse'?[[1,0],[.81,.26],[0,1]]:[[1,0],[.83,.1],[0,1]]
 for(let i=0;i<n;i++)for(let j=1;j<courbe.length;j++){
  const [u,t]=courbe[j-1],[v,s]=courbe[j]
  const A=section(i,f*u,t),B=section(i+1,f*u,t)
  const k=color(chapiteau&&j===3?pierre:tuile,.91+.26*Math.cos(i*tau/n+.3))
  if(v)quad(k,A,B,section(i+1,f*v,s),section(i,f*v,s))
  else z.tri(p(...A),p(...B),p(0,0,h+haut),k)
  if(detail===2&&!v&&haut>6)bar(A,[0,0,h+haut],.048,zinc,4)
 }
 if(detail){
  bar([0,0,h+haut-.2],[0,0,h+haut+1.4],.069,ombre,5)
  bar([-.4,0,h+haut+.94],[.4,0,h+haut+.94],.06,ombre,5)
 }
}

// Cour de la Perrière en 1923. Petites surfaces indépendantes du relief,
// à la hauteur du terrain échantillonnée aux quatre angles de chaque bande.
function perriere(g,an){
 const {z,p}=g
 if(!z.level)return
 const sol=(x,y)=>{const [X,Y]=p(x,y);return [X,Y,z.level(X,Y)+.12]}
 // Bâtiments de service visibles sur le cliché 61. La seconde aile à
 // l'ouest, effacée en 1949, est ici réduite au pan de toiture lisible.
 for(const [x,y,w,d,h,angle] of [[-11.2,-46.6,24,11.6,5.9,90],[-39,8,21,5,3.8,0],[-38,15.2,15,5,3.7,0]]){
  if(an>1925&&x< -30)continue
  const level=sol(x,y)[2]-p(0,0)[2]
  const a=angle*Math.PI/180
  g.box(x,y,level-1,w,d,h+1,pierre,a)
  const pt=(u,v,t)=>p(x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a),level+h+t)
  const u=w/2+.24,v=d/2+.22,fa=pt(-w*.39,0,v*.64),fb=pt(w*.39,0,v*.64)
  z.quad(pt(-u,-v,0),pt(u,-v,0),fb,fa,0x394b60)
  z.quad(pt(-u,v,0),pt(u,v,0),fb,fa,0x596f85)
  z.tri(pt(-u,-v,0),pt(-u,v,0),fa,tuile)
  z.tri(pt(u,-v,0),pt(u,v,0),fb,tuile)
  for(const cote of [-1,1])for(let i=-1;i<=1;i++)
   g.box(x+i*.27*w*Math.cos(a)-cote*d*.5*Math.sin(a),y+i*.27*w*Math.sin(a)+cote*d*.5*Math.cos(a),level,1.8,.15,2.8,ombre,a)
 }
 // Les rangs à l’ouest et les allées de 1923 changent sur les séries tardives.
 if(an>1950)return
 if(z.m?.layers?.trees!==false){
  for(const [x,y,dx,dy,n]of [[3,13,0,5.2,6],[22,15,0,5.2,6],[5,42,5,0,4],[-44,-.8,5.8,0,4],[32,-42,0,8.5,9],[-46,-48,0,7.5,5]]){
   if(an>1925&&x<0)continue
   for(let j=0;j<n;j++){
    const [X,Y,H]=sol(x+dx*j,y+dy*j)
    const r=2.2+.22*Math.sin(j)
    z.box(X,Y,H-.4,.36,.36,3.6,0x795b46)
    const pt=(i,t,h)=>[X+r*t*Math.cos(i*tau/7),Y+r*t*Math.sin(i*tau/7),H+h]
    for(let i=0;i<7;i++){
     const k=j%2?0x7daa5c:0x669858,lum=.95+.14*Math.sin(i)
     z.tri([X,Y,H+2],pt(i,1,4.2),pt(i+1,1,4.2),color(k,.82*lum))
     z.quad(pt(i,1,4.2),pt(i+1,1,4.2),pt(i+1,.7,6),pt(i,.7,6),color(k,lum))
     z.tri(pt(i,.7,6),pt(i+1,.7,6),[X,Y,H+6.85],color(k,1.08*lum))
    }
   }
  }
 }
 for(const [l,t,w,h,c] of [[0,10,23.5,35,0xddd0b6],[-22,-24,30,23,0xcbc8aa],[9,44,5,6.8,0xe5d6b7],[-52,18,37,24,0xdaceb3],[-24,-58,3.4,102,0xe2d2b9],[24,-63,3.2,97,0xe2d2b9]]){
  const dx=w/5,dy=h/4
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
   const x=l+i*dx,y=t+j*dy
   z.quad(sol(x,y),sol(x+dx,y),sol(x+dx,y+dy),sol(x,y+dy),c)
  }
 }
}

export function bourgs1925(plan){
 const annees={debut:1925,fin:1990,empreintes:[]}
 const sites=clochers.map(q=>({
  debut:debutTour(q[0]),fin:2011,empreintes:[],id:'clocher-'+q[0],xy:plan(q[1]),a:q[2],r:12,dessiner:g=>tour(g,q)
 }))
 sites.push({...annees,id:'cour-perriere',xy:plan([-.58001058,47.50919379]),a:-29,r:75,dessiner:perriere})
 // Deux rangs de couverture sur le bord occidental du parvis de Saint-Gilles.
 // Le faîtage des deux bâtiments est plus lisible sur la vue de juin 1949.
 const centre=plan([-.63252092,47.47434383])
 for(const [id,x,y,w,d,h]of [['nord',-30.7,-20.5,14.4,3.8,3.4],['sud',-31.3,-13.6,15.2,4.7,4.8]]){
  sites.push({...annees,id:'saint-gilles-'+id,xy:[centre[0]+x,centre[1]+y],a:15,r:10,
   empreintes:[[0,0,w,d]],dessiner:({socle,box,toit,plaque,detail})=>{
    socle([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]])
    box(0,0,-.55,w,d,h+.55,pierre)
    toit(0,0,h,w+.26,d+.3,d*.46,tuile,false)
    if(!detail)return
    for(const s of [-1,1])for(let i=-2;i<=2;i++){
     const porte=i===1
     plaque(i*w*.18,s*(d/2+.02),porte?0:.93,0,porte?1.32:.87,porte?2.36:1.26,ombre)
     box(i*w*.18,s*(d/2+.025),2.37,1.56,.14,.18,0xfaf0dc)
    }
    if(id==='sud')box(w*.31,0,h+1,.75,.77,2,0xa86442)
   }})
 }
 return sites
}
