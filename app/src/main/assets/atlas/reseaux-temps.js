// Réseau historique hors ligne. Les axes ferroviaires encore exploités restent
// ceux du moteur. Seules les portions disparues ont un second tracé en 3D.
import * as axes from './axes-temps.js'

const dates=[1900,1950,1965,1980,2000,2010]
const etats={V:'voyageurs',F:'fret',C:'chantier',D:'désaffectée',X:'déposée'}
const sncf='https://ressources.data.sncf.com/explore/dataset/lignes-par-statut/'
const musee='https://www.petit-anjou.fr/'
const archives='https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/'
const tram=archives+'pages-histoire-co-2019/l-autobus-succede-au-tramway/index.html'
const serge=archives+'1989-1995/saint-serge-et-son-quartier/index.html'
const ign='https://remonterletemps.ign.fr/'
const R=6378137*Math.cos(47.47*Math.PI/180),U=Math.PI/180,Y=Math.asinh(Math.tan(47.47*U))
const coord=([x,y])=>[x/R/U-.555,Math.atan(Math.sinh(Y-y/R))/U]
const serie=[
 ['std','Tours – Saint-Nazaire · Saint-Laud','VVVVVV',[-133,626],sncf,'Axe SNCF 515 000, voies et quais anciens approximatifs.'],
 ['lm','Le Mans – Angers-Maître-École','VVVVVV',[1887,240],sncf,'Axe SNCF 450 000, hors détail des aiguilles.'],
 ['seg','Montreuil-Belfroy – pont de Segré','VFFFDD',[889,-2479],sncf,'SNCF 518 000. Fret repris en 1950 puis arrêté en 1995. Voie inactive en 2000 et 2010.'],
 ['ouest','Vers Segré · au-delà de Montreuil','VFXXXX',[-6235,-7760],ign,'Extrait du couloir observé en 1949. Fret interrompu en 1951.'],
 ['ancienne','Courbe du pont de Segré vers Saint-Serge','VFFXXX',[1065,-2092],ign,'Courbe ancienne avant la restructuration du marché de gros.'],
 ['gare','Faisceau de la gare Saint-Serge','VFFFXX',[376,-867],serge,'Accès ancien et voies de débord schématisés. Après 1944 le bâtiment voyageurs disparaît.'],
 ['corps','Raccordement de Saint-Serge à la ligne du Mans','VFFFDD',[1320,-2170],ign,'Accès fret après-guerre. Fin de desserte mal datée, fermeture administrative en 2008.'],
 ['raccord','Raccordement nord vers Écouflant','---FDD',[1492,-2430],sncf,'Nouvelle courbe restituée d’après les vues IGN de 1992 et les emprises ferroviaires.'],
 ['loudun','Maître-École – La Pyramide · vers Loudun','VDXXXX',[3975,3516],sncf,'Voie interrompue au sud après la destruction du pont sur la Loire. Limite de dépose incertaine.'],
 ['fleche','Saint-Barthélemy – vers La Flèche','VFXXXX',[4180,0],ign,'Axe approché jusqu’au secteur de Villevêque. Fret vers Durtal jusqu’en 1951.'],
 ['noyant','Petit Anjou · Angers – Trélazé vers Baugé','VDXXXX',[6190,1844],musee,'Voie métrique à partir de 1893. Service arrêté en 1948. Position relative aux voies principales estimée.'],
 ['pruniers','Petit Anjou · Angers – Pruniers vers Bécon','-FXXXX',[-3100,2864],musee,'Ligne de 1909. Seul le fret de Bécon subsiste en 1950, jusqu’en 1955. Tracé partiel.'],
 ['A','Ligne A · Roseraie – Avrillé-Ardenne','-----C',[258,-732],'https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/2008-2013/index.html','Essais à Avrillé le 7 mai 2010. Tracé inaugural via le Ralliement. Ouverture le 25 juin 2011.']
]
const geometries=new Map()
export function lignesTemps(an,tram1900=[]){
 const i=dates.indexOf(an)
 if(i<0)return []
 const lignes=[]
 for(const [id,nom,chrono,vue,source,precision] of serie){
  const statut=etats[chrono[i]]
  if(!statut)continue
  if(!geometries.has(id))geometries.set(id,axes[id].map(coord))
  lignes.push({an,id,nom,statut,type:id==='A'?'tram':'train',centre:coord(vue),
   source,precision,points:geometries.get(id)})
 }
 for(const v of tram1900){
  if(an!==1900&&!(an===1950&&v.id==='T'))continue
  lignes.push({an,id:v.id,nom:v.nom,type:'tram',statut:an===1900?'voyageurs':'désaffectée',
   centre:v.points[Math.floor(v.points.length/2)],points:v.points,source:tram,
   precision:an===1900?'Tracé de fin 1900, parcours et terminus reconstitués.':
   'Dernière desserte le 30 avril 1949. Tracé de 1900 affiché pour comparaison, sans circulation en 1950.'})
 }
 return lignes
}

// L'embranchement actuel de la zone industrielle Saint-Barthélemy
// rejoint la ligne du Mans au nord du site de la première bifurcation.
function industriel(v){
 const {X:x,Y:y}=v
 return x>2490&&x<4900&&y< -530&&y> -1510
}
// Le pont de Pruniers est antérieur à la deuxième vue, mais pas à 1900.
// Ses piles sont aussi des anneaux intérieurs de la Maine dans le fond MVT.
// Créer une vue locale de Trace préserve la texture du lit et les caches
// des autres dates, même si le Path2D d'origine a déjà été calculé.
function pruniers1900(f){
 if(f.p?.s!==1429911||!f.lines?.length)return f
 const lignes=f.lines.filter((anneau,i)=>i===0||!anneau.length||!anneau.every(({x,y})=>
  Math.hypot(x+3132.3,y-2852.8)<6||Math.hypot(x+3078.9,y-2875.6)<6))
 return lignes.length===f.lines.length?f:Object.create(f,{
  lines:{value:lignes},_path:{value:null,writable:true}
 })
}
const visible=(z,x,y,r)=>z.aerial?z.inView(x,y,r,8):z.close(x,y,z.R+r+8)
// Profils NGF échantillonnés dans ouvrages.bin. Le relief du lit de la Maine
// ne peut pas servir d'appui aux rails sur les tabliers. Raccord sur les rives.
const tabliers={
 seg:[[[843.76,-2527.23,22.94],[890.1,-2477.55,22.99],[932.41,-2432.19,22.98]]],
 pruniers:[[[-3175.51,2834.5,26.41],[-3109.72,2862.62,25.46],[-3035.72,2894.26,24.5]]],
 A:[[[352.02,-1092.83,24.75],[339.26,-1099.63,25.17],[328.56,-1105.05,25.64],[316.94,-1110.21,26.15],
[304.33,-1115.43,26.61],[294.61,-1119.42,26.9],[282.19,-1124.47,27.19],[268.45,-1130.07,27.43],
[256.88,-1134.79,27.52],[243.41,-1140.33,27.55],[229.68,-1146.11,27.45],[215.95,-1151.91,27.25],
[202.17,-1157.58,26.93],[188.32,-1163.1,26.51],[174.47,-1168.59,25.98],[161.02,-1173.92,25.42],
[149.59,-1178.41,24.9],[135.78,-1183.84,24.29],[121.91,-1189.29,23.69],[108.04,-1194.74,23.1],
[94.15,-1200.12,22.52],[79.12,-1204.46,21.96]],
   [[-34.22,596.6,46.88],[-32.36,611.18,47.02],[-29.34,634.51,46.98]]]
}
function auSol(z,x,y,id){
 const sol=z.z?z.z(x,y):z.level(x,y)
 if(!tabliers[id]||!Number.isFinite(z.origin)||!z.origin||z.aerial&&!z.m.layers.relief)return sol
 let proche=16,h=sol
 for(const axe of tabliers[id])for(let i=1;i<axe.length;i++){
  const [a,b,H]=axe[i-1],[u,v,K]=axe[i],dx=u-a,dy=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
  const dist=Math.hypot(x-a-dx*t,y-b-dy*t)
  if(dist>=proche)continue
  proche=dist
  const profil=(H+t*(K-H)-z.origin+(id==='A'?.13:0))*(z.aerial?z.m.exaggeration:1)
  h=sol+Math.min(1,(16-dist)/11)*(profil-sol)
 }
 return h
}
const argent=0xbfc6bf,acier=0x46525b,bois=0x705543
const quai=0xd6c6a9
function faisceau(an){
 const lignes=[]
 for(const n of [1,2,3,4]){
  // La gare est déplacée au nord lors de l'aménagement du MIN.
  const x=343-10*n,y=-813-5.8*n
  const voie=[[532,-1123],[477,-1039],[440-6*n,-973-2*n],[x,y]]
  lignes.push({xy:an<1980?voie:[[925,-1729],[846-3*n,-1615],[774-5*n,-1520],[682-6*n,-1376]],k:'garage'})
 }
 return lignes
}
function voies(an,plane){
 const lignes=[]
 for(const {id,statut,points} of lignesTemps(an)){
  if(id==='std'||id==='lm'||statut==='déposée')continue
  if(statut==='désaffectée'&&id!=='seg'&&!(id==='corps'&&an===2000))continue
  let xy=points.map(plane)
  if(id==='gare'&&an>=1980)xy=xy.slice(0,3)
  const k=id==='A'?'chantier':statut==='désaffectée'?'abandon':id==='pruniers'||id==='noyant'?'metrique':'train'
  lignes.push({xy,k,id})
  if(id==='gare')lignes.push(...faisceau(an))
 }
 return lignes
}
function decouper({xy,k,id}){
 const travail=k==='chantier',segments=[]
 let debut=0
 for(let i=1;i<xy.length;i++){
  const [x,y]=xy[i-1],[u,v]=xy[i],l=Math.hypot(u-x,v-y)
  if(l<.05)continue
  const c=(u-x)/l,d=(v-y)/l
  // La traversée du Ralliement vers la rue de la Roë est à voie unique.
  const section=Y=>travail?Math.min(1,Math.max(0,(Y+152)/36,(-411-Y)/29)):0
  const entree=section(y),sortie=section(v)
  const voieUnique=entree===0&&sortie===0
  // Un même vecteur de coupe sur les deux côtés de chaque joint.
  // Les rails et la plateforme restent soudés jusque dans les courbes.
  const courant={x,y,u,v,c,d,l,debut,travail,voieUnique,entree,sortie,id,k,nx:-d,ny:c,ex:-d,ey:c}
  const avant=segments.at(-1)
  if(avant){
   const f=Math.max(.75,1+avant.c*c+avant.d*d)
   avant.ex=courant.nx=-(avant.d+d)/f
   avant.ey=courant.ny=(avant.c+c)/f
  }
  segments.push(courant)
  debut+=l
 }
 return segments
}
function construireSegment(z,e,gros){
 const {x,y,u,v,c,d,l,travail,voieUnique,k,debut}=e
 if(!visible(z,(x+u)/2,(y+v)/2,l/2+8))return
 const n=Math.ceil(l/6),ecart=k==='metrique'?.5:.7175
 // Éviter la disparition des rails obliques sous le pixel du survol.
 const rail=z.aerial?Math.min(.33,Math.max(.084,.68/z.m.s)):.084
 const support=travail?0xc1bba8:k==='abandon'?0x928368:0x9d9586
 const traverses=travail?0xa9a89a:bois
 for(let i=0;i<n;i++){
  const a=i*l/n,b=(i+1)*l/n
  if(!visible(z,x+c*a,y+d*a,12))continue
  const h=auSol(z,x+c*a,y+d*a,e.id),H=auSol(z,x+c*b,y+d*b,e.id)
  const pos=(t,r,dz)=>[x+c*t+(e.nx+(e.ex-e.nx)*t/l)*r,
   y+d*t+(e.ny+(e.ey-e.ny)*t/l)*r,h+(H-h)*(t-a)/(b-a)+dz]
  const bande=(r,w,dz,couleur)=>z.quad(pos(a,r-w,dz),pos(a,r+w,dz),pos(b,r+w,dz),pos(b,r-w,dz),couleur)
  const separ=t=>travail?-1.57*(e.entree+(e.sortie-e.entree)*t/l):0
  const base=travail?1.52:1.41
  z.quad(pos(a,2*separ(a)-base,.045),pos(a,base,.045),pos(b,base,.045),pos(b,2*separ(b)-base,.045),support)
  if(gros){
   const pas=travail?.82:.68
   for(let j=Math.ceil((a+debut)/pas);j*pas<b+debut;j++){
    const t=j*pas-debut
    z.quad(pos(t-.10,2*separ(t)-base+.15,.065),pos(t-.10,base-.15,.065),
     pos(t+.10,base-.15,.065),pos(t+.10,2*separ(t)-base+.15,.065),traverses)
   }
  }
  for(const r of [-ecart,ecart]){
   bande(r,rail,.085,k==='abandon'?bois:acier)
   if(gros)bande(r,.036,.10,k==='abandon'?0x8d6650:argent)
   if(travail&&!voieUnique){
    const A=r+2*separ(a),B=r+2*separ(b)
    z.quad(pos(a,A-rail,.085),pos(a,A+rail,.085),pos(b,B+rail,.085),pos(b,B-rail,.085),acier)
    if(gros)z.quad(pos(a,A-.036,.1),pos(a,A+.036,.1),pos(b,B+.036,.1),pos(b,B-.036,.1),argent)
   }
  }
  if(travail){
   // Barrières temporaires. Pas de voyageurs, de motrice commerciale ni de
   // nom de station B/C dans cet état antérieur à juin 2011.
   const pas=17
   for(let j=Math.ceil((a+debut)/pas);j*pas<b+debut;j++){
    const t=j*pas-debut,r=base+.18
    const [X,Y,Z]=pos(t,r,.04),angle=Math.atan2(d,c)
    z.box(X,Y,Z,1.65,.32,.28,quai,angle)
    z.box(X,Y,Z+.28,1.57,.18,.38,j%2?0xce5429:0xfff1de,angle)
   }
  }
 }
}
export function reseauxTemps(an,plane){
 const segments=voies(an,plane).flatMap(decouper)
 // Petites cellules de 64 m. Un test local par arbre, sans balayage du réseau.
 const index=new Map()
 for(const e of segments){
  const n=Math.ceil(e.l/50)
  for(let i=0;i<n;i++){
   const x=e.x+i*(e.u-e.x)/n,y=e.y+i*(e.v-e.y)/n
   const u=x+(e.u-e.x)/n,v=y+(e.v-e.y)/n
   for(let a=(Math.min(x,u)-6)>>6;a<=((Math.max(x,u)+6)>>6);a++)
    for(let b=(Math.min(y,v)-6)>>6;b<=((Math.max(y,v)+6)>>6);b++){
     const cle=a*65536+b
     if(!index.has(cle))index.set(cle,new Set())
     index.get(cle).add(e)
    }
  }
 }
 let chemins
 return {
  sansArbre(x,y){
   const cellule=index.get((x>>6)*65536+(y>>6))
   if(!cellule)return false
   for(const e of cellule){
    const dx=x-e.x,dy=y-e.y,t=Math.max(0,Math.min(e.l,dx*e.c+dy*e.d))
    if((dx-e.c*t)**2+(dy-e.d*t)**2<(e.travail?28:12))return true
   }
   return false
  },
  filtrer(F){
   if(an>=1965||!an)return
   if(an===1900&&F.water)F.water=F.water.map(pruniers1900)
   if(F.rail)F.rail=F.rail.filter(v=>!industriel(v))
   if(F.highways){
    const garde=r=>r.id!==49597796&&r.id!==747921010
    const {model,flat}=F.highways
    F.highways={...F.highways,model:model?.filter(garde),flat:flat?.filter(garde)}
   }
  },
  sol(c,s){
   if(!segments.length||s<.03)return
   if(!chemins){
    chemins=new Map()
    for(const {k,x,y,u,v} of segments){
     if(!chemins.has(k))chemins.set(k,new Path2D())
     const chemin=chemins.get(k)
     chemin.moveTo(x,y);chemin.lineTo(u,v)
    }
   }
   c.save()
   c.lineJoin=c.lineCap='round'
   for(const [k,p] of chemins){
    const chantier=k==='chantier',inactif=k==='abandon'
    if(k==='garage'&&s<.76)continue
    c.lineWidth=Math.max(1.65/s,chantier?4:2.5)
    c.strokeStyle=chantier?'#b46a32':inactif?'#927b61':'#504c50'
    c.stroke(p)
    c.setLineDash(chantier?[5,3]:[3,4])
    c.strokeStyle=chantier?'#fff1c5':inactif?'#c9b993':'#f0e9d8'
    c.lineWidth=Math.max(.82/s,chantier?2:1.28)
    c.stroke(p);c.setLineDash([])
   }
   c.restore()
  },
  construire(z){
   if(!segments.length||z.aerial&&z.m.s<.85)return
   const code=z.code,protege=z.protege
   try{
    z.code=0;z.protege=false
    const gros=!z.aerial||z.m.s>=3
    for(const e of segments)construireSegment(z,e,gros)
   }finally{z.code=code;z.protege=protege}
  }
 }
}
