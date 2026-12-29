// Réseau historique hors ligne. Les axes ferroviaires encore exploités restent
// ceux du moteur. Seules les portions disparues ont un second tracé en 3D.
import * as axes from './axes-temps.js'
import {garesTemps,installationsTemps} from './gares-temps.js'
export {garesTemps}

const dates=[1900,1925,1950,1965,1980,2000,2010]
const etats={V:'voyageurs',F:'fret',C:'chantier',D:'désaffectée',X:'déposée'}
const sncf='https://ressources.data.sncf.com/explore/dataset/lignes-par-statut/'
const musee='https://umap.openstreetmap.fr/fr/map/reseau-du-petit-anjou_479412'
const ponts='https://data.geopf.fr/telechargement/download/pva/1522-0391/IGNF_PVA_1-0__1926-06-23__C1522-0391_1926_NP2_P_0167.tif'
const archives='https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/'
const tram=archives+'pages-histoire-co-2019/l-autobus-succede-au-tramway/index.html'
const serge=archives+'1989-1995/saint-serge-et-son-quartier/index.html'
const ign='https://remonterletemps.ign.fr/'
const R=6378137*Math.cos(47.47*Math.PI/180),U=Math.PI/180,Y=Math.asinh(Math.tan(47.47*U))
const coord=([x,y])=>[x/R/U-.555,Math.atan(Math.sinh(Y-y/R))/U]
const serie=[
 ['std','Tours – Saint-Nazaire · Saint-Laud','VVVVVVV',[-133,626],sncf,'Axe SNCF 515 000, voies et quais anciens approximatifs.'],
 ['lm','Le Mans – Angers-Maître-École','VVVVVVV',[1887,240],sncf,'Axe SNCF 450 000, hors détail des aiguilles.'],
 ['seg','Montreuil-Belfroy – pont de Segré','VVFFFDD',[889,-2479],sncf,'SNCF 518 000. Fret repris en 1950 puis arrêté en 1995. Voie inactive en 2000 et 2010.'],
 ['ouest','Vers Segré · au-delà de Montreuil','VVFXXXX',[-8530,-9035],ign,'Corridor vers La Membrolle sur les cartes et clichés du milieu du XXᵉ siècle. Fret interrompu en 1951.'],
 ['ancienne','Courbe du pont de Segré vers Saint-Serge','VVFFXXX',[1065,-2092],ign,'Courbe ancienne avant la restructuration du marché de gros.'],
 ['gare','Faisceau de la gare Saint-Serge','VVFFFXX',[376,-867],serge,'Accès ancien et voies de débord schématisés. Après 1944 le bâtiment voyageurs disparaît.'],
 ['corps','Raccordement de Saint-Serge à la ligne du Mans','VVFFFDD',[1371,-2307],ign,'Accès fret après-guerre. Fin de desserte mal datée, fermeture administrative en 2008.'],
 ['raccord','Raccordement nord vers Écouflant','----FDD',[1492,-2430],sncf,'Nouvelle courbe restituée d’après les vues IGN de 1992 et les emprises ferroviaires.'],
 ['loudun','Maître-École – La Pyramide · vers Loudun','VVDXXXX',[3975,3516],sncf,'À Trélazé, couloir restitué sur les vues IGN de 1923 (1522-0411, 0087 et 0088, et 1522-0401, 0060). Entraxe interprété, état de 1900 extrapolé. Voie interrompue après la destruction du pont sur la Loire. Limite de dépose incertaine.'],
 ['fleche','Saint-Barthélemy – vers La Flèche','VVFXXXX',[4180,0],ign,'Axe approché jusqu’au secteur de Villevêque. Fret vers Durtal jusqu’en 1951.'],
 ['loire','Ligne de Loudun · traversée de la Loire','VVXXXXX',[3389,5730],ponts,'Le cliché IGN n° 167 de 1926 montre trois passages successifs. Le pont principal détruit en 1944 ne sera pas reconstruit.'],
 ['noyant','Petit Anjou · Angers – Trélazé – Corné','VVDXXXX',[6190,3735],musee,'Voie métrique ouverte en 1893. Trajet par Saint-Léonard et Malacquais vers Baugé et Noyant. Service interrompu en 1948.'],
 ['pruniers','Petit Anjou · Angers – Pruniers – La Roche','-VFXXXX',[-3100,2864],musee,'Ligne de 1909 franchissant la Maine par le pont de Pruniers. À La Roche, elle se sépare vers Candé et Beaupréau.'],
 ['cande','Petit Anjou · La Roche vers Candé','-VFXXXX',[-10350,405],musee,'Voyageurs en 1925. Le fret vers Bécon-les-Granits se poursuit après la fermeture commerciale de 1947, jusqu’en 1955.'],
 ['beaupreau','Petit Anjou · La Roche vers Beaupréau','-VXXXXX',[-10790,4177],musee,'Jonction avec le réseau du sud de la Loire ouverte en 1910. Le tracé se limite à la traversée de l’agglomération.'],
 ['A','Ligne A · Roseraie – Avrillé-Ardenne','------C',[258,-732],'https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/2008-2013/index.html','Essais à Avrillé le 7 mai 2010. Tracé inaugural via le Ralliement. Ouverture le 25 juin 2011.']
]
function precisionTram(an,id){
 if(an===1950)return 'Dernière desserte le 30 avril 1949. Tracé de 1900 affiché pour comparaison, sans circulation en 1950.'
 const base=an===1925?'Service de 1925 après la réorganisation de 1923.':'Itinéraire de la fin de 1900.'
 let note='Tracé et terminus reconstitués.'
 if(id==='I')note='Axe reconstitué de 3,23 km. La distance publiée de 4,2 km se rapporte à 1906.'
 if(an===1900&&id==='IV')note='Axe de 1,75 km. Les 2,1 km cités par les archives restent à expliquer.'
 if(an===1925&&id==='V')note='Axe de 4,99 km. Les archives citent 5,6 km. La position des deux octrois reste incertaine.'
 if(id==='T'||id==='É')note='Même point de retournement estimé en 1900 et en 1925. La position des aiguilles reste inconnue.'
 // Les prises de vue fixent un repère de voirie, sans suffire à
 // dater une extension ou à localiser les appareils de retournement.
 const repere={
  I:'Place Ney, IGN 1923, 1522-0401, vue 0004.',
  IV:'Place Lionnaise, IGN 1923, 1522-0401, vue 0026.',
  V:an===1925?'Routes de Nantes et de Paris, IGN 1923, 1522-0411, vue 0039 et 1522-0401, vue 0066.':'',
  T:'Trélazé, IGN 1923, 1522-0411, vue 0106.',
  É:'Érigné, IGN 1926, 1522-0391, vue 0048.'
 }[id]
 return base+' '+note+(repere?' Repère de voirie · '+repere:'')
}
const geometries=new Map()
export function lignesTemps(an,tramAncien=[]){
 const i=dates.indexOf(an)
 if(i<0)return []
 const lignes=[]
 for(const [id,nom,chrono,vue,source,precision] of serie){
  const statut=etats[chrono[i]]
  if(!statut)continue
  if(!geometries.has(id))geometries.set(id,axes[id].map(coord))
  // IGN 21/08/1923, mission 1522-0401, cliché 0021. On distingue
  // des files de rails devant le U. Une seule liaison est interprétée,
  // sans ajouter de desserte ni la prolonger après les destructions.
  const parvis=id==='pruniers'&&an===1925
  const min=id==='gare'&&an===1980
  lignes.push({an,id,nom,statut,type:id==='A'?'tram':'train',centre:coord(min?[774,-1520]:vue),
   source,precision,points:parvis?[coord(axes.noyant[0]),...geometries.get(id)]:
    min?geometries.get(id).slice(0,3):geometries.get(id)})
 }
 for(const v of tramAncien){
  if(v.fixe||an!==1900&&an!==1925&&!(an===1950&&v.id==='T'))continue
  lignes.push({an,id:v.id,nom:v.nom,type:'tram',statut:an<1950?'voyageurs':'désaffectée',
   centre:v.points[Math.floor(v.points.length/2)],points:v.points,source:an===1925?archives+'1996-2000/les-joies-du-tramway-de-genie-a-place-ney/index.html':tram,
   precision:precisionTram(an,v.id)})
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
// Le pont routier des Malembardières est antérieur à la halte de 2018.
// Le tablier mutualisé actuel englobe sa passerelle piétonne et ses accès.
// Rendre la chaussée seule avec ses propres rives, sans toucher à l'original.
const passerelle=new Set([669662012,755860614,1317689170,1317689173,747916624])
const acces2018=new Set([
 'w576388683','w576388685', // quais 2 et 1
 669662014,669662016,669662017,669662018,669662019,669662020,669662021,
 1317671819,1317671820,1317689171,1317689172,1317689174,
 913248203,913248204,913248212,913248218,916564233,1317622948,
 913248213,913248215,913248216,1317622949,
 539031286,576373699,576373700,669662011,913248201,913248202,
 8483474737,8483474742,8483474743,8483474740,13810733101
])
function accesTrelaze(F){
 if(F.road)F.road=F.road.filter(f=>{
  const {p,X:x,Y:y}=f
  if(p?.b&&p.k===0&&x>6400&&x<6430&&y>1888&&y<1921)return false
  if(p?.k>1||x<6410||x>6555)return true
  const d=y-1910-.394*(x-6420)
  return d< -19||d>52||y>1999
 })
 const s=F.street
 if(!s)return
 // Les cellules et les listes visibles peuvent être partagées entre deux
 // dates. Les quais de Trélazé sont indépendants du tablier routier.
 const garder=v=>!acces2018.has(v.id)&&!passerelle.has(v.id)
 const copie={...s}
 for(const cle of ['all','roads','paths','plazas','sidewalks','cross','signs']){
  const liste=s[cle]
  if(liste?.some(v=>!garder(v)))copie[cle]=liste.filter(garder)
 }
 F.street=copie
}
function ouvrages(liste,an){
 if(!liste)return liste
 const a=[]
 for(const r of liste){
  if(an<1965&&(r.id===49597796||r.id===747921010))continue
  if(an<2018&&passerelle.has(r.id))continue
  if(an<2018&&r.id===119775991&&r.shared)a.push({...r,shared:false,group:undefined})
  else a.push(r)
 }
 return a
}
const visible=(z,x,y,r)=>z.aerial?z.inView(x,y,r,8):z.close(x,y,z.R+r+8)
// Profils NGF échantillonnés dans ouvrages.bin. Le relief du lit de la Maine
// ne peut pas servir d'appui aux rails sur les tabliers. Raccord sur les rives.
// Les hauteurs des franchissements disparus sont des hypothèses en NGF.
const passages=[
 ['loudun',[[3906,4338,23.4],[3893,4408,23.4]],2],
 ['loudun',[[3547,5308,25],[3490,5394,25]],2],
 ['loire',[[3427,5570,25.8],[3351,5889,25.8]],7],
 ['loire',[[3324,6139,24.5],[3340,6249,24.5]],2]
]
const tabliers={
 loudun:[passages[0][1],passages[1][1],passages[2][1]],
 loire:[passages[2][1],passages[3][1]],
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
 // La voie « gare » porte déjà le tronc commun. On en détache les
 // garages successivement, en commençant par le plus éloigné. Les
 // tangentes sont parallèles à la voie à l’aiguille et au butoir.
 const min=an>=1980
 const [[x,y],[u,v]]=min?axes.gare:axes.gare.slice(3)
 const fin=axes.gare[min?2:6],longueur=Math.hypot(u-x,v-y)
 const c=(u-x)/longueur,d=(v-y)/longueur
 return [1,2,3,4].map(n=>{
  const depart=(5-n)*(min?26:20)
  const X=x+depart*c,Y=y+depart*d
  const ecart=n*(min?6:9.5),retrait=min?140:4
  const A=fin[0]-retrait*c-ecart*d,B=fin[1]-retrait*d+ecart*c
  const s=(A-X)*c+(B-Y)*d,r=(B-Y)*c-(A-X)*d
  const xy=Array.from({length:25},(_,i)=>{
   const t=i/24,h=r*t*t*(3-2*t)
   return [X+c*s*t-d*h,Y+d*s*t+c*h]
  })
  return {xy,k:'garage'}
 })
}
function voies(an,plane){
 const lignes=[]
 for(const {id,statut,points} of lignesTemps(an)){
  if(id==='std'||id==='lm'||statut==='déposée')continue
  if(statut==='désaffectée'&&id!=='seg'&&!(id==='corps'&&an===2000))continue
  const xy=points.map(plane)
  const k=id==='A'?'chantier':statut==='désaffectée'?'abandon':['pruniers','noyant','cande','beaupreau'].includes(id)?'metrique':'train'
  lignes.push({xy,k,id,parvis:an===1925&&(id==='pruniers'||id==='noyant')})
  if(id==='gare')lignes.push(...faisceau(an))
 }
 return lignes
}
function decouper({xy,k,id,parvis}){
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
  const courant={x,y,u,v,c,d,l,debut,parvis,travail,voieUnique,entree,sortie,id,k,nx:-d,ny:c,ex:-d,ey:c}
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
 // L’écartement nominal est mesuré entre les faces intérieures des
 // champignons. L’élargissement du pied au survol ne change pas l’axe.
 const n=Math.ceil(l/6),tete=.036,ecart=(k==='metrique'?.5:.7175)+tete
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
  // Petit Anjou devant Saint-Laud sur IGN 1923, vues 0021 et 0030.
  // La chaussée reste continue. Joint et gorges de rail sont interprétés.
  const X=x+c*(a+b)/2+131,Y=y+d*(a+b)/2-611
  const pave=e.parvis&&Math.abs(.98769*X-.15643*Y)<87&&Math.abs(.15643*X+.98769*Y+63)<15
  z.quad(pos(a,2*separ(a)-base,.045),pos(a,base,.045),pos(b,base,.045),pos(b,2*separ(b)-base,.045),pave?0xc6bba6:support)
  if(pave&&gros){
   bande(0,ecart-.105,.071,0xccc1aa)
   for(const r of [-1,1]){
    bande(.99*r,.415,.071,0xd3c7b1)
    bande((ecart-.066)*r,.030,.091,0x34383b)
   }
  }else if(gros){
   const pas=travail?.82:.68
   for(let j=Math.ceil((a+debut)/pas);j*pas<b+debut;j++){
    const t=j*pas-debut
    z.quad(pos(t-.10,2*separ(t)-base+.15,.065),pos(t-.10,base-.15,.065),
     pos(t+.10,base-.15,.065),pos(t+.10,2*separ(t)-base+.15,.065),traverses)
   }
  }
  for(const r of [-ecart,ecart]){
   bande(r,rail,.085,k==='abandon'?bois:acier)
   if(gros)bande(r,tete,.10,k==='abandon'?0x8d6650:argent)
   if(travail&&!voieUnique){
    const A=r+2*separ(a),B=r+2*separ(b)
    z.quad(pos(a,A-rail,.085),pos(a,A+rail,.085),pos(b,B+rail,.085),pos(b,B-rail,.085),acier)
    if(gros)z.quad(pos(a,A-tete,.1),pos(a,A+tete,.1),pos(b,B+tete,.1),pos(b,B-tete,.1),argent)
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
 const gares=installationsTemps(an,visible)
 // Petites cellules de 64 m. Un test local par arbre, sans balayage du réseau.
 const index=new Map()
 for(const e of segments){
  const n=Math.ceil(e.l/50),r=6
  for(let i=0;i<n;i++){
   const x=e.x+i*(e.u-e.x)/n,y=e.y+i*(e.v-e.y)/n
   const u=x+(e.u-e.x)/n,v=y+(e.v-e.y)/n
   for(let a=(Math.min(x,u)-r)>>6;a<=((Math.max(x,u)+r)>>6);a++)
    for(let b=(Math.min(y,v)-r)>>6;b<=((Math.max(y,v)+r)>>6);b++){
     const cle=a*65536+b
     if(!index.has(cle))index.set(cle,new Set())
     index.get(cle).add(e)
    }
  }
 }
 // Deux volumes génériques non datés recouvrent le tracé à Saint-Laud
 // et près de Villevêque. Masque par id stable, partagé avec l’inventaire.
 const remplace=f=>gares.remplace(f)||an>0&&(
  f.id===21321162&&an<1950||f.id===44598587&&an<=1950
 )
 function sansArbre(x,y){
  if(gares.clairiere(x,y))return true
  const cellule=index.get((x>>6)*65536+(y>>6))
  if(!cellule)return false
  for(const e of cellule){
   const dx=x-e.x,dy=y-e.y,t=Math.max(0,Math.min(e.l,dx*e.c+dy*e.d))
   if((dx-e.c*t)**2+(dy-e.d*t)**2<(e.travail?28:12))return true
  }
  return false
 }
 let chemins
 return {
  remplace,sansArbre,
  filtrer(F,bati=false){
   if(bati){if(F.bati)F.bati=F.bati.filter(f=>!remplace(f));return}
   // Les arbres isolés des tuiles MVT sont traités à part dans le
   // survol. Leurs positions doivent respecter la même emprise que le LiDAR.
   if(F.tree&&an)F.tree=F.tree.filter(f=>!sansArbre(f.X,f.Y))
   if(!an)return
   if(an===1900&&F.water)F.water=F.water.map(pruniers1900)
   if(an<1965&&F.rail)F.rail=F.rail.filter(v=>!industriel(v))
   if(an<2018)accesTrelaze(F)
   if(F.highways){
    const {model,flat}=F.highways
    F.highways={...F.highways,model:ouvrages(model,an),flat:ouvrages(flat,an)}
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
   gares.sol(c,s)
   c.restore()
  },
  construire(z){
   if(!segments.length||z.aerial&&z.m.s<.85)return
   const code=z.code,protege=z.protege
   try{
    z.code=0;z.protege=false
    const gros=!z.aerial||z.m.s>=3
    if(an===1900||an===1925)for(const pont of passages)construirePont(z,pont,gros)
    for(const e of segments)construireSegment(z,e,gros)
    gares.construire(z,gros)
   }finally{z.code=code;z.protege=protege}
  }
 }
}

// Tablier à poutres métalliques et piles de maçonnerie. Les appuis du
// bras principal sont visibles sur la prise IGN n° 167 de 1926.
function construirePont(z,[id,[[x,y],[u,v]],n],detail){
 const dx=u-x,dy=v-y,l=Math.hypot(dx,dy),c=dx/l,d=dy/l
 if(!visible(z,(x+u)/2,(y+v)/2,l/2+10))return
 const a=Math.atan2(d,c),h=auSol(z,x,y,id),H=auSol(z,u,v,id)
 const pt=(t,r,b)=>[x+c*t-d*r,y+d*t+c*r,h+(H-h)*t/l+b]
 const bloc=(t,r,b,L,D,Z,k)=>z.box(...pt(t,r,b),L,D,Z,k,a)
 for(let i=0;i<=n;i++){
  const t=i*l/n
  if(!visible(z,x+c*t,y+d*t,14))continue
  const cul=i===0||i===n
  bloc(t,0,-18,cul?4.7:2.2,cul?6.6:5.7,16.9,0xa69579)
  bloc(t,0,-1.62,cul?5:2.6,cul?6.86:5.96,.57,0xe2d6be)
  if(!cul)for(const s of [-1,1]){
   z.bar(pt(t,2.8*s,-17),pt(t,2.8*s,-1.58),1.07,0xb7a586,8,.95)
   z.bar(pt(t,2.8*s,-1.62),pt(t,2.8*s,-1.05),1.26,0xd7c9ae,8)
  }
 }
 const pas=l/n
 for(let i=0;i<n;i++){
  const t=pas*i
  if(!visible(z,x+c*(t+pas/2),y+d*(t+pas/2),pas/2+8))continue
  bloc(t+pas/2,0,-1.08,pas+.025,4.35,1.08,0x615e56)
  for(const s of [-1,1]){
   const r=2.06*s
   bloc(t+pas/2,r,-1.28,pas,.28,1.49,acier)
   bloc(t+pas/2,r,1.56,pas,.24,.18,0x354550)
   const m=detail?Math.ceil(pas/3.6):Math.ceil(pas/6)
   for(let j=0;j<m;j++){
    const l=t+j*pas/m,b=l+pas/m
    z.bar(pt(l,r,.1),pt(b,r,1.63),.115,acier,4)
    z.bar(pt(l,r,1.63),pt(b,r,.1),.115,acier,4)
    bloc(l,r,-1.21,.17,.35,2.87,acier)
   }
  }
 }
}
