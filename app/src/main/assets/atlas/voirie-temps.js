// Périodes du réseau angevin. Chaque appel ne modifie que la collecte de
// l'image courante. Les tracés, profils, fiches et tuiles en cache restent
// réutilisables immédiatement de l'autre côté du comparateur.
import {axeRecouvert,voieRecouverte,vaucanson} from './disparus-voirie.js'
import {preparerOuvrages} from './raccords-ouvrages.js'
import {changements,carrefours} from './routes-temps.js'

const annees=[1900,1950,1965,1980,2000,2010]
const noms=new Map([
 ['Boulevard Bessonneau',[1918,'Boulevard de la Mairie']],
 ['Boulevard Résistance et Déportation',[1980,'Boulevard de la Mairie']],
 ['Avenue Maurice Tardat',[1956,'Rue de Létanduère']],
 ['Boulevard du Maréchal Foch',[1929,'Boulevard de Saumur']],
 ['Boulevard de la Résistance et de la Déportation',[1980,'Boulevard de la Mairie']],
 ['Boulevard Georges Clemenceau',[1945,'Boulevard de Laval']],
 ['Quai René Bazin',[1954,'Quai National']],
 ['Boulevard du Général de Gaulle',[1970,'Boulevard du Château']],
 ['Boulevard Gaston Dumesnil',[1918,'Boulevard de Nantes']],
 ['Place du Docteur Bichon',[1918,'Place Lionnaise']],
 ['Avenue Pasteur',[1923,'Rue de Paris']],
 ['Rue des Ponts-de-Cé',[1913,'Route des Ponts-de-Cé']],
 ['Pont de Verdun',[1916,'Pont du Centre']]
])
export function ancienNom(nom,an,x,y){
 if(an<1947&&/^(Avenue|Av[.]) du Général Patton$/.test(nom)&&x<0)return 'Route de Nantes'
 if(an<1950&&/Droits de l.Homme/.test(nom)&&x>0&&x<2000&&y<0)return ''
 // Le dictionnaire des rues distingue les dates de l'événement et de la
 // dénomination. Restreindre les homonymes au centre angevin.
 if(nom&&x> -800&&x<2200&&y> -1700&&y<1500){
  const voie=nom.replace(/[-’]/g,' ').replace(/ +/g,' ')
  if(an<1975&&/^Av(?:enue|[.])? du 8 Mai 1945$/i.test(voie))return 'Rue du Quinconce'
  if(an<1967&&/^Av(?:enue|[.])? du 11 Novembre 1918$/i.test(voie))return an<1907?'Rue des Minimes':'Rue Louis-Gain'
  if(an<1907&&/^Rue Louis Gain$/i.test(voie))return 'Rue des Minimes'
  if(an<1945&&/^(Boulevard|Bd) (du Maréchal )?Joffre$/i.test(voie))return 'Boulevard du Palais'
  if(an<1948&&/^Place (du )?Général Leclerc$/i.test(voie))return 'Place du Champ-de-Mars'
  if(an<1982&&/^Place Pierre Mendès France$/i.test(voie))return 'Place du Pélican'
  if(an<1945&&/^Rue Franklin Roosevelt$/i.test(voie))return 'Rue Nationale'
  if(an<1967&&/^(Boulevard|Bd) Saint Michel$/i.test(voie))return 'Rue du Faubourg-Saint-Michel'
  if(an<1917&&/^Rue de Belgique$/i.test(voie))return 'Rue Prée-d’Allemagne'
  if(an<1945&&/^Place Louis Imbach$/i.test(voie))return 'Place des Halles'
  if(an<1953&&/^Rue Roger Groizeleau$/i.test(voie))return 'Rue du Bocage'
  if(an<1907&&/^Rue (Waldeck Rousseau|Jules Guitton|Émile Bordier)$/i.test(voie))return ''
  if(an<1947&&/^Rue Marie Placé$/i.test(voie))return ''
  if(an<1962&&/^Square Alexis Carrel$/i.test(voie))return ''
  if(an<1984&&/^Rue Léon Jouhaux$/i.test(voie))return ''
  if(an<1994&&/^Rue Jean Marie Raimbault$/i.test(voie))return ''
  if(an<1995&&/^Rue Marcel Guénault$/i.test(voie))return ''
  if(an<2016&&/^Esplanade Henri Dutilleux$/i.test(voie))return ''
 }
 // Conserver les principaux axes comme repères, sans imprimer sur
 // les scènes anciennes certains odonymes manifestement postérieurs.
 if(an<1950&&/François Mauriac|Jean Moulin|Charles de Gaulle|Jean Monnet|Jean Vilar|Robert Schuman|Simone Veil|Nelson Mandela|René Gasnier|Martin Luther King|Pierre Mendès|Albert Camus|Winston Churchill|François Mitterrand|Salvador Allende|Youri Gagarine|Jean XXIII|J-F Kennedy|John (F[.]? )?Kennedy/i.test(nom||''))return ''
 // Les références explicites à une date future ne portent pas encore ce nom.
 const date=nom&&/\b(?:18|19|20)\d{2}\b/.exec(nom)
 if(date&&+date[0]>an)return ''
 if(an<=2000&&/Adrienne Bolland|Maurice Mailfert|Élise Deroche|Elise Deroche/.test(nom||'')&&y< -2100&&x< -650&&x> -3000)return ''
 const v=noms.get(nom)
 if(!v||an>=v[0]||Math.abs(x)>2200||Math.abs(y)>3030)return nom
 // Ne pas renommer les autres ponts de Verdun, ni le boulevard à Avrillé.
 return v[1]
}
const dedans=(x,y,l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b
let matrice,matrice25
// Les numéros 1 à 6 des indices photographiques conservent leur sens.
// Le millésime intercalaire dispose de sa propre matrice d'occupation.
function urbanisation(an){
 if(an===1925){
  if(!matrice25){
   matrice25=urbanisation().slice()
   for(const i of secteurs25)matrice25[i]=1
  }
  return matrice25
 }
 if(matrice)return matrice
 const [,,w,h]=grille,octets=atob(series),m=new Uint8Array(w*h)
 let offset=0
 for(let i=0;i<octets.length;i++){
  const a=octets.charCodeAt(i),fin=offset+1+(a>>3)
  m.fill(a&7,offset,fin);offset=fin
 }
 if(offset!==m.length)throw Error('Grille de voirie incomplète')
 return matrice=m
}
function indice(m,x,y){
 const [x0,y0,w,h,pas]=grille
 const i=Math.floor(x/pas)-x0,j=Math.floor(y/pas)-y0
 if(i<0||j<0||i>=w||j>=h)return 0
 return m[j*w+i]
}
// Aucune datation des chaussées n'est déduite d'un champ de nom de rue.
// Les mailles indiquent les quartiers occupés, en complément des dates
// d'ouverture ci-dessous. Un chemin isolé ne doit pas disparaître par
// simple absence de données sur le bâti.
function recent(m,ep,x,y){
 const i=indice(m,x,y)
 if(i&&i<=ep)return false
 let apres=i?2:0
 for(const [a,b] of voisins){
  const v=indice(m,x+a,y+b)
  if(v&&v<=ep)return false
  if(v)apres++
 }
 return apres>=2
}
const voisins=[[-90,0],[90,0],[0,-90],[0,90]]
const basse=(x,y)=>dedans(x,y,-815,-197,-525,15)
const haute=(x,y)=>dedans(x,y,-34,-949,118,-838)
const bord=(x,y)=>dedans(x,y,-1680,-2210,780,650)
const viaduc=(x,y)=>dedans(x,y,230,-2880,848,-2434)
// Ces bornes de quartier sont seulement des indices. Les voies de
// substitution anciennes (Létanduère, route de Paris…) gardent leur axe.
const quartiers=new Map([
 ['Boulevard Robert d’Arbrissel',1970],["Boulevard Robert d'Arbrissel",1970],
 ['Boulevard Albert Blanchoin',1973],['Boulevard Pablo Picasso',1983],
 ['Boulevard Jacqueline Auriol',2009],['Boulevard Elisabeth Boselli',2009],
 ['Boulevard Lucie et Raymond Aubrac',2011],['Boulevard Jean Jeanneteau',2011],
 ['Avenue Winston Churchill',1971],['Boulevard Copernic',1973],
 ['Boulevard Pierre de Coubertin',1967],['Boulevard Jacques Millot',1963],
 ['Boulevard de Monplaisir',1964],['Boulevard Henri Dunant',1964],
 ['Boulevard Gaston Ramon',1966],['Boulevard Victor Beaussier',1956],
 ['Boulevard de la Romanerie',1978],['Avenue Montaigne',1977]
])
// Échangeur de la D 775 et détour du chemin de desserte à l'est.
const detour775=(x,y)=>dedans(x,y,-4930,-2840,-4905,-2810)||dedans(x,y,-5010,-2840,-4980,-2810)
const echangeur775=(x,y)=>dedans(x,y,-5210,-3300,-4970,-2290)
// Ancienne déviation de Mûrs-Érigné, avant son prolongement vers Cholet.
const rnMurs=(x,y)=>dedans(x,y,1550,7070,3550,8440)
function ouverture(k,name,ref,x,y,kind,link){
 if(name==='Boulevard du Bon Pasteur'&&x<0&&x> -4600)return 1941
 if(name==='Avenue des Droits de l’Homme'||name==="Avenue des Droits de l'Homme")return 1950
 if(name&&quartiers.has(name)&&dedans(x,y,-4100,-3600,4760,3860))return quartiers.get(name)
 // La catégorie du tablier peut différer de celle de ses voies.
 if(name==='Pont Confluences')return 2010
 if(name==='Pont des Arts et Métiers')return 2019
 if(name==='Pont de Pruniers')return 1908
 if(name==='Pont Jean Moulin'||name==='Boulevard Jean Moulin'&&dedans(x,y,-2300,-3200,1350,-1750))return 1989
 if(name==='Viaduc de la Maine')return 2008
 if(name==='Pont de l’Atlantique'||name==="Pont de l'Atlantique")return 1973
 if(name==='Boulevard Foulques Nerra'||name==='Avenue Yolande d’Aragon')return 1993
 if(name==='Boulevard Charles Barangé')return 1973
 if(name==='Avenue du Lac de Maine'||name==='Échangeur de Belle-Beille')return 1973
 if(name==='Boulevard de la Chanterie'&&x>3600)return 1980
 if(name==="Boulevard d'Estienne d'Orves")return 1971
 if(name==='Avenue de Lattre de Tassigny'&&dedans(x,y,830,880,1760,2860))return 1956
 // A11, A85 et A87. Les anciennes départementales des Ponts-de-Cé ne
 // disparaissent pas au profit du doublement plus tardif de l'A87.
 if(k===8||ref==='A 11'||ref==='A 85'||ref==='A 87'){
  if((k===8||ref==='A 87')&&rnMurs(x,y)){
   // Les bretelles du Grand Pressoir sont postérieures à la rocade.
   // Les tuiles du plan n'ont ni référence ni attribut de bretelle.
   const sortie=!ref&&(y<8246||y>8301&&x>1940||dedans(x,y,2155,8254,2163,8257))
   if(dedans(x,y,1680,8150,2290,8380)&&(link||sortie))return 1992
   return 1979
  }
  if(ref==='A 87')return y>7080?2002:1971
  if(ref==='A 85'||x>15800)return 1997
  if(y<-1600&&x>3450)return 1987
  // Troussebouc en 2002. La courbe vers Angers est antérieure au
  // contournement. Sa diagonale et les boucles d'accès sont postérieures.
  if(x<-7750&&y>-480){
   if(x< -10455)return 1981
   if(x< -9950)return y>=-.58*x-5303?1981:2008
   if(x< -9440)return y>=445-.37*(x+9900)?1981:2008
   return y>=145?1981:2008
  }
  if((y<-1420&&x> -7900&&x<3450)||name==='L’Océane'||ref==='A 11')return 2008
  if(x>=2350&&x<5500&&y<7080)return 1971
  return 2002
 }
 if(kind==='bank'||ref==='D 323'&&bord(x,y)||k===7&&bord(x,y))return 1978
 if(k===7||link&&k>=6)return 1971
 return 0
}
// Tuiles vectorielles sans identifiant OSM. Les comparer par classe et
// centre d'emprise sans matérialiser tous les sommets de chaque Trace.
// Les listes de points sont en mètres dans le repère local de l'atlas.
const parAxe=new Map(),parZone=new Map(),secteurs=new Map()
const cellule=(x,y)=>Math.floor(x/128)*1024+Math.floor(y/128)
function indexer(table,x,y,rayon,v){
 for(let a=Math.floor((x-rayon)/128);a<=Math.floor((x+rayon)/128);a++){
  for(let b=Math.floor((y-rayon)/128);b<=Math.floor((y+rayon)/128);b++){
   const h=a*1024+b
   if(!table.has(h))table.set(h,[])
   table.get(h).push(v)
  }
 }
}
for(const v of changements){
 const [id,,x,y,code]=v
 parAxe.set(id,code)
 indexer(parZone,x,y,4,v)
}
for(const [i,[,[x,y],r]] of carrefours.entries())indexer(secteurs,x,y,r+26,i)
function jonction(ep,x,y,marge){
 const proches=secteurs.get(cellule(x,y))
 if(proches)for(const i of proches){
  const [,[a,b],rayon,fin]=carrefours[i]
  if(ep<=fin&&(a-x)**2+(b-y)**2<=(rayon+marge)**2)return i
 }
 return -1
}
function indicePlan(x,y,k){
 const proches=parZone.get(cellule(x,y))
 if(!proches)return 0
 let d=10,code=0
 for(const [,classe,a,b,c]of proches){
  if(classe!==k)continue
  const dl=(x-a)**2+(y-b)**2
  if(dl<d){code=c;d=dl}
 }
 return code
}
function filtrer(an,m,ep,x,y,k,nom,ref,kind,link,rail,round,ouvrage,code=0){
 if(rail==='tram')return false
 if(rail==='rail')return true
 if(code>=ep&&!ouvrage&&!rail)return false
 // Rétablir la traversée de Cholet avant l'échangeur et le nouveau pont.
 if(an<2002&&dedans(x,y,871,8420,1290,8900)&&
    (round||!nom&&(k===5||k===6||ouvrage&&k===0)))return false
 // Traversée nord-sud de la D 775 avant l'A11. Les deux chaussées
 // passent sous le futur giratoire, sans ses bretelles ni ses tabliers.
 if(an<2008&&(k===7&&(round||link)&&echangeur775(x,y)||k===3&&!nom&&detour775(x,y)))return false
 if(ouverture(k,nom,ref,x,y,kind,link)>an)return false
 if(an<1961&&basse(x,y)&&(ouvrage||!nom||nom==='Boulevard du Bon Pasteur'))return false
 if(an<1951&&haute(x,y)&&ouvrage)return false
 if(an<2008&&viaduc(x,y)&&ouvrage&&k>=7)return false
 if(an<1973&&dedans(x,y,-1675,344,-1090,930)&&ouvrage&&k>=6)return false
 if(an<2019&&dedans(x,y,-265,-510,-110,-411)&&ouvrage&&k<=1)return false
 if(an<2010&&dedans(x,y,42,-1240,389,-1040)&&ouvrage&&k<=1)return false
 if(an<1989&&dedans(x,y,476,-2325,775,-2020)&&ouvrage&&k>=4)return false
 if(an<1908&&dedans(x,y,-3240,2790,-3011,2930)&&ouvrage)return false
 if(an<1971&&(link||kind==='cut'||kind==='covered'||kind==='tunnel'&&k>=5))return false
 // Les anciens faubourgs et routes intercommunales traversent souvent
 // des quartiers récents. On réserve ce second filtre aux voies locales.
 if(k<=3&&!ouvrage){
  // Un alignement clair reconnu sur deux séries de photographies prime
  // sur la seule datation des maisons voisines pour les voies locales.
  if(code<0&&ep>=-code&&!round&&!rail)return true
  if((round||k===1&&!nom)&&an<1965)return false
  if(recent(m,ep,x,y))return false
 }
 return true
}
function centre(v){
 if(v.bounds){const [l,t,r,b]=v.bounds;return [(l+r)*.5,(t+b)*.5]}
 if(v.xy?.length){
  const a=v.xy[0],b=v.xy[v.xy.length-1]
  return [(a[0]+b[0])*.5,(a[1]+b[1])*.5]
 }
 return [v.X,v.Y]
}

// Calage sur l'axe du passage observé sur le cliché IGN de 1949. Les
// altitudes et les largeurs sont des valeurs de restitution, en mètres.
function creerPont(id,name,xy,w,z,structure,piers,k=4){
 const r={id,name,xy,w,z,structure,piers,k,kind:'bridge',n:1,d:1,one:false,
  start:true,end:true,edgeL:true,edgeR:true,marking:false,piersSource:'estimate'}
 preparerOuvrages([r])
 return r
}
function voie(id,name,xy,w,k=4){
 return {id,name,xy,w,k,kind:'road',d:0,n:1,marking:false,one:false}
}
let passages
function ancienReseau(){
 if(passages)return passages
 return passages={
  // Le tracé de la route de Cholet reste lisible sur les missions IGN
  // avant et après la construction de la RN 260. Vers le sud, raccorder
  // les deux bords du franchissement qui subsiste sur l'Aubance.
  cholet:[
   voie(-19020,'Route de Cholet',[[1281.8,8421.63],[1208,8507],[1112,8612],[1027,8705],[951,8807],[923,8848],[918,8856],[899,8883],[887.74,8912.87]],7.8,5),
   voie(-19021,'Chemin du Coteau Trioche',[[895.64,8855.84],[918,8856]],4.8),
   voie(-19022,'Route de Cholet',[[899,8883],[882.28,8909.68]],4.2,5),
   voie(-19023,'Chemin du Coteau Trioche',[[898.07,8838.5],[923,8848]],4.8)
  ],
  deviation:[
   {...voie(-19801,'RN 260',[[1722.62,8292.65],[1684.83,8300.18],[1645.93,8309],[1596,8321],[1541.5,8338.4],[1484.8,8358.4],[1429,8380],[1373.9,8405],[1319.9,8431],[1266,8463],[1208,8507]],8,6),one:true,n:2},
   {...voie(-19802,'RN 260',[[1208,8507],[1269,8474],[1324,8444],[1379,8418],[1432,8392],[1475.26,8373.24]],8,6),one:true,n:2}
  ],
  basse:[
   voie(-19001,'Boulevard de Nantes',[[-854,-338],[-782.9,-272.7],[-733.2,-224.8],[-706.2,-189.1],[-687.9,-162.5]],8),
   creerPont(-19002,'Pont de la Basse-Chaîne',[[-687.9,-162.5],[-656.3,-122.4],[-615.5,-81.4],[-577.9,-43.4],[-562.9,-27.2]],10,[23.6,23.9,24.1,24.1,24],'masonry',[32,66,100,134]),
   voie(-19003,'Boulevard du Château',[[-562.9,-27.2],[-535,3.3],[-506,18.4],[-457,42]],8.1)
  ],
  haute:creerPont(-19004,'Pont de la Haute-Chaîne',[[-15,-906],[11,-889],[48,-865],[81,-844]],7.4,[22.8,23,23,22.8],'beam',[38,76]),
  // Le cliché de 1949 montre un passage étroit près du pont détruit.
  provisoire:creerPont(-19501,'Passerelle provisoire',[[-31.7,-924.1],[-3.8,-914.5],[39.5,-891.1],[85.8,-868],[92.6,-857.1]],2.6,[22,22.2,22.3,22.2,22],'beam',[34,67,100],0),
  // L'ancien rivage ne coïncide plus avec le polygone MVT de la Maine.
  // Axes déportés côté terre, calés sur les culées de chaque chaîne.
  quais:[
   voie(-19005,'Quai de Ligny',[[-562.9,-27.2],[-530,-35],[-510,-48],[-500.8,-49.8],[-465.7,-81.1],[-410.1,-129.9],[-351.9,-181.9],[-288.3,-238.2],[-230.3,-287.3],[-203,-313]],6.1),
   voie(-19006,'Quai National',[[-203,-313],[-184,-333],[-136,-380],[-112,-420],[-94,-451]],6.2),
   voie(-19007,'Quai Gambetta',[[-94,-451],[-75,-490],[-47,-547],[-26,-590],[-2,-638],[52,-760],[80,-824],[81,-844]],6.2)
  ]
 }
}
function plan(v){
 const lines=[v.xy.map(([x,y])=>({x,y}))],xs=v.xy.map(p=>p[0]),ys=v.xy.map(p=>p[1])
 const b=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 return {id:v.id,p:{c:'road',name:v.name,k:v.k,b:v.kind==='bridge'},type:2,lines,b,
  X:(b[0]+b[2])/2,Y:(b[1]+b[3])/2,
  get path(){
   const p=new Path2D()
   for(const [i,[x,y]] of v.xy.entries())if(i)p.lineTo(x,y);else p.moveTo(x,y)
   return p
  }}
}
function historique(F,an,vuBasse,vuHaute,vuQuais,vuMurs,vuNantes,vu775,anciens){
 if(!vuBasse&&!vuHaute&&!vuQuais&&!vuMurs&&!vuNantes&&!vu775&&!anciens.size)return
 const g=ancienReseau()
 function ajouter(r){
  const pont=r.kind==='bridge'
  ;(F.road??=[]).push(plan(r))
  if(F.highways){
   F.highways.flat.push(r)
   if(pont)F.highways.model.push(r)
  }
  if(F.street&&!pont){F.street.roads.push(r);F.street.all.push(r)}
 }
 // Chemin rural coudé visible en 1949 et encore en 2002. La voie
 // rapide impose ensuite un passage inférieur visible dès 1992.
 if(vu775){
  const chemin=[[-4877.92,-3248.74],[-4901,-3190],[-4978,-3032],[-5091,-2748],
   [-5091,-2735],[-5078,-2722],[-5011,-2680],[-5001,-2667],[-5011,-2641]]
  // Le tracé de 1900, extrapolé à partir de la mosaïque ancienne, est estimé.
  if(an<1980)chemin.push([-5075,-2531],[-5111,-2460],[-5117,-2418],[-5069,-2308],[-5065,-2279],[-5104,-2195])
  else chemin.push([-5056,-2550],[-5054,-2542],[-5025,-2526],[-5011,-2513],
   [-5007,-2492],[-5013.28,-2445.19],[-5022,-2442],[-5082,-2430],
   [-5096,-2428],[-5104,-2425],[-5111,-2419],[-5115.47,-2404.78])
  ajouter(voie(-19491,'',chemin,4.5,3))
 }
 // La couche MVT ne distingue pas les bretelles. Redessiner seulement
 // les deux axes mesurés dans ouvrages.bin. Les profils 3D sont conservés.
 if(vu775&&an>=1980&&F.road){
  F.road.push(plan(voie(-19811,'',[
   [-5025.27,-3320.46],[-5061.98,-3210.13],[-5082.19,-3137.64],[-5114.23,-3007.62],
   [-5128.77,-2919.12],[-5132.9,-2853.07],[-5132.12,-2790.96],[-5123.16,-2707.17],
   [-5107.9,-2630.59],[-5063.29,-2440.49],[-5055.05,-2392.97],[-5043.83,-2299.09]
  ],8,7)),plan(voie(-19812,'',[
   [-5031.15,-2302.53],[-5039.88,-2378.35],[-5050.67,-2442.94],[-5095.54,-2632.62],
   [-5110.95,-2706.95],[-5119.15,-2791.33],[-5119.93,-2853.05],[-5115.85,-2918.07],
   [-5101.92,-3005.07],[-5056,-3185.14],[-5013.65,-3315.56]
  ],8,7)))
 }
 // La chaussée de retour vers Nantes a disparu lors de la construction
 // de la boucle de Troussebouc. Raccord estimé sur la mosaïque IGN de 2002.
 if(vuNantes)ajouter({...voie(-20001,'A 11',[
  [-9969.44,509.63],[-10022,535],[-10082,564],[-10180,611],[-10253,646],
  [-10333,685],[-10374,706],[-10405,721],[-10432,732],[-10452.35,738.83]
 ],8,8),ref:'A 11',one:true,n:2})
 // Une seule restitution par carrefour, même s'il est coupé en tuiles.
 for(const i of anciens){
  const [,pivot,,,branches]=carrefours[i]
  for(const [j,[k,p,debut]]of branches.entries()){
   if(an<annees[debut-1])continue
   const w=k<=1?3.5:k===3?4.6:k===4?5.5:k===5?6.4:7.3
   ajouter(voie(-30000-i*16-j,'',[p,pivot],w,k))
  }
 }
 if(vuMurs){
  for(const r of g.cholet)ajouter(r)
  if(an>=1980)for(const r of g.deviation)ajouter(r)
 }
 if(vuBasse&&an<1961)for(const r of g.basse)ajouter(r)
 if(vuHaute&&an<1951)ajouter(an===1950?g.provisoire:g.haute)
 if(vuQuais&&an<1978)for(const r of g.quais)ajouter(an>=1954&&r.id===-19006?{...r,name:'Quai René Bazin'}:r)
}
// Les surfaces d'enrobé et images sont des masques fusionnés de la voirie
// actuelle. Réutiliser leurs rubans vectoriels et les bordures indépendantes
// évite de réimprimer une bretelle supprimée sur l'ancien sol.
function rues(f,admis,transposer,an,m,ep){
 const ancien=an<1965,avantAuto=an<1980
 const g={...f,all:f.all.filter(admis).map(transposer),roads:f.roads.filter(admis).map(transposer)}
 const proche=v=>{
  if(axeRecouvert(v,an))return false
  const [x,y]=centre(v)
  return !(jonction(ep,x,y,6)>=0||an<2008&&echangeur775(x,y)||an<1961&&basse(x,y)||an<1951&&haute(x,y)
   ||an<1978&&bord(x,y)&&Math.abs(x+.63*y+510)<55
   ||an<2019&&dedans(x,y,-265,-510,-110,-411)
   ||an<2010&&dedans(x,y,42,-1240,389,-1040)
   ||recent(m,ep,x,y))
 }
 // Les polygones de trottoir sont indépendants du masque de chaussée.
 // À la différence des cycles modernes, les chemins ruraux sont conservés.
 for(const k of ['sidewalks','plazas','paths'])g[k]=(f[k]||[]).filter(proche)
 for(const k of ['surfaces','photos','images','paints','cycles','stripes'])g[k]=[]
 for(const k of ['medians','refuges','signs','cross','parking','paved']){
  g[k]=avantAuto?[]:(f[k]||[]).filter(v=>v.kind!=='cycleArea'&&proche(v))
 }
 g.extra=(f.extra||[]).filter(r=>['tree','tree_row','hedge','wall','gate'].includes(r.type)&&proche(r))
 g.equipment=(f.equipment||[]).filter(r=>!ancien&&['bench','lamp','hydrant'].includes(r.kind)&&proche(r))
 return g
}

export function voirieTemps(F,an){
 const ep=an===1925?1:annees.indexOf(an)+1
 if(!ep||!F)return F
 const m=urbanisation(an),ancien=an<1965
 if(F.landmark)F.landmark=F.landmark.flatMap(f=>{
  const name=ancienNom(f.p.name,an,f.X,f.Y)
  if(!name)return []
  if(name===f.p.name)return [f]
  const copie=Object.create(f)
  copie.p={...f.p,name}
  return [copie]
 })
 let vuBasse=false,vuHaute=false,vuQuais=false,vuMurs=false,vuNantes=false,vu775=false
 const anciens=new Set()
 function secteur(x,y){
  const lieu=jonction(ep,x,y,26)
  if(lieu>=0)anciens.add(lieu)
  if(an<2008&&(echangeur775(x,y)||detour775(x,y)))vu775=true
  if(an===2000&&dedans(x,y,-10700,250,-9620,1020))vuNantes=true
  if(an<2002&&dedans(x,y,805,8240,1590,8925))vuMurs=true
  if(an<1961&&basse(x,y))vuBasse=true
  if(an<1951&&haute(x,y))vuHaute=true
  if(an<1978&&dedans(x,y,-621,-920,120,0))vuQuais=true
 }
 if(F.road){
  const traces=[]
  for(const original of F.road){
   if(voieRecouverte(original,an))continue
   const f=vaucanson(original,an)
   const {p,X:x,Y:y}=f
   secteur(x,y)
   if(an<2008&&p.k===7&&echangeur775(x,y))continue
   // Dans le plan, tous les arcs d’un anneau sont souvent fusionnés.
   const i=jonction(ep,x,y,0)
   if(i>=0&&p.k>=3&&!p.b){
    const [,,r,,,[a,b]]=carrefours[i]
    if((a-x)**2+(b-y)**2<16)continue
    // Un dernier arc peut rester isolé à la jointure de deux tuiles.
    if(f.b&&f.b[0]>=a-r&&f.b[2]<=a+r&&f.b[1]>=b-r&&f.b[3]<=b+r)continue
   }
   if(!filtrer(an,m,ep,x,y,p.k,p.name,'',p.t?'tunnel':'road',false,null,false,!!p.b,indicePlan(x,y,p.k)))continue
   const name=ancienNom(p.name,an,x,y)
   const nationale=an<2002&&p.k===8&&rnMurs(x,y)
   if(name===p.name&&!nationale)traces.push(f)
   else{
    // Conserver les accesseurs paresseux de Trace sans modifier ses tags.
    const copie=Object.create(f)
    copie.p=nationale?{...p,name,k:6}:{...p,name}
    traces.push(copie)
   }
  }
  F.road=traces
 }
 const rete=new Map(),copie=new Map()
 function admis(r){
  if(rete.has(r))return rete.get(r)
  if(axeRecouvert(r,an))return false
  const [x,y]=centre(r)
  secteur(x,y)
  const garde=filtrer(an,m,ep,x,y,r.k||0,r.name,r.ref,r.kind,r.link,r.rail,r.round,
   r.kind==='bridge'||r.kind==='deck'||r.kind==='apron',r.kind==='road'?parAxe.get(r.id):0)
  rete.set(r,garde)
  return garde
 }
 function transposer(v){
  if(an<2002&&(v.ref==='A 87'||v.k===8&&rnMurs(...centre(v)))){
   if(!copie.has(v))copie.set(v,{...v,ref:'',k:6})
   return copie.get(v)
  }
  if(v.kind!=='road'||v.rail)return v
  if(!ancien){
   const nom=ancienNom(v.name,an,...centre(v))
   return nom===v.name?v:{...v,name:nom}
  }
  if(copie.has(v))return copie.get(v)
  const [x,y]=centre(v)
  const r={...v,name:ancienNom(v.name,an,x,y),marking:false,n:1,nKnown:false,
   w:Math.min(v.w||5,v.k>=4?8:v.k>=2?6:3.7),one:false,turn:null,turnF:null,turnB:null,
   lane:null,cycle:null,bus:null,arrows:null}
  copie.set(v,r)
  return r
 }
 if(F.highways){
  const {flat,model}=F.highways
  // Une approche reprend l'identifiant de l'axe du pont. Un tablier
  // partagé porte en revanche sa propre clé. Conserver les trois ensemble.
  const membres=new Map(),groupes=new Map()
  for(const r of model)if(r.kind==='bridge'){
   const garder=admis(r)
   membres.set(r.id,garder||!!membres.get(r.id))
   if(r.group)groupes.set(r.group,garder||!!groupes.get(r.group))
  }
  function ouvrage(r){
   if(r.rail==='tram')return false
   if(r.kind==='deck'&&groupes.has(r.id))return groupes.get(r.id)
   if(r.kind==='apron'&&membres.has(r.id))return membres.get(r.id)
   if(r.kind==='wall'&&an<1978&&bord(...centre(r)))return false
   return admis(r)
  }
  F.highways={...F.highways,flat:flat.filter(admis).map(transposer),model:model.filter(ouvrage).map(r=>an<2002&&(r.ref==='A 87'||r.k===8&&rnMurs(...centre(r)))?transposer(r):r)}
 }
 if(F.street)F.street=rues(F.street,admis,transposer,an,m,ep)
 if(F.rail)F.rail=F.rail.filter(v=>!!v.p.k)
 if(F.stop)F.stop=F.stop.filter(v=>v.p.k!==0)
 // Le calque MVT des ponts est constitué de silhouettes consolidées
 // actuelles. Les axes et les tabliers ci-dessus donnent leur emprise.
 if(F.bridge)F.bridge=[]
 if(F.parking)F.parking=an<1980?[]:F.parking.filter(v=>!recent(m,ep,v.X,v.Y))
 for(const k of ['industrial','sport','urban','public','park','square']){
  if(F[k])F[k]=F[k].filter(v=>!recent(m,ep,v.X,v.Y))
 }
 // La couverture des voies sur berges et son jardin datent de 2019.
 if(an<2019&&F.park)F.park=F.park.filter(v=>{
  if(dedans(v.X,v.Y,-202,-440,-72,-307)&&[3055,275,264,135,88,38,22].includes(v.p.s))return false
  // Plateforme du tram contemporain au pied des immeubles du quai.
  return !(dedans(v.X,v.Y,0,-555,58,-500)&&v.p.s===478)
 })
 // Les deux bassins de la D 775 sont absents des mosaïques de
 // 1949, 1992 et 2002. Vérifier la surface ET la position dans le plan.
 // Ne pas confondre ces pièces d'eau avec le réseau hydrographique.
 if(an<2008&&F.water){
  const champs=[],prairies=[],reste=[]
  for(const v of F.water){
   const {X:x,Y:y,p:{s}}=v
   if(an<1978&&(s===1043377||s===56893)&&dedans(x,y,-3200,350,-1600,2300))prairies.push(v)
   else if(s===2198&&dedans(x,y,-5300,-2770,-5210,-2705)||
           s===2549&&dedans(x,y,-5030,-2605,-4950,-2510))champs.push(v)
   else reste.push(v)
  }
  if(champs.length||prairies.length)F.water=reste
  if(champs.length)F.fields=[...F.fields||[],...champs]
  if(prairies.length)F.meadow=[...F.meadow||[],...prairies]
 }
 if(F.landmark)F.landmark=F.landmark.filter(v=>{
  if(an<1978&&/lac de maine/i.test(v.p.name||''))return false
  if(an<2010&&/terra botanica/i.test(v.p.name||''))return false
  return v.p.k==='water'||v.p.k==='wood'||!recent(m,ep,v.X,v.Y)
 })
 historique(F,an,vuBasse,vuHaute,vuQuais,vuMurs,vuNantes,vu775,anciens)
 return F
}

// Bloc calculé par tests/grille_voirie_temps.py, d'après chrono/bati.bin.
const secteurs25=[12126,17268,17695,19834,22089,23735,25026,25933,26291,26329,29759,30128,30141,30510,31844,31848,32272,32697,32728,32994,33044,33134,33440,33554,33557,33559,33565,34890,35248,35604,35682,36022,36106,36459,36533,36885,36956,36959,38604,38667,39035,40231,40245,40249,41294,42442,42992,43001,43244,43298,43391,45529,47677,48102,48346,51514,51886,53179,53258,53652,55729,56509,57252,57354,57363,57781,57782,58207,58208,58209,58210,58272,58632,58633,58634,58637,59060,59061,59062,59063,59064,59065,59486,59487,59488,59489,59490,59491,59493,59570,59571,59884,59914,59915,59916,59919,59926,60343,61195,61280,61707,62170,63002,63500,65633,66035,66061,66500,67265,67834,67838,68055,68537,68605,68913,68914,68921,69047,69340,69473,69849,69923,70082,70751,70767,71185,71212,71405,71477,72758,74462,74469,74514,74614,75279,75900,76331,76560,76758,77188,77462,77615,77890,77894,77908,77924,77926,77945,77946,78190,78317,78320,78321,78335,78336,78761,78762,78763,78779,79188,79189,79206,79218,79607,79609,79610,79646,79714,80031,80041,80174,80457,80458,80461,80465,80466,80467,80468,80500,80577,80602,80605,80882,80885,80892,80893,80894,80895,80896,80908,80912,81318,81319,81320,81321,81322,81323,81414,81463,81671,81744,81745,81746,81747,81749,81750,81751,81760,81886,82156,82170,82173,82174,82175,82176,82177,82193,82197,82198,82330,82584,82585,82589,82599,82600,82601,82602,82603,82620,82626,82627,82628,82633,82741,82742,82743,82747,83017,83055,83176,83446,83456,83464,83471,83472,83473,83482,83483,83602,83875,83908,84022,84308,84478,84711,84748,84755,85318,85565,85586,85610,85611,85976,85977,85992,86010,86170,86403,86464,86592,86848,86899,86900,86901,87008,87314,87323,88173,88185,88272,88293,88328,88593,88724,89000,89454,89488,89575,89876,89878,89879,89880,89896,89918,90314,90722,91168,91288,91587,91599,91623,92016,92027,92431,92446,92454,92469,92847,92870,92878,92880,93274,93289,93290,93387,94125,94130,94137,94138,94160,94473,94559,94564,94565,94566,94567,94579,94586,94587,94588,94601,94696,94974,94991,94992,94994,94995,94996,95013,95029,95404,95419,95422,95427,95453,95546,95832,95834,95850,95856,95857,95868,95970,95975,96257,96270,96280,96282,96283,96292,96401,96708,96729,97136,97153,97567,97586,97669,97950,98454,98874,98904,99294,99312,99707,99727,99736,99742,99758,99857,100148,100149,100154,100184,100185,100197,100581,100597,100609,100920,101013,101041,101335,101336,101347,101440,101459,101469,101762,101870,101875,102118,102285,102291,102652,102700,102713,102718,102719,102727,103092,103146,103158,103572,103972,103998,104399,104420,105254,105261,105271,105701,106062,106072,106715,107923,108354,108428,109006,110471,110473,110495,110919,111425,112599,112874,112921,112922,113021,113026,113316,113524,113762,113763,113877,113884,113938,113982,114416,114652,114795,114799,114960,114994,114995,115083,115387,115421,115422,115432,115513,115858,115923,117655,117980,118089,118507,119236,119351,119520,119775,119777,119778,120554,121056,121829,121910,122254,123194,124457,124476,124792,125321,125330,126586,126942,127022,131716,133423,134200,134610,143259,152648]
const grille=[-193,-206,427,373,90]
const series=`
+Pj4+PiIAfj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4EAH4+Pj4+Pj4+Pj4+Pj4aAEFCAX4
+Pj4+Pj4+Pj4+Pj4CAYYCfj4+Pj4+Pj4+Pj4+PhAAQQYAfj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4qAE4Afj4+Pj4+Pj4+Pj4+Pj4+Pj4
+Pj4+Pj4+Pj4UAH4+Pj4+Pj4+Pj4+PjoAfj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+CgB+Pj4+Pj4+Pj4+Pj4+CAB+Pj4+Pj4+Pj4+Pj4
+GgE+Pj4+Pj4+Pj4+Pj44AEoARABBQQG+Pj4+Pj4+Pj4+Pj4+DgHAgT4+Pj4+Pj4+Pj4+Pj4MAEABfj4+Pj4+Pj4+Pj4+PgIASgFBA0B+Pj4
+Pj4+Pj4+Pj4wAEYCSgNUAb4+Pj4+Pj4+Pj4+Ph4ASABMAQGGAcgAQT4+Pj4+Pj4+Pj4+PigATABDhkM+Pj4+Pj4+Pj4+Pj4+AgRFQcEIAH4
+Pj4+Pj4+Pj4+PjIBAgRBQEGaAH4+Pj4+Pj4+Pj4+PigIfj4+Pj4+Pj4+Pj4+OgBSA4HAAH4+Pj4+Pj4+Pj4+PhYASgBAAJoBAgHuAn4+Pj4
+Pj4+Pj4+IgJuAUE0An4+Pj4+Pj4+Pj4+IABaA84Bw0EB/j4+Pj4+Pj4+Pj4+PggAQAH+Pj4+Pj4+Pj4+Pj48AH4+Pj4+Pj4+Pj4+Pj4WAFI
BlAB+Pj4+Pj4+Pj4+PjAAfgYAfj4+Pj4+Pj4+Pj4+EgBCAcQARABBfj4+Pj4+Pj4+Pj44AH4AAEYBvj4+Pj4+Pj4+Pj4+PgIARgGCAGYASgB
kAH4+Pj4+Pj4+Pj4+DgEOAGYAaAB+Pj4EAH4+Pj4+Pj4+Pj4BAEYAfj4+Pj4+Pj4+Pj4gAT4SAE4Avj4+IAFAfj4+Pj4+Pj4CAFgCfggAvj4
+Pj4+Pj4+Pj4+LABmAFIAfj4+AEwAfj4+Pj4+Pg4AQQGAAH4+AABAAH4+Pj4+Pj4+Pj4+BAFIAH4IAbACQgB+Pj42AH4+Pj4+PjwCQAHBQgH
AfgoAYgHATAGCAEIDPj4+AgFGAX4+Pj4+Pj4mAk4BPiQB0gJGALIB/j4SAT4+Pj4+Pj4eAHQAVgB+LgB+Pj4IAH4+Pj4+Pj4+EgHkAEH+GgF
+PgYBKAEEAH4+Pj4+Pj4+CABIAEoAXAHaAQwAVgJSAf4+Pj4+Pj4+Pj4WAV4AfhYBCgCKAcIBAkABkAB+OABaAFQAfj4+Pj4+Pj4GAGIAQAB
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
+PgwBUAECWgBIAH4+JAGCQQFKAQDBQQGAfj4+Pj4+Pj4+DABEAkYBwyAAQX4wAQBoAEIEQUHMBQGB/j4+Pj4+Pj4+FABBBAGFQQGWBH40AWY
AgEEAAcBBQEDBzgMBfj4+Pj4+Pj4+HgOBQwBBAEoCQgJ+LgFCBUYBAZoCRgMBwb4+Pj4+Pj4+Pi4AQgGHQQBOBEIAfi4BQAGBCgEDQcwDAAB
KAUEAzgJ+Pj4+Pj4+Pj4cAEQBgwNBAIBgAL4mAEEASgHBQYBGBEFAAaACQAR+Pj4+Pj4+Pj4eAMFDCkAASAB+MgRAAEYAQAHCRgBBAEEAQJY
BwEwCSgJ+Pj4+Pj4+Pj4WClIAQAG+LAFaAUGgAl4BPj4+Pj4+Pj4+CgBKBkCSAkC+NgFAQIAAfgwBPj4+Pj4+Pj4+HAGCggBOAMBAAT46AkF
EAF4BxAECAUQBAAB+Pj4+Pj4+Pj4cAEQDAEABlgR+PgJ0AUBAgRgBPj4+Pj4+Pj4+AgBIAR4CfiwBgEwCQWwARgFAAxAAQAE+Pj4+Pj4+Pj4
EAYoBWACAAH4+MgFMAQFDDgBAAT4+Pj4+Pj4+PgYAwAEgAn4+PgQEVgE+Pj4+Pj4+Pj4AAGIEfj4+BAMAQZQAQAE+Pj4+Pj4+Pj4eAQACfj4
+CAFDAgBOAH4+Pj4+Pj4+PhAARgBGAQJ+Pj4AAFAAUAF+Pj4+Pj4+Pj4QAFAAfj4+FgHMBH4+Pj4+Pj4+Pj4+LABwAEGYAcB+Pj4+Pj4+Pj4
+Pj4+Pj4+Pj4+Pj4+Pj4+PgAAfj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+LAJ+Pj4+Pj4+Pj4+Pj4+EgB+Pj4+Pj4+Pj4+Pj42An4+Pj4
+Pj4+Pj4+PjgAVAJ+Pj4+Pj4+Pj4+Pj44AQRKA/4+Pj4+Pj4+Pj4+Pj4GQAEFQYH+Pj4+Pj4+Pj4+Pj4+AYCBgAGHRcgAvj4+Pj4+Pj4+Pj4
+KgNAAQCCAQNBAUP+Pj4+Pj4+Pj4+Pj46AEEAQQIBBkF+Pj4+Pj4+Pj4+Pj48A0BIBH4+Pj4+Pj4+Pj4+Pj4AAUEGAcJ+Pj4+Pj4+Pj4+Pj4
+DgGCUAEEfj4+Pj4+Pj4+Pj4+NABDTgBBAkFB/j4+Pj4+Pj4+Pj4+NgFUAcF+Pj4+Pj4+Pj4+Pj4wAlYAQP4+Pj4+Pj4+Pj4+Pj4AAI4BPj4
+Pj4+Pj4+Pj4+PgFBvj4+Pj4+Pj4+Pj4+PgEqAX4+Pj4+Pj4+Pj4+PiQAfj4+Pj4+Pj4+Pj4+PhIBgAFDPj4+Pj4+Pj4+Pj4+Pg4BQEE+Pj4
+Pj4+Pj4+Pj4+EAECfj4+Pj4+Pj4+Pj4+PhAAvj4+Pj4+Pj4+Pj4+Pg4B/j4+Pj4+Pj4+Pj4+PhIBfj4+Pj4+Pj4+Pj4+Pg4Afj4+Pj4+Pj4
+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+DgD+Pj4+Pj4+Pj4+Pj40AEwBPj4+Pj4+Pj4+Pj4+NAC+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+PjIBPj4
+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+NgBBAAEBVgB+Pj4+Pj4+Pj4+Pj4yAwBBQkHBAAH+Pj4+Pj4+Pj4+Pj4+AgN
ARUJ+Pj4+Pj4+Pj4+Pj4+DgJ+Pj4+Pj4+Pj4+Pj4+AAFMAFAAfj4+Pj4+Pj4+Pj4+LAFBIAJ+Pj4+Pj4+Pj4+Pj4oBGYAfj4+Pj4+Pj4+Pj4
+IgBDQFoA/j4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+PgB+Pj4+Pj4SA==
`

// Délibérément plus strict que le filtre des chemins. Il faut une
// occupation datée dans la maille locale, sans extension aux voisines.
export function plausible(x,y,an){
 const ep=an===1925?1:annees.indexOf(an)+1
 if(!ep||!Number.isFinite(x)||!Number.isFinite(y))return false
 const i=indice(urbanisation(an),x,y)
 return i>0&&i<=ep
}
