// Géométrie locale en mètres, X vers le chevet. Emprises IGN de l'atlas,
// clichés référencés dans Bourgs1925.md et dossier de contrôle Nefs.md.
// Les baies cachées et les états de pierre anciens sont des restitutions.
import {chantier} from './ouest-1925.js'
const pi=Math.PI,pierre=0xe0cba6,blanc=0xf5dfbd,roc=0x897c70,bois=0x753d35
const deux=[-1,1]
function travees({baie,box,detail},xs,y,a,h,d,w=1.14,cintre=.56){
 for(const x of xs)baie(x,y,a*pi/2,h,w,d,undefined,cintre)
 if(detail)for(let j=1;j<xs.length;j++){
  const u=(xs[j-1]+xs[j])/2
  box(u,y+a*.28,-1,.74,.72,h+d+.67,pierre)
  box(u,y+a*.28,h+d-.36,.82,.8,.18,blanc)
 }
}

// Béhuard. Les deux gouttereaux sont orthogonaux. La petite flèche
// repose sur le pignon transversal et le soubassement déborde au sud.
function behuard(c,g){
 const {corps,box,baie,rosace,detail}=c
 const mur=0xa79a83
 corps(-2.2,1.22,19.4,6.42,7.53,4.35,mur)
 corps(4.02,-1,7.02,14.4,8.28,5.51,mur,true)
 corps(8.13,3.8,1.47,4.04,5.31,1.44,mur,true)
 box(4.02,4.93,11.21,1.86,1.84,3.88,roc)
 box(4.02,4.93,14.91,2.16,2.16,.27,blanc)
 for(const s of deux){
  baie(4.02,4.93+s*.93,s*pi/2,13.4,.74,1.27,0x26374a)
  baie(4.02+s*.94,4.93,s>0?0:pi,13.4,.74,1.27,0x26374a)
  baie(4.02+s*1.14,6.22,pi/2,4.4,1.1,3.07,undefined,.88)
  box(4.02+s*3.1,6.22,-1,.59,.63,9.37,roc)
 }
 for(let i=0;i<8;i++){
  const q=j=>g.p(4.02+1.23*Math.cos(j*pi/4),4.93+1.23*Math.sin(j*pi/4),15.15)
  g.z.tri(q(i),q(i+1),g.p(4.02,4.93,20.77),i<4?0x465b73:0x34445c)
 }
 g.bar([4.02,4.93,20.68],[4.02,4.93,22],.062,0x34445c)
 g.bar([3.68,4.93,21.58],[4.36,4.93,21.58],.065,0x34445c)
 rosace(4.02,6.24,10.12,.73,pi/2)
 baie(-11.93,1.22,pi,.28,1.84,3.44,bois,.81)
 travees(c,[-9.5,-5.24,-1.03],4.45,1,3.01,3.2,1.25,.84)
 // Assise irrégulière. La coupe exacte du rocher n'est pas connue.
 for(const [x,y,w,d,h]of [[-9.2,4.13,5.36,1.75,1.95],[-5,4.1,3.6,1.39,1.48],[-2,4.1,2.5,1.31,1.05],[1.45,6,2.1,1.26,1.37]]){
  const pt=(s,t,u)=>[x+s*w*(.5-.14*u),y+t*d*(.5-.21*u),u?h*(.91+.1*s-.06*t):-2.7]
  for(const s of deux){
   g.quad(roc,pt(-1,s,0),pt(1,s,0),pt(1,s,1),pt(-1,s,1))
   g.quad(0x736e65,pt(s,-1,0),pt(s,1,0),pt(s,1,1),pt(s,-1,1))
  }
  g.quad(0xa19986,pt(-1,-1,1),pt(1,-1,1),pt(1,1,1),pt(-1,1,1))
 }
 if(detail)for(let i=0;i<4;i++)box(3.97,6.4+.22*i,-.41,2.45,.24,.89-.12*i,roc)
}

// Saint-Symphorien. Pignon de pierre et tour bardée sur la partie
// occidentale. Les pans du sanctuaire restent détachés de la nef.
function bouchemaine(c){
 const {corps,baie,box}=c
 corps(-.93,.16,30.18,11.02,9.21,5.39)
 corps(6.6,-6.52,14.32,4.47,7.38,1.87)
 corps(1.43,6.68,9.4,7.24,8.88,5.59,0xb7a58b,true)
 corps(-8.4,-5.87,5.24,4.38,6.14,2.16,pierre,true)
 for(const x of [-14.45,-10.46,-6.76,9.94,14.13])box(x,5.96,-1,.86,.89,9.26,pierre)
 for(const x of [-12.29,-8.71,-4.88,8.05,12.12])baie(x,5.705,pi/2,3.42,1.13,4.14)
 for(const x of [-.16,3.03])baie(x,10.32,pi/2,4.41,1.22,3.75)
 for(const y of [-3.35,.17,3.61])baie(14.19,y,0,3.28,1.26,4.36)
 baie(-16.04,.16,pi,.11,2.33,4.08,bois)
 // Le pied du beffroi pénètre les deux versants. Éviter la lévitation
 // de la tour indépendante qui ne commence qu’à 13 m.
 box(-5.83,-2.68,9.2,4.01,4.01,4.21,0x52667c)
}

function erigne(c){
 const {corps,abside,baie}=c
 corps(-1.72,.24,22.58,10.76,6.87,5.03)
 corps(.16,.27,6.08,20.18,6.76,4.28,pierre,true)
 corps(5.47,-5.35,5.78,8.81,5.38,3.07,pierre,true)
 corps(5.1,5.74,5.24,7.62,5.26,3.23,pierre,true)
 abside(8.47,.05,4.08,6.71,4.78,5)
 for(const s of deux){
  for(const x of [-10.45,-6.03])baie(x,.24+s*5.4,s*pi/2,2.09,1.26,3.21)
  baie(.16,.27+s*10.11,s*pi/2,2.16,1.42,4.34,undefined,.8)
  baie(5.44,s>0?9.57:-9.78,s*pi/2,1.71,1.21,2.86)
 }
}

function etienne(c){
 const {corps,abside,baie,rosace}=c
 corps(-2.9,-.31,35.65,9.55,8.29,5.03)
 corps(.42,.12,10.28,24.07,8.45,4.91,pierre,true)
 corps(9.03,-6.47,7.84,6.14,5.46,2.62)
 corps(7.84,5.5,6.2,5.75,5.46,2.42)
 abside(13.13,1.29,5.17,7.72,4.53,12)
 for(const s of deux){
  travees(c,[-17.63,-12.11,-6.97],-.31+s*4.79,s,2.66,4.45,1.29,.89)
  for(const x of [-.58,1.42])baie(x,.12+s*12.06,s*pi/2,2.6,1.6,5.02,undefined,.9)
 }
 baie(-20.75,-.31,pi,.08,2.34,4.33,bois,.88)
 rosace(-20.75,-.31,6.48,1.46,pi)
}

// La vue de 2006 montre des bras nettement saillants et des collatéraux
// moins hauts. La lanterne indépendante n'est documentée qu'à partir de 1925.
function sylvain(c){
 const {corps,abside,baie,box}=c
 corps(-1.65,-.87,41.67,9.57,10.44,5.48)
 corps(-10.16,4.94,24.69,5.38,7.32,2.67)
 corps(7.44,-.87,11.95,23.12,10.56,5.23,pierre,true)
 abside(18.71,-.87,4.77,10.42,5.38,6)
 box(-18.67,1.46,7,6.23,6.23,7.86,pierre)
 for(const s of deux){
  travees(c,[-14.28,-8.32,-2.32],s>0?7.65:-5.68,s,2.12,4.61,1.74,.81)
  for(const x of [5.93,8.95])baie(x,-.87+s*11.58,s*pi/2,2.3,1.76,5.85,undefined,.85)
 }
 baie(-22.51,1.01,pi,.15,2.16,5.61,bois,.78)
}

function soulaines(c,g){
 const {corps,abside,baie,box,rosace}=c
 corps(-3.42,.96,31.65,11.82,8.76,4.91)
 corps(6.91,-6.15,13.28,6.4,5.87,2.74)
 abside(12.38,1.02,5.83,8.77,4.89,10)
 // Le mur gouttereau de 2018 est continu entre les fenêtres.
 for(const x of [-16.49,-10.97,-4.85,1.19,7.3])baie(x,6.9,pi/2,3.4,1.38,3.46)
 baie(.18,6.91,pi/2,.13,1.58,2.54,bois)
 baie(-19.28,.96,pi,.09,2.48,4.27,bois)
 rosace(-19.28,.96,6.34,.54,pi)
 for(const t of deux)box(-19.32,.96+t*5.03,-.52,.62,.85,9.22,blanc)
 box(-15.87,-.47,8.66,5.5,5.5,3.57,pierre)
 for(const t of deux)g.bar([-19.32,.96+t*5.98,8.9],[-19.32,.96,11.6],.15,blanc)
}

const nefs=[
 [44193022,'behuard',[-.64345232,47.37973615],-51,behuard],
 [44804215,'bouchemaine',[-.6091023,47.42221646],14,bouchemaine],
 [44620689,'erigne',[-.53429612,47.40013579],4,erigne],
 [44589495,'etienne',[-.43027057,47.50064288],21,etienne],
 [21319967,'sylvain',[-.46910884,47.51954918],-50,sylvain],
 [44317516,'soulaines',[-.52257199,47.36437189],-16,soulaines]
]
export const toursIndependantes=new Set([44927800,44599224,...nefs.slice(1).map(s=>s[0])])
export function nefsRelevees(plan){
 return nefs.map(([batiId,id,centre,a,faire])=>({
  id:'nef-'+id,batiId,xy:plan(centre),a,r:32,debut:1900,fin:2011,actuel:true,
  empreintes:[],dessiner:g=>faire(chantier(g),g)
 }))
}
