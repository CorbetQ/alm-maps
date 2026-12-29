// Faubourgs industriels d’Angers. Tracés, datation et hypothèses de hauteur
// dans versions/controles/Epoques/Usines.md. Le repère de chaque cour est
// orthogonal aux alignements de toiture sur la BD ORTHO de juin 1949.
import {color} from './formes.js'

const ardoise=0x45596b,zinc=0x7d919b,acier=0x3e5559,verre=0x91bfca,
 brique=0xb9684c,soubassement=0x948677,creme=0xefd9b7,pierre=0xd1b793,ombre=0x314150,
 fonte=0x3d4748,tuile=0xa55d48
const cotes=[-1,1],pi=Math.PI
const rectangle=(x,y,w,d)=>[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]]

function murs(g,x,y,w,d,h,k=pierre){
 g.socle(rectangle(x,y,w,d))
 g.box(x,y,-3,w,d,h+3,k)
 if(!g.detail)return
 g.box(x,y,-1.2,w+.15,d+.15,2.1,soubassement)
 g.box(x,y,h-.38,w+.26,d+.26,.33,creme)
}

// Ateliers à redents. Les vitrages inclinés se lisent de loin et les
// pignons ferment chaque travée. Les accès restent ouverts entre ateliers.
function sheds(g,x,y,w,d,h,n,parallele=false){
 const {z,detail,p}=g
 murs(g,x,y,w,d,h)
 const a=parallele?d:w,b=parallele?w:d,largeur=b/n
 const q=(u,v,t)=>parallele?p(x+v,y-u,t):p(x+u,y+v,t)
 const haut=h+Math.min(2.35,.32*largeur)
 for(let i=0;i<n;i++){
  const l=-b/2+i*largeur,r=l+largeur,v=l+largeur*.22
  const p1=q(-a/2,l,h),p2=q(a/2,l,h),p3=q(a/2,v,haut),p4=q(-a/2,v,haut)
  const p5=q(-a/2,r,h),p6=q(a/2,r,h)
  z.quad(p1,p2,p3,p4,color(verre))
  z.quad(p4,p3,p6,p5,color(i%2?0x667c89:0x738794))
  z.tri(p1,p4,p5,brique);z.tri(p6,p3,p2,brique)
  if(detail===2){
   z.bar(p3,p4,.075,acier,4)
   for(let j=1;j<Math.ceil(a/5);j++){
    const u=j*a/Math.ceil(a/5)-a/2
    z.bar(q(u,l,h),q(u,v,haut),.055,acier,4)
   }
  }
 }
 if(!detail)return
 for(const s of cotes){
  const u=s*(a*.5+.02)
  for(let i=0;i<n;i++){
   const k=-b*.5+(i+.5)*largeur,bay=largeur*.36
   z.quad(q(u,k-bay,1.4),q(u,k+bay,1.4),q(u,k+bay,h-.75),q(u,k-bay,h-.75),color(0x536e74))
   if(detail===2)z.bar(q(u,k,1.4),q(u,k,h-.75),.075,creme,4)
  }
 }
}

function nef(g,x,y,w,d,h,longueurY=false){
 const {p,z,detail,box}=g
 murs(g,x,y,w,d,h,brique)
 if(!longueurY)g.toit(x,y,h,w+.6,d+.6,Math.min(3.35,d*.24),ardoise,false)
 else{
  const pt=(i,j,t)=>p(x+w*i/2,y+(d+.5)*j/2,t),r=h+Math.min(3.5,w*.23)
  for(const s of cotes){
   z.quad(pt(s,1,h),pt(s,-1,h),pt(0,-1,r),pt(0,1,r),color(ardoise,s===1?1.12:.9))
   z.tri(pt(1,s,h),pt(-1,s,h),pt(0,s,r),pierre)
  }
 }
 if(!detail)return
 const l=longueurY?d:w
 const n=Math.max(2,Math.round(l/4.5))
 for(const s of cotes)for(let i=0;i<n;i++){
  const a=(i+.5)*l/n-l*.5
  g.plaque(x+(longueurY?s*(w/2+.03):a),y+(longueurY?a:s*(d/2+.03)),1.6,
   longueurY?pi/2:0,l/n*.65,h-2.55,0x405964)
 }
 box(x,y,h-.76,w+.12,d+.12,.19,pierre)
}

// Premier abattoir. Le plan de 1899 indique une cour annulaire, un
// bâtiment central et une entrée tournée vers l’ancien boulevard de Nantes.
function moll(g){
 const {box,toit,nom}=g
 for(const s of cotes)nef(g,0,25*s,59,9,4.35)
 nef(g,-25,0,9,40,4.35,true)
 for(const s of cotes){
  nef(g,25,s*13.4,9,13.2,4.35,true)
  box(27,s*5.7,-1,5,2.4,7,creme)
 }
 murs(g,0,0,27,24,5.3,creme)
 toit(0,0,5.3,28,25,4.2)
 box(27,0,5.8,5.5,14,.55,pierre)
 toit(27,0,6.35,6,14,1.8,zinc,false)
 nom('ABATTOIR',29.86,0,4.8,pi/2,8,1)
}

// L’horloge de Ventrou, 14,85 m. Les traverses et les quatre cadrans
// suivent les dessins du fonds municipal 2 Fi 561 et le cliché de 1990.
function pendule(g,x,y){
 const {box,p,z,detail}=g
 box(x,y,-1.2,2.25,2.25,3.8,0x897563)
 g.socle(rectangle(x,y,2.25,2.25))
 const point=(u,v,h)=>p(x+u*(.95-h*.048),y+v*(.95-h*.048),h)
 for(const u of cotes)for(const v of cotes){
  z.bar(point(u,v,2.6),point(u,v,10.8),.085,acier,5)
  if(detail)for(let k=0;k<4;k++){
   const h=2.6+k*2
   z.bar(point(u,v,h),point(-u,v,h+2),.046,acier,4)
   z.bar(point(u,v,h),point(u,-v,h+2),.046,acier,4)
  }
 }
 box(x,y,10.6,1.87,1.87,1.98,0x825c48)
 for(let i=0;i<4;i++){
  const a=i*pi/2
  const t=(dx,dy)=>p(x+.95*Math.sin(a)+dx*Math.cos(a),y+.95*Math.cos(a)-dx*Math.sin(a),11.59+dy)
  for(let j=0;j<12;j++){
   const b=j*pi/6,c=b+pi/6
   z.tri(t(0,0),t(.77*Math.sin(b),.77*Math.cos(b)),t(.77*Math.sin(c),.77*Math.cos(c)),0xfff0cc)
  }
  if(detail){
   z.bar(t(0,0),t(.04,.65),.058,fonte,4);z.bar(t(0,0),t(-.41,.2),.07,fonte,4)
  }
 }
 g.toit(x,y,12.58,3.5,3.5,.75,ardoise)
 box(x,y,13.25,1.4,1.4,.74,acier)
 g.toit(x,y,13.99,2.1,2.1,.64,ardoise)
 g.bar([x,y,14.61],[x,y,14.85],.09,fonte,5)
}

function pavillon(g,x){
 const {box,toit,detail,bar}=g
 murs(g,x,77,12,11,10.2,creme)
 toit(x,77,10.2,14,13,3.45)
 for(const s of cotes)box(x+4*s,76,11,1.2,1.1,3.8,brique)
 if(!detail)return
 for(const h of [3.6,7.3])box(x,77,h,12.38,11.38,.22,pierre)
 for(const s of cotes)for(const a of [-3.6,0,3.6]){
  for(const h of [1,4.4,8]){
   g.plaque(x+a,77+s*5.52,h,0,1.5,2,ombre)
   g.plaque(x+s*6.02,77+a,h,pi/2,1.5,2,ombre)
   if(detail===2)box(x+a,77+s*5.62,h-.1,1.85,.35,.21,creme)
  }
  for(const t of cotes)bar([x+a,77+s*5.78,11.14],[x+a+t*1.25,77+s*5.78,10.03],.18,brique,4)
 }
 box(x,83,4,3.3,1,.3,ardoise)
 box(x,83.5,4.27,3.3,.12,.87,fonte)
}

// Citerne sur quatre colonnes du dessin 2 Fi 561, visible par son ombre
// sur le tirage 6267 de 1965, entre la nef et les dépendances.
function reservoir(g,x,y){
 const {z,p,bar,detail}=g
 for(const u of cotes)for(const v of cotes){
  const a=[x+u*2.85,y+v*2.85,-1],b=[x+u*1.98,y+v*1.98,15]
  bar(a,b,.49,0xccc6af,6)
  g.socle(rectangle(a[0],a[1],1.3,1.3))
  if(detail)for(const h of [3.8,10.6]){
   const r=2.85-(h+1)*.87/16
   if(u===1)bar([x+r,y+v*r,h],[x-r,y+v*r,h],.24,pierre,4)
   if(v===1)bar([x+u*r,y+r,h],[x+u*r,y-r,h],.24,pierre,4)
  }
 }
 z.bar(p(x,y,13.8),p(x,y,15.7),2.72,pierre,16,4.38)
 bar([x,y,15.7],[x,y,20.5],4.38,0xc0bda9,16)
 bar([x,y,20.5],[x,y,20.82],4.58,creme,16)
 bar([x,y,20.83],[x,y,20.86],4.22,zinc,16)
 if(detail)for(let i=0;i<16;i++){
  const a=i*pi/8,X=x+4.4*Math.cos(a),Y=y+4.4*Math.sin(a)
  bar([X,Y,15.7],[X,Y,20.5],.097,pierre,4)
 }
}

function blitz(g,an){
 const {box,bar,detail,nom}=g
 const complet=an<1970
 // Trois grands halls ouest, séparés par des passages transversaux.
 for(const [y,d] of [[-38,26],[-2,35],[33.5,26.5]])sheds(g,-49.2,y,29,d,5.25,3,true)
 nef(g,-70,9,7,111,3.8,true)
 // Hall ventilé et appentis. L’appentis est plus étroit après la fermeture.
 const w=complet?14:7.6
 nef(g,-11-w/2,-2.25,w,98.5,6.45,true)
 sheds(g,-7.4,-2.25,6.8,98.5,4.8,16)
 if(complet){
  for(const y of [-32,30]){
   g.socle(rectangle(-.3,y,7,7))
   box(-.3,y,-1.7,7,7,6.2,brique)
   g.toit(-.3,y,4.5,7.3,7.3,1.6,zinc,false)
  }
 }
 for(const [y,d] of [[-23.4,22.4],[22,27]])sheds(g,38.2,y,17.4,d,5.45,2,true)
 murs(g,38,-1.8,16,17.5,8,creme)
 g.toit(38,-1.8,8,16.75,18.3,3.65,ardoise)
 box(40,-3,10.25,1.85,1.7,2.4,brique)
 nef(g,38,-46,19,10.6,4.3)
 nef(g,42,-61,26,6.4,4.3)
 nef(g,-17,-67,11.3,10,3.5)
 nef(g,-60,76,15,12,3.5)
 nef(g,-38.5,77,18,8.5,3.8)
 reservoir(g,11,-48.3)
 pavillon(g,-11.7)
 if(complet)pavillon(g,34)
 pendule(g,11.4,59.7)
 for(const x of (complet?[-2,4.6,18.2,24.8]:[-2,4.6])){
  box(x,81,-1,1.3,1.4,4.9,creme)
  box(x,81,3.8,1.55,1.65,.35,pierre)
  if(detail)bar([x,81,4.1],[x,81,4.65],.24,fonte,6)
 }
 for(const s of (complet?cotes:[-1])){
  const x=11.4+s*8.46
  box(x,81,-1.5,8,.55,2.76,pierre)
  if(detail){
   for(let j=0;j<20;j++)bar([x-3.8+j*.4,81,1.25],[x-3.8+j*.4,81,3.26],.046,acier,4)
   box(x,81,3,8,.1,.13,acier)
  }
 }
 if(complet)nom('ABATTOIR PUBLIC',-18,47.08,4.73,0,10.3,1.25)
}

// Cheminées de la filature. La section décroît jusqu’aux anneaux de
// couronnement. Leurs hauteurs restent des estimations par les ombres.
function cheminee(g,x,y,h){
 const {bar,box,z,p}=g
 g.socle(rectangle(x,y,5,5))
 box(x,y,-1.5,5,5,7,brique)
 box(x,y,5.5,5.35,5.35,.47,pierre)
 z.bar(p(x,y,5.96),p(x,y,h),2.02,brique,12,1.11)
 for(const t of [h-2.6,h-.48])bar([x,y,t],[x,y,t+.4],1.38,tuile,12)
 bar([x,y,h],[x,y,h+.12],.93,ombre,12)
}

function bessonneau(g,an){
 const {box,detail}=g
 // Les redents se comptent le long de l’allée du Mail. Le volume
 // oriental plus récent est absent de la projection de 1900.
 nef(g,-105,4,13.6,280,5.9,true)
 nef(g,-64.5,-117.8,57.5,31,8.1)
 nef(g,-79,-40.5,29,106,9.5,true)
 sheds(g,-51.8,-39,18,104,6.1,17)
 sheds(g,-72.6,72.4,43,103,6.6,16)
 for(const [x,w] of [[-23,17],[-2.8,18],[17.4,16]])nef(g,x,-119,w,32,5,true)
 nef(g,-24,24,24,233,6.7,true)
 sheds(g,7.5,-36.8,27,105,6.75,16)
 sheds(g,2.4,79,28.5,118,6.7,19)
 nef(g,37.5,-59,13.6,149,5.3,true)
 nef(g,27.7,77,12.5,116,5.45,true)
 nef(g,53,-116,19.5,34,8,true)
 nef(g,50.5,-32,23,73,7.7,true)
 nef(g,50,80,20,105,7.35,true)
 if(an>=1919){
  sheds(g,100,-63,47,146,6.7,23)
  sheds(g,94,76,49,109,6.4,18)
  nef(g,95,16,44,12,6.65)
  if(detail===2)for(let i=0;i<6;i++)for(let j=0;j<5;j++){
   box(74+8*i,86.5+6*j,7.57,2.85,2.85,1.55,0xd7e3df)
  }
 }
 cheminee(g,-38,121,37)
 cheminee(g,-38,143,45)
 cheminee(g,45,24,39)
 if(detail){
  for(let i=0;i<14;i++){
   box(-87,-88+i*7.26,10.43,1.07,1.07,1.72,acier)
   box(-70,-88+i*7.26,10.43,1.07,1.07,1.72,acier)
  }
 }
 g.nom('BESSONNEAU',-24,140.6,4.1,0,16,2.1)
}

export function usines(plan){
 return [
  {id:'abattoir-moll',xy:plan([-.56555448,47.4713923]),a:-42.7,r:46,debut:1847,fin:1910,
   empreintes:[[0,0,62,62]],dessiner:moll},
  {id:'abattoir-blitz',xy:plan([-.56636238,47.4715605]),a:-42.7,r:115,debut:1910,fin:1991,
   empreintes:[[-7,-15,134,126],[-34,66,80,38],[24,64,40,39]],dessiner:blitz},
  {id:'bessonneau-mail',xy:plan([-.537549,47.4696111]),a:31,r:198,debut:1840,fin:1966,
   empreintes:[[-21,4,183,282],[95,-4,52,268]],dessiner:bessonneau}
 ]
}
