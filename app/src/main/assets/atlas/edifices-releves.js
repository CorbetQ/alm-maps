import {usine,saintLaurent,technocampus,eau,atoll} from './ateliers-releves.js'
// Silhouettes actuelles contrôlées sur l'orthophoto IGN des visites.
// Toutes les dimensions sont en mètres dans le repère local de l’atlas.
// Les hauteurs des éléments secondaires et la trame des baies sont estimées.
import {repere} from './patrimoine-durable.js'
import {color} from './formes.js'

const verre=0x425d70,bardage=0x333e50,alu=0xa4b4bf,ivoire=0xf1eddc
const signes=[-1,1]
function hall(g,x,y,w,d,h,k){
 g.socle([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2,y+v*d/2]))
 g.box(x,y,-1.6,w,d,h+1.6,k)
}
function vitrine({box,detail},x,y,w,h,haut=0){
 box(x,y,haut,w,.17,h,verre)
 box(x,y,haut+h,w+.06,.4,.18,alu)
 if(!detail)return
 const n=Math.ceil(w/2.5)
 for(let j=0;j<=n;j++)box(x+(j/n-.5)*w,y,haut,.13,.28,h,alu)
 if(h>4)box(x,y,haut+2.7,w,.26,.12,alu)
}

// Fiche 176. Enveloppe extérieure 3742335 et noyau 4169699. Le pan
// principal épouse les deux congés à l'ouest. Ses nervures suivent la
// courbure. L'annexe orientale et le hall bas ont des niveaux distincts.
function arena(g){
 const {socle,box,bar,quad,detail,nom}=g
 const w=30.9,r=14.9,est=23.2
 const ligne=y=>[
  -55.1+r-Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(y)-w+r)**2)),
  13.15+5.88*(1-(y/w)**2)
 ]
 const noeuds=detail===2?40:detail?24:12
 const bord=[]
 for(let i=0;i<=noeuds;i++){
  const y=-w+2*w*i/noeuds,[x,h]=ligne(y)
  bord.push([x,y,h])
 }
 socle([...bord,[est,w],[est,-w]])
 for(let i=1;i<bord.length;i++){
  const a=bord[i-1],b=bord[i],[x,y,h]=a,[X,Y,H]=b
  quad(color(0x515968,1+.18*y/w),a,[est,y,h],[est,Y,H],b)
  quad(color(bardage,.86+.18*y/w),[x,y,-2],[X,Y,-2],b,a)
  quad(0x273440,[est,y,-2],[est,Y,-2],[est,Y,H],[est,y,h])
  if(detail){
   bar(a,b,.18,0x293342,5)
   bar([est,y,h],[est,Y,H],.15,0x293342,5)
   if(detail===2)for(let u=-39;u<est;u+=3.8)bar([u,y,h+.02],[u,Y,H+.02],.042,0x697280,4)
  }
 }
 for(const s of signes){
  box(-8.5,s*w,-1.2,63.4,.28,14.4,bardage)
  box(-8.5,s*w,12.95,63.5,.4,.29,0x252f41)
  if(detail)for(let j=0;j<21;j++)box(-39.8+j*3.1,s*(w+.15),4.3,.085,.075,8.52,0x445061)
 }
 hall(g,39.1,-.6,31.8,60.9,10.94,0x515562)
 box(39,-7,10.94,31.7,46.6,.15,0x68707c)
 hall(g,22,25.15,44.9,11.42,6.6,0x3e4650)
 box(22,25.15,6.6,45,11.6,.3,0x818994)
 vitrine(g,-8,31.12,57,4.52)
 vitrine(g,14,-31.12,23.5,4.25)
 for(const s of signes){
  const u=s>0?5:14,l=s>0?48:24
  box(u,s*32.47,4.49,l,3.37,.28,alu)
  box(u,s*34.09,4.37,l,.18,.51,ivoire)
  if(detail){
   for(let j=-2;j<=2;j++)box(u+j*l*.225,s*33.45,-1,.27,.25,5.51,alu)
   box(u,s*31.48,2.77,12,.44,1.42,0x172b3b)
   nom('ARENA LOIRE',u,s*31.72,2.88,s>0?0:Math.PI,11.8,1.18)
  }
 }
}

// Moulin de Villevêque, photo de 2016, fiche 137. Les contreforts
// descendent dans le bras du Loir en conservant la cote du moulin.
// Le seuil hydraulique reste à relever indépendamment du niveau d’eau.
function moulin({box,bar,detail,quad}){
 const k=0xb3a18a,b=0x5e645d
 box(-1.85,6.45,-4.5,10.43,16.3,5.5,k)
 box(2.42,-11.03,-4.5,10.74,7.36,5.45,k,.24)
 for(const x of [-7,3.25])for(const y of [-.57,6,12.9]){
  const s=x<0?-1:1
  const coin=(t,h)=>[x+s*(h<0?2.45:.34),y+t*(h<0?1.31:.87),h]
  const a=coin(-1,-3.3),b=coin(1,-3.3),c=coin(1,2.1),d=coin(-1,2.1)
  quad(k,a,b,c,d)
  for(const t of signes)quad(0x95816e,[x,y+t*1.31,-3.3],coin(t,-3.3),coin(t,2.1),[x,y+t*.87,2.1])
  box(x+s*.17,y,2.08,.7,1.86,.18,0xc1b399)
 }
 box(-1.2,17.4,1.82,3.86,6.36,.3,0x806349)
 for(const x of [-3, .6]){
  bar([x,15,-.6],[x,19,1.8],.135,b,5)
  box(x,17.4,3.03,.12,6.36,.11,b)
  for(let i=0;i<6;i++)box(x,14.4+i*1.2,2,.095,.095,1.08,b)
  if(detail)box(x,17.4,2.62,.067,6.3,.061,b)
 }
 // Platelage, diagonales et jardinières de la passerelle sur la
 // photographie de 2016. Conserver dégagé l'axe du passage.
 if(detail){
  for(let i=0;i<25;i++)box(-1.2,14.34+.253*i,2.117,3.79,.235,.047,0xad8563)
  for(const x of [-3.08,.68]){
   for(let j=0;j<3;j++){
    const y=15.23+j*1.94
    box(x,y,2.68,.37,1.38,.29,0x69594a)
    for(let i=0;i<5;i++)box(x,y+(i-2)*.252,2.94,.42,.27,.15+.09*Math.sin(i),i%2?0x577441:0x6a8b4e)
   }
   bar([x,14.18,-.34],[x,18.3,1.8],.127,b,5)
   bar([x,17.1,.35],[x,20.44,1.8],.091,b,5)
  }
 }
 // Liaison piétonne courte, au pied sud de l’édifice.
 for(let i=0;i<10;i++)box(-1.2,20.7+i*.36,-.45,3.91,.37,2.42-i*.195,0xb7af9c)
}

const sites=[
 [[4169699,3742335],5862.7,3068.3,-.037,67,arena],
 [[44263941,44263940],498.6,2716.12,-.245,99,saintLaurent],
 [[21320518,3742162],4693.3,-2773.63,-.65,72,technocampus],
 [[3786220],-960.63,-2645.1,0,90,eau],
 [[44932910],2650.06,-2694.66,-.118,194,usine],
 [[44933814],2987.17,-3452.7,-.342,164,usine],
 [[17961634],8182.84,-4756.28,.683,202,usine],
 [[44290764],2424.61,293.54,.533,176,usine],
 [[],9942.77,-10332.11,-.05,29,moulin],
 [[], -5214.4,-1660.12,0,186,atoll]
]
export function edificesReleves(z){
 if(z.m.temps||z.m.layers?.buildings===false)return
 const code=z.code
 for(const [ids,x,y,a,r,dessiner]of sites){
  if(z.aerial?!z.inView(x,y,r,36):!z.close(x,y,z.R+r+8))continue
  z.code=z.codes?.get(ids.includes(z.m.selected)?z.m.selected:ids[0])||0
  const f=dessiner===usine?z.F.bati?.find(s=>s.id===ids[0]):null
  if(dessiner(repere(z,x,y,a,z.level(x,y)),ids[0],f,a)===false)continue
  if(ids.length&&z.F.bati)z.F.bati=z.F.bati.filter(f=>!ids.includes(f.id))
 }
 z.code=code
}
