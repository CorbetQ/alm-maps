// Neuf secteurs du nord d’ALM. Les axes et dimensions sont donnés en mètres.
// Dates des documents, choix et inconnues dans versions/controles/Epoques/Nord1925.md.
import {color} from './formes.js'

const ardoise=0x465573,pierre=0xe6d6b7,blanc=0xf5ebd6,brique=0xa85c42
const vitrail=0x394659,bois=0x795442,fer=0x49535a,pi=Math.PI
const signes=[-1,1]
function fleuron({bar},x,y,h,r=.85){
 bar([x,y,h-.2],[x,y,h+1.5*r],.064,fer,5)
 bar([x-.38*r,y,h+r],[x+.38*r,y,h+r],.06,fer,4)
}
function pointe({z,p,quad},x,y,h,r,v,n=8){
 const coin=(i,t,d)=>[x+t*Math.cos((i+.5)*2*pi/n),y+t*Math.sin((i+.5)*2*pi/n),h+d]
 for(let i=0;i<n;i++){
  const k=color(ardoise,.96+.23*Math.sin((i+.5)*2*pi/n))
  const a=coin(i,.8*r,.14*v),b=coin(i+1,.8*r,.14*v)
  quad(k,coin(i,r,0),coin(i+1,r,0),b,a)
  z.tri(p(...a),p(...b),p(x,y,h+v),k)
 }
}
function pignon({z,p,box,bar},x,y,h,w,r,k){
 z.tri(p(x-w/2,y,h),p(x+w/2,y,h),p(x,y,h+r),k)
 for(const s of signes)bar([x,y,h+r],[x+s*w/2,y,h],.14,blanc,5)
 box(x,y,h+.12,w*.15,.12,r*.38,vitrail)
}
function enceinte({socle,box,toit,plaque,detail,bar},w,d,h){
 socle([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]])
 box(0,0,-1.7,w,d,h+1.7,pierre)
 toit(0,0,h,w+.6,d+.6,d*.32,ardoise,false)
 const n=Math.floor(w/4.5)
 for(const s of signes){
  const y=s*(d/2+.03)
  box(0,y,h-.72,w,.09,.19,brique)
  for(let i=0;i<n;i++){
   const x=(i+.5-n/2)*w/n
   plaque(x,y,0,0,2.1,h*.64,bois)
   if(detail){
    box(x,y,h*.64,2.56,.36,.19,blanc)
    for(const t of signes)bar([x+t*1.56,y,h-.15],[x,y,h-1.42],.105,bois,4)
   }
  }
 }
}
// Communs de la Thibaudière. La quatrième aile est déjà dans l’atlas.
function cavalerie(g){
 const {box,bar,detail}=g
 enceinte(g,27,14,6)
 for(const s of signes){
  box(0,s*7,4.4,6.1,1.66,6.85,pierre)
  box(0,s*7.9,5.1,6.65,.85,.27,brique)
  for(const u of signes)box(1.09*u,s*7.86,5.32,1.76,.2,2.8,bois)
  pignon(g,0,s*7.96,9.91,6.1,2.86,brique)
  for(const u of signes)g.quad(ardoise,[0,s*8.15,12.88],[u*3.47,s*8.15,9.64],[u*3.47,s*3,9.64],[0,s*3,12.88])
  if(detail){
   for(const u of signes){
    box(2.84*u,s*7.9,4.62,.22,.21,5.52,brique)
    bar([0,s*7.93,8.48],[u*2.35,s*7.93,9.61],.094,bois,5)
   }
   box(0,s*7.9,8.46,5.82,.18,.16,bois)
  }
 }
}
function voliere(g){
 const {box,bar}=g
 box(0,0,-.55,5,5,1.57,brique)
 for(let i=-2;i<=2;i++)for(const s of signes){
  box(i,s*2.16,.94,.12,.12,3,fer)
  box(s*2.16,i,.94,.12,.12,3,fer)
 }
 box(0,0,3.8,4.8,4.8,.33,pierre)
 pointe(g,0,0,4.09,3.84,3.5,4)
 bar([0,0,7.36],[0,0,8.35],.08,fer,5)
}
function tourelles(g){
 for(const [x,y,w]of [[-7.3,13.55,5.45],[-7.48,-12,5.32],[6,13.26,5.42],[6.36,-14.5,6.15]]){
  g.socle([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w*.5,y+v*w*.5]))
  g.box(x,y,-1.7,w,w,19.2,pierre)
  for(const z of [.3,5.28,11.71])g.box(x,y,z,w+.28,w+.28,.31,blanc)
  for(const s of signes)for(const z of [1.73,6.69]){
   g.box(x+s*w/2,y,z,.17,1.81,3.35,vitrail)
   g.box(x,y+s*w/2,z,1.82,.17,3.35,vitrail)
   if(g.detail){
    g.box(x+s*w/2,y,z,.23,.09,3.35,blanc)
    g.box(x,y+s*w/2,z,.09,.23,3.35,blanc)
   }
  }
  g.box(x,y,17.13,w+.56,w+.56,.45,blanc)
  pointe(g,x,y,17.52,w*.8,6.25,4)
  for(const s of signes){
   g.box(x+s*w*.5,y,14,.14,1.02,2.32,vitrail)
   g.box(x,y+s*w*.5,14,1.02,.14,2.32,vitrail)
  }
  g.box(x+.88,y-.66,17.5,1.15,.88,6.25,brique)
  g.box(x+.88,y-.66,23.51,1.39,1.08,.44,blanc)
 }
}
function epinard(g){
 // La carte du port montre une flèche avec quatre pointes d’angle.
 pointe(g,0,0,19,3.2,10.7)
 for(const x of signes)for(const y of signes)pointe(g,2.41*x,2.41*y,19.05,.63,2.6,4)
 fleuron(g,0,0,29.7)
}
function soulaire(g,an=1925){
 const {box,bar,detail}=g
 if(an===1925){
 // Rives de la nef et chaînages de la tour au-dessus du croisillon sud.
 for(const s of signes)for(const x of [-21.9,-16,-10.6,-5.1,-.2,5.1]){
  const y=s*4.85-.22
  box(x,y,-.55,.8,1,6.35,0xc0ad8e)
  box(x,y,5.73,.92,1.17,.23,blanc)
 }
 box(11,4.13,10,6.42,6.42,4.92,0xbca987)
 box(11,4.13,14.73,6.66,6.66,.47,blanc)
 for(const s of signes)for(const t of signes){
  box(11+t*.86,4.13+s*3.23,11.67,.59,.08,2.09,vitrail)
  box(11+s*3.23,4.13+t*.86,11.67,.08,.59,2.09,vitrail)
 }
 pointe(g,11,4.13,15.2,5.01,5.45,4)
 fleuron(g,11,4.13,20.65)
 }
 // Relevé du contour de 1965. Le terrain n'est pas horizontal et la
 // clôture suit la limite oblique au sud, avec une ouverture à l'ouest.
 const sol=(x,y)=>{
  const [u,v,h]=g.p(x,y)
  return g.z.level(u,v)-h
 }
 const limites=[[-21.2,12.6],[-21.2,6.45],[5.4,6.45],[5.4,10.27],[23.3,10.27],
  [23.3,-7.3],[27.2,-7.3],[31.9,16.54],[45.6,18.48],[43.5,35.9],[-21.2,23.5],[-21.2,15.2]]
 for(let i=1;i<limites.length;i++){
  const [x,y]=limites[i-1],[u,v]=limites[i]
  const l=Math.hypot(u-x,v-y),a=Math.atan2(v-y,u-x)
  const n=Math.ceil(l/2)
  for(let j=0;j<n;j++){
   const X=x+(u-x)*(j+.5)/n,Y=y+(v-y)*(j+.5)/n,h=sol(X,Y)
   box(X,Y,h-.58,l/n+.05,.39,1.42,0xc3b39c,a)
   if(detail)box(X,Y,h+.84,l/n+.05,.47,.12,0xd4c9b0,a)
  }
 }
 for(const y of [12.56,15.29])box(-21.2,y,sol(-21.2,y)-.42,.65,.65,1.78,blanc)
 // Desserte, estimée entre les rangées. Pas de noms ou d'emplacements
 // individuels dans la source aérienne.
 for(let i=0;i<30;i++){
  const x=-20.8+i*2,y=13.93+.18*(x+20.8)
  const q=(u,v)=>[u,v,sol(u,v)+.098]
  g.quad(0xd5c8ab,q(x-1,y-1),q(x+1,y-.64),q(x+1,y+1),q(x-1,y+.64))
 }
 if(!detail)return
 for(let i=0;i<17;i++)for(let j=0;j<4;j++){
  const x=-19+i*3.52,y=13.93+.18*(x+20.8)+[-5.29,-2.61,2.95,5.87][j]
  if(x>22&&y<18||x>4&&y<11.46)continue
  const b=sol(x,y)
  box(x,y,b-.05,1.95,.96,.29,0xb1a697,.175)
  bar([x-.83,y-.15,b+.22],[x-.83,y-.15,b+1.32],.074,fer,4)
  bar([x-.83,y-.48,b+.92],[x-.83,y+.18,b+.92],.067,fer,4)
 }
}

// Plan du donjon mesuré sur la limite extérieure du volume 44142561.
// L’intérieur reste ouvert, sans la triangulation LiDAR qui le coiffait.
function donjon(g){
 const {socle,box,bar,detail}=g
 const schiste=0x93806c,tuffeau=0xcab491
 socle([[-11,-8],[9,-8],[11,1],[10,8],[-11,8]])
 if(!g.z.level)return
 box(0,0,-4,21.5,16.3,4.35,0x89755c)
 for(const s of signes){
  for(const [x,w,h] of [[-7,8,13.7],[-.5,5,12.4],[5.9,7.8,11.8]]){
   box(x,s*7.5,-1,w,1.9,h+1,schiste)
   box(x,s*7.5,h,w,2,.29,tuffeau)
   for(const z of [5,10])box(x,s*8.46,z,.7,.08,1.29,vitrail)
  }
  box(s*10.1,0,-1,1.92,13.3,s===1?10:12.5,schiste)
  for(const y of [-4,0,4])box(s*11.1,y,7.92,.1,1.08,1.82,ombreBasse)
 }
 for(const [x,y,h,r] of [[-10.56,7.63,16.6,1.7],[-11,-7.8,13,1.6],[9.1,-8.2,12.1,1.6],[9.2,7.4,12.9,1.7],[.1,8.64,9.3,1.49],[-.9,-8.43,11.4,1.39]]){
  bar([x,y,-3],[x,y,h],r,schiste,9)
  bar([x,y,h-.69],[x,y,h-.34],r+.15,tuffeau,9)
  const u=Math.sign(x),v=Math.sign(y)
  if(Math.abs(x)>8)g.z.bar(g.p(x+u*2.7,y+v*2,-3.3),g.p(x,y,7.7),2.08,0x837362,6,.93)
 }
 // Deux souches et une échauguette en encorbellement au-dessus du mur sud.
 for(const x of [-9.9,-8.1])bar([x,6.6,12.8],[x,6.6,20.45],.77,0x937158,9)
 g.z.bar(g.p(0,8.89,8.2),g.p(0,9.25,10.64),1.61,schiste,8,2.77)
 bar([0,9.25,10.61],[0,9.25,13.8],2.79,tuffeau,8)
 bar([0,9.25,13.8],[0,9.25,14.18],2.96,schiste,8)
 for(let i=0;i<5;i++){
  const a=i*pi/4
  box(2.59*Math.cos(a),9.25+2.6*Math.sin(a),11.7,.16,.58,1.28,vitrail,a)
 }
 pignon(g,4.25,7.6,11.7,5.6,5.7,tuffeau)
 if(detail)for(let i=0;i<6;i++)box(3+i*.46,7.6,15.2-i*.95,.52,.9,.28,blanc)
}
const ombreBasse=0x423e37

function baie(g,x,y,h,r,H){
 const {z,p,box,bar}=g
 box(x,y,h,r*2,.09,H,vitrail)
 for(let i=0;i<12;i++){
  const arc=k=>[x+Math.cos(k*pi/12)*r,y,h+H+Math.sin(k*pi/12)*r]
  z.tri(p(x,y,h+H),p(...arc(i)),p(...arc(i+1)),vitrail)
  bar(arc(i),arc(i+1),.093,blanc,4)
 }
 for(const s of signes)box(x+s*r,y,h,.17,.18,H,blanc)
}
function montriou(g){
 const {box,bar,detail}=g
 g.socle([[-4.7,-3.6],[4.7,-3.6],[4.7,3.6],[-4.7,3.6]])
 box(0,0,-.8,9.4,7.2,8.52,0xc3b197)
 g.toit(0,0,7.7,9.8,7.58,4.02,ardoise,false)
 // Grande verrière et porte décalée de la façade est.
 baie(g,-1.23,-3.7,2.38,1.87,2.89)
 box(2.82,-3.72,0,1.42,.15,2.47,bois)
 pignon(g,2.82,-3.79,2.56,2.15,1.24,blanc)
 pignon(g,-1.23,-3.82,7.65,5.75,2.41,0xc5b49b)
 for(const x of [-4.33,1.72,4.36])box(x,-3.6,-.24,.39,.61,7.96,blanc)
 for(const x of [-1.84,-.62])box(x,-3.83,2.31,.1,.18,4,blanc)
 if(detail){
  for(const x of [-2.46,-1.23,0])baie(g,x,-3.86,5.68,.54,.39)
  for(const x of [-4.6,4.6])box(x,0,-.1,.38,7.3,1.18,0xa89984)
 }
 fleuron(g,-1.23,-3.81,10.06)
}
function logis(g){
 const {box,bar,toit,detail,socle}=g
 socle([[-5,-18.5],[4,-18.5],[4,22],[-5,22]])
 box(-.5,1.75,-1.7,9,40.5,13.84,pierre)
 for(const y of [-18.6,22.1])box(-.5,y,11.7,9.3,.28,.44,blanc)
 for(const s of signes){
  const x=s*4.52-.5
  g.quad(s>0?0x3c5068:0x566981,[x,-18.92,12.12],[x,22.42,12.12],[-.5,18.3,17.4],[-.5,-15.86,17.4])
  for(const z of [.3,5.28,11.71])box(x,1.75,z,.34,40.6,.33,blanc)
  for(const y of [-7,-3.5,0,3.5,7,18.5]){
   for(const z of [1.73,6.69]){
    box(x,y,z,.1,1.67,3.32,vitrail)
    box(x,y,z-.13,.39,1.92,.17,blanc)
    if(detail){
     box(x,y,z,.16,.09,3.28,blanc)
     box(x,y,z+2.35,.17,1.72,.1,blanc)
    }
   }
   if(y!==0){
    box(x-s*.88,y,12,1.9,1.73,2.14,pierre)
    box(x+s*.11,y,12.33,.16,1.17,1.47,vitrail)
    toit(x-s*.88,y,14.12,2.13,1.91,.73,ardoise,false)
   }
  }
  if(s<0)continue
  g.z.tri(g.p(-5,-18.92,12.12),g.p(4,-18.92,12.12),g.p(-.5,-15.86,17.4),ardoise)
  g.z.tri(g.p(-5,22.42,12.12),g.p(4,22.42,12.12),g.p(-.5,18.3,17.4),ardoise)
 }
 bar([-.5,-15.86,17.4],[-.5,18.3,17.4],.13,fer)
 tourelles(g)
}
function cour(g){
 const {z,p}=g
 if(!z.level)return
 const pt=(x,y)=>{const [u,v]=p(x,y);return [u,v,z.level(u,v)+.13]}
 // Les arbres masquent partiellement la volière sur la vue de juin 1949.
 for(let i=0;i<12;i++){
  const arc=(j,r)=>pt(r*Math.cos(j*pi/6),r*Math.sin(j*pi/6))
  z.quad(arc(i,10),arc(i+1,10),arc(i+1,18),arc(i,18),0xd6c6a9)
 }
 if(z.m?.layers?.trees===false)return
 for(const x of signes)for(const y of signes){
  const [u,v,h]=pt(5.8*x,5.8*y)
  z.bar([u,v,h-.5],[u,v,h+4.4],.28,bois,6)
  z.bar([u,v,h+3],[u,v,h+5.9],2.42,0x557c45,8,3.91)
  z.bar([u,v,h+5.9],[u,v,h+8.64],3.91,0x78a45a,8,1.31)
  z.bar([u,v,h+8.64],[u,v,h+8.87],1.31,0x86b45e,8,.35)
 }
}

const remplacements={donjon:44142561,thibaudiere:21319457,montriou:44381993,ecouflant:44927800,villeveque:44599224}
function nef(g,x,y,w,d,h,l,k=pierre){
 g.socle([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2,y+v*d/2]))
 g.box(x,y,-1.7,w,d,h+1.7,k)
 g.box(x,y,-.6,w+.24,d+.24,1.51,0xbfb1a2)
 g.box(x,y,h-.28,w+.21,d+.21,.35,blanc)
 const v=w>d,a=v?1:0,b=v?0:1
 const coin=(s,t)=>[x+s*(w/2+.24),y+t*(d/2+.24),h]
 for(const s of signes){
  const u=coin(s,s),r=coin(v?-s:s,v?s:-s)
  const f=[x+s*a*w/2,y+s*b*d/2,h+l],q=[x-s*a*w/2,y-s*b*d/2,h+l]
  const sommet=[f[0],f[1],h]
  g.quad(s>0?0x465573:0x5b7088,u,r,q,f)
  g.z.tri(g.p(...u),g.p(...coin(v?s:-s,v?-s:s)),g.p(...f),k)
  if(g.detail){
   g.bar(u,f,.126,blanc,5)
   g.bar(r,q,.126,blanc,5)
   g.bar(sommet,f,.1,blanc,4)
  }
 }
}
function lancettes(g,x,y,h,s=1){
 const {box,bar,z,p}=g,r=.68*s
 const p0=[x,y,h+2.21*s]
 box(x,y,h,r*2,.09,2.4*s,vitrail)
 for(const u of signes){
  const coin=[x+u*r,y,h+2.4*s],sommet=[x,y,h+3.46*s]
  z.tri(p(...p0),p(...coin),p(...sommet),vitrail)
  bar([x+u*r,y,h],coin,.117,blanc,4)
  bar(coin,sommet,.11,blanc,4)
 }
 if(g.detail===2){
  box(x,y,h,.075,.16,3.35*s,0x899aa4)
  box(x,y,h+1.6*s,r*2,.17,.061,0x899aa4)
 }
}
function ecouflant(g){
 const {box,bar}=g
 // Les deux bras du transept bordent le petit chevet à pans coupés.
 nef(g,0,-4,10.06,39.2,10.85,4.93,0xe6ddc9)
 for(const s of signes){
  nef(g,s*7.26,7.7,4.39,16.3,8.12,2.26,0xdbd1bd)
  for(const y of [-20.9,-16,-11,-6,-1])box(s*5.09,y,-.44,.86,.75,9.98,0xd1c4ab)
  for(const y of [-18.5,-13.6,-8.6,-3.6]){
   const x=s*5.063
   box(x,y,3.28,.13,1.43,4.26,vitrail)
   for(const t of signes){
    box(x,y+t*.76,3.2,.19,.15,4.52,blanc)
    bar([x,y+t*.78,7.54],[x,y,8.28],.14,blanc,4)
   }
  }
  baie(g,s*7.19,15.92,2.26,.9,3.62)
  baie(g,s*7.19,-.52,2.26,.9,3.62)
 }
 bar([0,14.58,-1],[0,14.58,8.13],4.6,pierre,10)
 pointe(g,0,14.58,8.07,4.84,4.06,10)
 for(let i=1;i<5;i++){
  const a=i*pi/5
  box(4.44*Math.cos(a),14.58+4.44*Math.sin(a),2.65,.18,1.31,4.34,vitrail,a)
 }
 // Corps du clocher-porche raccordé à la tour indépendante de bourgs-1925.
 box(.5,-19.3,-1,6.32,6.3,12.16,pierre)
 for(const s of signes){
  box(.55+s*3.14,-23.7,-1,.81,1.46,12.02,0xc3b495)
  box(.55+s*3.11,-22.36,10.65,.66,.85,5.74,blanc)
 }
 baie(g,.52,-23.72,0,1.59,3.11)
 box(.52,-23.81,0,.088,.12,4.68,bois)
 pignon(g,.52,-23.89,5,4.38,1.83,0xd6c6a9)
 baie(g,.51,-23.74,7.21,.67,1.42)
 for(let i=0;i<3;i++)box(.52,-24.21-i*.41,-.5,4.18+i*.47,.45,.77-i*.125,0xc4b49f)
}
function villeveque(g){
 // Mur nord continu, porte occidentale et petit croisillon autour de la tour.
 const {box,bar}=g
 nef(g,-.06,-.81,43.72,10.86,8.66,5.48,0xb7a591)
 nef(g,.65,6,10.95,4.04,7.73,2.47,0xad9a84)
 box(.4,5.2,6,4.69,4.69,4.92,0xbca48c)
 for(const x of [-18.7,-13.3,-7.95,-2.61,2.73,8.15,13.43,18.75]){
  lancettes(g,x,-6.29,3.13,1.2)
  if(Math.abs(x)>6)lancettes(g,x,4.68,3.13,1.2)
  for(const s of signes)if(Math.abs(x)>6||s<0)box(x+2.28,-.81+5.52*s,-.69,.75,.91,7.18,0xcdbca0)
 }
 for(const s of signes){
  box(-21.96,-.8+s*3.87,-.5,1.08,.97,9.1,pierre)
  box(21.86,-.8+s*3.53,-.5,.87,.82,8.25,pierre)
 }
 box(-22.02,-.8,.01,.3,2.89,3.7,bois)
 box(-22.19,-.8,.01,.16,.12,3.74,ombreBasse)
 for(let i=0;i<12;i++){
  const arc=k=>[-22.16,-.8+1.53*Math.cos(k*pi/12),3.7+1.53*Math.sin(k*pi/12)]
  g.z.tri(g.p(-22.16,-.8,3.63),g.p(...arc(i)),g.p(...arc(i+1)),bois)
  bar(arc(i),arc(i+1),.23,blanc,5)
 }
 for(const y of [-1.62,0])box(-21.98,y,6.06,.12,.58,2.85,vitrail)
 fleuron(g,-21.9,-.81,14.1,.68)
}
function palais(g){
 const {box,bar,detail}=g
 // Gablet méridional et perron, d’après les élévations POP AP12R052388 et 89.
 box(0,.15,-.38,8.94,.37,7.32,0xad9982)
 pignon(g,0,.34,6.92,9.07,5.27,0xb7a68c)
 baie(g,-1.58,.42,3.34,.66,1.64)
 baie(g,.38,.42,3.34,.66,1.64)
 box(2.84,.41,.42,1.69,.14,3.26,bois)
 for(let i=0;i<3;i++)box(2.8,.86+i*.4,-.54,2.63,.43,1.05-.17*i,0xa99881)
 bar([-4,-7.3,4],[-4,-7.3,12.82],.53,0xc1ac8e,10)
 bar([-4,-7.3,12.76],[-4,-7.3,13.05],.67,pierre,10)
 if(detail)for(const y of [-5.7,-4.84,-11.4,-10.54]){
  box(4.27,y,3.24,.23,.69,1.72,vitrail)
  for(const s of signes)box(4.41,y+s*.42,3.2,.12,.13,1.73,blanc)
 }
}

// Le tablier géoréférencé est conservé. Deux parements enjamblent les douves.
function pont(g){
 const {z,p,quad,box,bar}=g
 if(!z.level)return
 const h=p(0,0)[2],k=z.aerial?(z.m.exaggeration??1):1
 const top=y=>(z.m?.layers?.relief===false?5.5:(30.75-.008*y-(z.origin??30))*k)-h
 const longueur=34.1/6
 for(let j=0;j<=6;j++){
  const y=j*longueur
  box(0,y,top(y)-4.5,4.07-.007*y,.63,4.38,0xc0ad8e)
  if(j===6)break
  for(const s of signes){
   const arc=i=>{
    const a=pi*i/10,t=y+longueur*.5*(1-Math.cos(a))
    return[s*(2.1-.0035*t),t,top(t)-1.41+1.35*Math.sin(a)]
   }
   const mur=([x,t])=>[x,t,top(t)+.71]
   for(let i=0;i<10;i++){
    const a=arc(i),b=arc(i+1)
    quad(0xc9b794,a,b,mur(b),mur(a))
    if(s===1)quad(0x887563,a,b,[-b[0],b[1],b[2]],[-a[0],a[1],a[2]])
    if(g.detail)bar(a,b,.12,blanc,5)
   }
   bar(mur(arc(0)),mur(arc(10)),.14,blanc,5)
  }
 }
}
// Le cliché de la face sud montre un comble continu et de hautes souches.
// La tour maîtresse est déjà présente, ajout du couronnement en saillie.
function couronnement(g){
 const {box,bar,z,p}=g
 for(const x of [-14,-8,3,7.8,12]){
  const y=26+x*.047
  box(x,y,10,1.76,1.39,11.44,0xb9977b)
  box(x,y,21.29,1.95,1.6,.41,pierre)
  for(const s of signes)box(x+.4*s,y,21.67,.43,.69,.38,brique)
 }
 box(-1.5,29.88,11.56,32,.72,.36,pierre,.047)
 if(!z.level)return
 const x=19.94,y=32.68,h=z.level(...p(x,y).slice(0,2))-p(0,0)[2]
 bar([x,y,h+12.59],[x,y,h+12.92],7.27,pierre,28)
 bar([x,y,h+12.92],[x,y,h+15.93],7.18,0xe4cdaa,28)
 bar([x,y,h+15.87],[x,y,h+16.29],7.29,blanc,28)
 for(let i=0;i<42;i++){
  const a=i*pi/21,u=Math.cos(a),v=Math.sin(a)
  box(x+6.84*u,y+6.84*v,h+11.75,.72,.61,.94,pierre,a)
  if(i%6===0)box(x+7.16*u,y+7.16*v,h+13.87,.15,.44,1.05,vitrail,a)
 }
 bar([x+6.47,y-1.6,h+9],[x+6.47,y-1.6,h+16.16],1.53,0xe0c7a6,14)
 pointe(g,x+6.47,y-1.6,h+16.16,1.89,5,12)
}
// Plessis-Macé. Pignon ajouré sur cour et son balcon de bois voisin.
function chapelle(g){
 const {z,p,bar,box,quad}=g
 box(.35,9.38,-1.8,9.26,2.1,12.58,0xb8a789,.19)
 box(.35,10.19,-1.8,9.25,2.77,12.62,pierre)
 const sommet=[.35,11.6,17.35]
 z.tri(p(...sommet),p(-4.3,11.6,10.76),p(5,11.6,10.76),pierre)
 for(const s of signes){
  const bord=[.35+s*4.65,11.6,10.76]
  quad(ardoise,sommet,bord,[bord[0],-2,10.76],[.35,-2,17.35])
  bar(sommet,bord,.22,blanc,6)
  box(bord[0],11.46,-1.1,.69,.8,12.44,blanc)
  pointe(g,bord[0],11.46,11.34,.66,1.92,4)
  if(g.detail)for(let i=1;i<=5;i++)box(.35+s*.775*i,11.6,17.08-i*1.098,.39,.61,.8,blanc)
 }
 fleuron(g,.35,11.6,17.3)
 for(let i=0;i<4;i++)lancettes(g,-2.14+1.66*i,11.68,3.1,1.07)
 box(.35,11.65,7,7.19,.32,.38,blanc)
 for(let i=0;i<16;i++){
  const pt=j=>[.35+2.27*Math.cos(j*pi/8),11.77,10.37+2.27*Math.sin(j*pi/8)]
  z.tri(p(.35,11.77,10.37),p(...pt(i)),p(...pt(i+1)),vitrail)
  bar(pt(i),pt(i+1),.16,blanc,5)
  if(i%2===0)bar([.35,11.82,10.37],pt(i),.085,pierre,4)
 }
 box(11.25,5.4,-1,4.77,.73,13.8,pierre)
 pignon(g,11.25,5.81,12.79,4.78,4.07,pierre)
 for(const t of signes)for(const h of [2.4,7.88])lancettes(g,11.25+t*.76,5.86,h,.91)
 for(const x of [18,26,34]){
  box(x,.04,10.76,3.06,2.68,2.69,pierre)
  pignon(g,x,1.43,13.38,3.16,2.47,pierre)
  lancettes(g,x,1.48,10.97,.78)
 }
 box(39,.7,5.18,13.83,1.82,.31,bois)
 for(const y of [5.66,6.53])box(39,1.55,y,13.72,.23,.16,bois)
 for(let i=0;i<23;i++){
  const x=32.4+i*.6
  box(x,1.55,5.37,.13,.12,1.21,bois)
  if(i%2===0)bar([x,0,3.15],[x,1.48,5.28],.133,bois,4)
 }
}

export function nord1925(plan){
 const sites=[]
 // Les centres des bâtiments proches sont projetés indépendamment pour
 // échantillonner le dénivelé du parc au pied de chaque objet.
 function repere(ll,a){
  const [X,Y]=plan(ll),u=Math.cos(a*pi/180),v=Math.sin(a*pi/180)
  return (id,x,y,r,dessin,rotation=0)=>sites.push({
   id:'nord-'+id,batiId:remplacements[id],xy:[X+u*x-v*y,Y+v*x+u*y],a:a+rotation,r,
   debut:1925,fin:1926,empreintes:[],dessiner:(g,an)=>{if(dessin!==soulaire)dessin(g);else if(g.z.level)soulaire(g,an)}
  })
 }
 const thi=repere([-.63741184,47.54264945],24)
 thi('thibaudiere',0,0,27,logis)
 thi('cavalerie',62,-69.1,21,cavalerie)
 thi('ecurie',34,-98,21,g=>enceinte(g,36,12.4,6.7),90)
 thi('grange',63.1,-129.3,40,g=>enceinte(g,70,7.8,4.8))
 thi('voliere',62,-98,7,voliere)
 repere([-.56941682,47.53073099],-23)('epinard',0,0,8,epinard)
 repere([-.54998873,47.57879102],14)('soulaire',0,0,62,soulaire)
 thi('cour',62,-98,21,cour)
 repere([-.67535008,47.54447232],0)('donjon',-89,-2,21,donjon,-27)
 repere([-.59459841,47.61227057],-22)('montriou',-12,-18.48,11,montriou,90)
  repere([-.53002996,47.52808289],35)('ecouflant',0,0,28,ecouflant)
 repere([-.42221333,47.56058257],21)('villeveque',0,0,26,villeveque)
 repere([-.50975792,47.56357185],0)('palais',7.56,-63.36,17,palais,43)
 const bourre=repere([-.54432796,47.60088896],0)
 bourre('pont',4.05,-76.98,44,pont,-.87)
 bourre('couronnement',0,0,50,couronnement)
 repere([-.67535008,47.54447232],0)('chapelle',-63,-33,61,chapelle,-62)
 return sites
}
