import {toursIndependantes} from './nefs-relevees.js'
import {arbreBlender} from './reperes-blender.js'
import {repere,maquettes,remplaceParMaquette} from './patrimoine-durable.js'
import {disparus,recouvert,bourgs1925} from './disparus-temps.js'
// Géométrie commune à la scène piétonne et au tampon 3D du survol.
// Les mesures, les documents de référence et les incertitudes sont indiqués
// dans versions/controles/Epoques/Patrimoine.md. Longueurs en mètres.
import {aviation} from './aviation-temps.js'
import {ardoisieres} from './ardoisieres-temps.js'
import {ligny} from './ligny-temps.js'
import {usines} from './usines-temps.js'
import {color} from './formes.js'

const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),merc=y=>Math.asinh(Math.tan(y*rad))
// Même repère local que plane() dans atlas.js, sans importer la carte et son DOM.
const plan=([x,y])=>[R*(x+.555)*rad,R*(merc(47.47)-merc(y))]
const pi=Math.PI,slate=0x465b73,zinc=0x80939d,stone=0xe6cba3,ivory=0xffedd0
const iron=0x304855,shadow=0x223342,glass=0x56808c,wood=0x834f35,brick=0xb65a40,brass=0xd2a257
const signs=[-1,1]
const near=(z,x,y,r)=>z.aerial?z.inView(x,y,r,25):z.close(x,y,z.R+r+8)
const ground=(z,x,y)=>z.z?z.z(x,y):z.level(x,y)
const lod=z=>!z.aerial||z.m?.s>=3?2:z.m?.s>=1.15?1:0
const corners=(u,v,a,b)=>[[u-a/2,v-b/2],[u+a/2,v-b/2],[u+a/2,v+b/2],[u-a/2,v+b/2]]

function halles(g){
 const {z,box,bar,socle,plaque,toit,detail,nom}=g
 socle(corners(0,0,66,20))
 box(0,0,-2.6,66,20,3.15,0x897567)
 box(0,0,.55,65.9,19.9,2.1,brick)
 box(0,0,2.65,65.9,19.9,5.75,glass)
 // Deux pans étagés. La verrière surélevée suit le faîtage sur toute la nef.
 toit(0,0,8.35,67.1,21.2,5.05,0x607a88)
 box(0,0,10.4,54.2,11.9,2.36,iron)
 toit(0,0,12.76,55.25,12.7,2.94,zinc)
 for(const h of [2.4,5.9,8.08])box(0,0,h,66.18,20.18,.24,iron)
 if(!detail)return
 const grille=detail===2&&z.page?.piece('temps:halles',100,144,(c,w,h)=>{
  c.fillStyle='#4b737d';c.fillRect(0,0,w,h)
  c.fillStyle='#8eb0b6';c.fillRect(3,3,w-6,64)
  c.strokeStyle='#253e48';c.lineWidth=3
  for(let i=0;i<=w;i+=20){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}
  for(let i=0;i<=h;i+=24){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
  c.lineWidth=6;c.beginPath();c.arc(50,53,48,pi,2*pi);c.stroke()
 })
 for(const s of signs){
  for(let i=0;i<=15;i++){
   const x=-33+i*4.4
   box(x,s*10,.3,.2,.26,8.15,iron)
   if(i<15){
    plaque(x+2.2,s*10.01,2.67,0,4.2,5.57,i%2?glass:0x72959b,grille)
    if(i===2||i===7||i===12){
     box(x+2.2,s*10.09,.45,3.2,.25,3.76,wood)
     box(x+2.2,s*10.24,2.08,2.92,.1,1.87,shadow)
     box(x+2.2,s*10.32,.42,.13,.14,3.75,brass)
    }
   }
  }
  for(let i=1;i<5;i++)box(s*33,-10+4*i,.35,.3,.19,7.99,iron)
  for(let i=0;i<5;i++)
   plaque(s*33.04,(i-2)*4,2.7,-s*pi/2,3.8,5.45,0x829fa6,grille)
  box(s*33.09,0,.42,.22,5.9,5.58,shadow)
  box(s*33.27,0,3.57,.14,5.26,.14,brass)
  box(s*33.27,0,.44,.17,.16,5.41,brass)
  box(s*33.56,0,.08,1.35,6.41,.4,0xb19c85)
  box(s*34.24,0,.025,.42,6.77,.22,0xc3ac91)
  for(const a of signs)box(s*33.21,a*2.7,.45,.28,.22,5.62,ivory)
  nom('HALLES',s*33.28,0,6.17,-s*pi/2,7.6,1.55)
  if(detail===2)for(let i=-12;i<=12;i++){
   const x=i*2.12
   bar([x,s*10.59,8.4],[x,s*5.87,10.66],.062,iron,4)
   box(x,s*5.97,10.55,.09,.13,2.19,zinc)
   if(Math.abs(x)<22)bar([x,s*6.28,12.84],[x,0,15.72],.055,iron,4)
  }
 }
}

function cirque(g){
 const {z,box,bar,quad,plaque,nom,socle,toit,detail}=g
 // Les radii définissent la section du soubassement, des versants et de la
 // claire-voie. Le lanternon a son propre octogone et une flèche de zinc.
 const ring=(r,h,i,n)=>[r*Math.cos((2*i+1)*pi/n),r*Math.sin((2*i+1)*pi/n),h]
 const pan=(r,h,R,H,k,n=24)=>{
  for(let i=0;i<n;i++){
   const a=ring(r,h,i,n),b=ring(r,h,i+1,n),c=ring(R,H,i+1,n),d=ring(R,H,i,n)
   quad(color(k,.94+.15*Math.sin(2*(i+1)*pi/n)),a,b,c,d)
   if(detail===2&&R<r-.7)bar(a,d,.048,zinc,4)
  }
 }
 socle(Array.from({length:24},(_,i)=>ring(18.9,0,i,24)))
 pan(19,-2.5,19,.78,0xb69980);pan(19,.78,19,7.3,brick)
 pan(19.4,7.25,11.8,9.98,slate);pan(11.8,9.98,11.8,11.95,iron)
 pan(12.92,11.95,3.25,14.18,slate,8);pan(3.38,14.06,3.38,15.3,0xaab4b4,8)
 pan(3.63,15.3,.12,16,zinc,8)
 bar([0,0,15.81],[0,0,16.9],.13,brass,6)
 // Guichet en saillie côté Plantagenêt et cage de scène à l'opposé.
 for(const s of signs){
  const end=s<0?29:33,w=s<0?11:13,len=end-14
  socle(corners(s*(14+len/2),0,len,w))
  box(s*(14+len/2),0,-2.1,len,w,9.2,brick)
  toit(s*(14+len/2),0,7.1,len+.5,w+.44,2.1,slate,false)
  box(s*end,0,.42,.32,w,6.92,stone)
  if(s<0){
   quad(0xccb28f,[-29.11,-5.7,7.23],[-29.11,5.7,7.23],[-29.11,.29,9.1],[-29.11,-.29,9.1])
   for(const a of signs){
    bar([-29.32,-5.7*a,7.21],[-29.32,0,9.15],.22,ivory,5)
    box(-29.29,a*4.86,.47,.47,.86,6.71,ivory)
    box(-29.29,a*4.86,.24,.71,1.03,1.02,0xc7ab86)
   }
   for(let j=0;j<4;j++)box(-29.5-j*.42,0,-.8,1,9.5-j*.24,1.44-j*.16,stone)
   box(-29.18,0,.61,.18,7.65,6.2,wood)
   for(let j=-2;j<=2;j++)box(-29.32,j*1.41,.7,.15,1.21,5.65,glass)
   nom('CIRQUE • THÉÂTRE',-29.45,0,5.25,pi/2,8.5,1.42)
  }
 }
 box(15,0,5.3,7,17,5.08,brick)
 box(15,0,10.38,7.55,17.4,.34,slate)
 if(!detail)return
 const losange=detail===2&&z.page?.piece('temps:damier',100,142,(c,w,h)=>{
  c.fillStyle='#ba5a41';c.fillRect(0,0,w,h)
  for(const y of [24,71,118])for(const r of [48,24]){
   c.strokeStyle=r===48?'#3e3734':'#f3d09d';c.lineWidth=r===48?6:4
   c.beginPath();c.moveTo(50-r,y);c.lineTo(50,y-r*.46);c.lineTo(50+r,y);c.lineTo(50,y+r*.46);c.closePath();c.stroke()
  }
 })
 for(const s of signs){
  for(let i=0;i<3;i++){
   plaque(-20.12-i*3.48,s*5.53,.81,0,3.42,6.17,brick,losange)
   plaque(20.3+i*5.01,s*6.53,.81,0,4.95,6.17,brick,losange)
  }
  for(let j=0;j<4;j++)box(33.18,s*(.84+j*1.54),2.3,.15,.93,3.51,glass)
  box(15,s*8.46,10.17,7.43,.31,.25,ivory)
 }
 for(let i=0;i<24;i++){
  const a=(i+1)*pi/12,x=Math.cos(a),y=Math.sin(a)
  const point=ring(19,.79,i,24)
  bar(point,[point[0],point[1],7.27],.11,iron,5)
  if(Math.abs(y)>.27)plaque(18.88*x,18.88*y,.81,a+pi/2,4.8,6.35,brick,losange)
  const A=ring(11.9,10,i,24),B=ring(11.9,11.96,i+1,24)
  bar(A,B,.072,ivory,4)
  if(detail===2)bar([A[0],A[1],B[2]],[B[0],B[1],A[2]],.063,ivory,4)
 }
 for(const s of signs)for(const j of [0,1,2]){
  const a=(j===0?pi/2:(j===1?.96:2.18))*s,x=Math.cos(a),y=Math.sin(a)
  box(x*18.97,y*18.97,.2,1.96,.21,3.63,wood,a+pi/2)
  box(x*19.1,y*19.1,1.68,1.52,.1,1.92,glass,a+pi/2)
 }
}

// Les alignements des deux gares sont mesurés sur les clichés du 21 août
// 1923. La gare de Saint-Serge est en bout de voies, Saint-Laud en passage.
function baie(z){
 return z.page?.piece('temps:verriere',96,152,(c,w,h)=>{
  c.fillStyle='#eddabe';c.fillRect(0,0,w,h)
  c.beginPath();c.arc(48,48,41,pi,2*pi);c.lineTo(89,h);c.lineTo(7,h);c.closePath()
  c.fillStyle='#355866';c.fill();c.strokeStyle='#866548';c.lineWidth=7;c.stroke()
  c.clip();c.fillStyle='#708f95';c.fillRect(8,8,83,56)
  c.strokeStyle='#f6dcb5';c.lineWidth=4;c.beginPath()
  for(let i=1;i<4;i++){const x=6+i*21;c.moveTo(x,10);c.lineTo(x,h)}
  for(const y of [48,65,112]){c.moveTo(6,y);c.lineTo(92,y)}
  c.stroke()
 })
}
function aile(g,l,d,h,bays,haut=false){
 const {z,box,toit,plaque,socle,detail}=g
 socle(corners(0,0,l,d))
 box(0,0,-3.8,l,d,h+3.8,stone)
 box(0,0,-.8,l+.26,d+.3,1.56,0xaa917a)
 box(0,0,h-.3,l+.47,d+.47,.46,ivory)
 toit(0,0,h+.16,l+.95,d+.95,haut?3.8:2.55,slate)
 if(!detail)return
 const uv=detail===2&&baie(z),step=(l-.95)/bays
 for(const s of signs){
  const a=s>0?0:pi
  for(let j=0;j<bays;j++){
   const x=(j-(bays-1)/2)*step
   plaque(x,s*(d/2+.065),.8,a,step*.68,haut?4.26:h-1.42,glass,uv)
   if(haut)plaque(x,s*(d/2+.08),6.02,a,step*.52,h-6.75,glass,uv)
   if(detail===2)box(x+step*.5,s*(d/2+.1),.7,.32,.32,h-.92,ivory)
  }
  for(const t of signs){
   box(s*(l/2-.22),t*(d/2-.22),.6,.68,.68,h-.82,ivory)
   if(l>20&&t===1)box(s*(l/2-5),1.85,h,1.4,.84,3.8,brick)
  }
  const n=Math.max(2,Math.round(d/4))
  for(let j=0;j<n;j++)
   plaque(s*(l/2+.05),((j+.5)/n-.5)*d,.8,-s*pi/2,d*.58/n,h-1.48,glass,uv)
 }
 if(haut)box(0,0,5.55,l+.41,d+.41,.29,ivory)
}
function horloge(g,x,y,h,s){
 const {p,box,bar,z,detail}=g
 box(x,y,h-1,4.52,1.52,3.04,stone)
 box(x,y,h+2,4.9,1.74,.35,slate)
 bar([x,y,h+2.1],[x,y,h+3.55],.15,brass,6)
 const centre=p(x,y+s*.84,h+.33)
 for(const t of signs){
  box(x+t*2,y,h-.92,.28,1.88,2.92,ivory)
  bar([x+t*2.52,y+s*.84,h+2.32],[x,y+s*.84,h+3.46],.16,ivory,4)
 }
 for(let i=0;i<16;i++){
  const arc=(a,r)=>p(x+Math.sin(a*pi/8)*r,y+s*.84,h+.33+Math.cos(a*pi/8)*r)
  z.tri(centre,arc(i,1.13),arc(i+1,1.13),ivory)
  z.bar(arc(i,1.14),arc(i+1,1.14),.095,iron,4)
 }
 if(detail){
  bar([x,y+s*.95,h+.33],[x-.4,y+s*.95,h+.78],.065,iron)
  bar([x,y+s*.95,h+.33],[x+.85,y+s*.95,h+.65],.055,iron)
 }
}
function marquise(g,x,y,l,d,h){
 const {box,bar,detail,toit}=g
 // Verrières ouvertes sur les quais. Aucun mur ni collision sous la charpente.
 toit(x,y,h,l,d,1.6,0x8097a0,false)
 for(const s of signs){
  const v=y+s*d*.46
  box(x,v,h-.31,l,.18,.38,iron)
  const n=Math.ceil(l/10)
  for(let i=0;i<=n;i++){
   const u=x+(l-1)*(i/n-.5)
   box(u,v,-2,.26,.26,h+2,iron)
   if(detail===2){
    bar([u,v,h-1.35],[u,y+s*d*.29,h],.073,iron,4)
    bar([u,y+s*d*.5,h+.04],[u,y,h+1.65],.075,iron,4)
   }
  }
 }
}
function gare(g,laud,apresGuerre=false){
 const {p,z,box,nom}=g
 // Reprendre le niveau de la façade principale pour éviter les ressauts à
 // la rencontre des ailes perpendiculaires et du corps des voyageurs.
 const angle=(laud?-9:30)*rad
 const annex=(u,v,l,d,h,n,turn=false,haut=false)=>{
  const [x,y,t]=p(u,v)
  aile(repere(z,x,y,angle+(turn?-pi/2:0),t),l,d,h,n,haut)
 }
 if(laud){
  annex(0,0,136,10,6.65,33)
  if(apresGuerre){
   // La chronique « La première gare » ne décrit qu’un corps d’arrivée
   // réparé. Ne pas réutiliser les ailes de 1895 ni les verrières complètes.
   annex(-1.7,-1.92,26,15,10.66,6,false,true)
   nom('ANGERS • SAINT-LAUD',-1.7,-9.69,4.45,pi,18,1.18)
   return
  }
  annex(-61,-25.9,52,16,6.75,12,true)
  annex(80,-15,45,25,7.23,11,true)
  annex(-1.7,-1.92,26,15,10.66,6,false,true)
  annex(-68,-54,13,8,5.35,3)
  horloge(g,-1.7,-10,10.65,-1)
  nom('ANGERS • SAINT-LAUD',-1.7,-9.69,4.45,pi,18,1.18)
  if(g.detail){
   for(const a of signs)for(let i=0;i<4;i++){
    const u=a*(19+i*12)
    box(u,-2.61,6.42,2.36,2.88,1.21,stone)
    box(u,-4.06,6.91,1.45,.12,1.03,glass)
    g.toit(u,-2.61,7.94,2.65,3,.94,slate,false)
   }
   for(const x of [-10.2,-4.57,1.13,6.84]){
    box(x,-10.03,.22,3.91,.37,4.07,iron)
    box(x,-10.28,1.02,.16,.15,3.23,brass)
   }
   box(-1.7,-11.68,4.14,25.39,4.74,.19,0x73999f)
   for(let i=0;i<9;i++){
    const u=-14+i*3.07
    box(u,-11.7,4.32,.08,4.8,.12,iron)
    if(i%2===0)box(u,-13.7,-1,.16,.16,5.21,iron)
   }
  }
  for(const d of [11.4,24.1])marquise(g,0,d,136,12.64,5.96)
 }else{
  annex(0,0,61,14,8.52,15)
  annex(-40,0,19,8,5.96,5)
  annex(31.6,-14,29,11,7.14,7,true)
  horloge(g,0,7.32,8.7,1)
  nom('ANGERS • SAINT-SERGE',0,7.22,5.76,0,19,1.25)
  box(0,7.15,3.73,61.3,.34,.31,iron)
  if(g.detail){
   for(let j=0;j<15;j++){
    const x=(j-7)*4.01
    box(x,7.14,.28,2.87,.11,5.25,0x33474b)
    box(x,7.21,2.18,2.56,.09,3.16,0x587a83)
    box(x,7.28,.34,.09,.08,5.13,ivory)
    box(x,7.29,3.77,2.98,.11,.14,iron)
    box(x+1.97,7.18,.41,.26,.38,7.93,iron)
   }
  }
  for(const x of [-19,0,19]){
   const [X,Y,H]=p(x,-55)
   marquise(repere(z,X,Y,angle-pi/2,H),0,0,96,7.7,4.62)
  }
  if(g.detail)for(let i=-1;i<=1;i++)for(const a of signs)
   box(i*18+5.25*a,-55,.025,.11,96,.115,iron)
 }
}

// Gare en service de 1956 à 2001. Sur les deux orthophotographies le
// pavillon surélevé est aligné sur l'avenue Denis-Papin. Le retour ouest
// et les deux abris de quai sont repérés séparément pour laisser les voies
// et le cheminement sous les auvents libres de collision.
function secondeGare(g,extension){
 const {z,box,bar,p,plaque,nom,socle,toit,detail}=g
 const beton=0xe0dac9,metal=0x697980,vitrage=0x547584
 function corps(x,y,l,d,h,k){
  socle(corners(x,y,l,d))
  box(x,y,-3,l,d,h+3,k)
  box(x,y,-.6,l+.16,d+.16,1.05,metal)
 }
 // Aile de service et retour, à l'ouest.
 corps(-114.5,-1.7,57,15.2,5.1,beton)
 toit(-114.5,-1.7,5.1,57.4,15.45,2.4,slate)
 corps(-79.5,-6.9,13,26.8,6.6,beton)
 const [X,Y,H]=p(-79.5,-6.9)
 repere(z,X,Y,-97.5*rad,H).toit(0,0,6.6,27.1,13.4,2.6,slate)
 // Ailes basses de part et d'autre du pavillon central.
 for(const [x,l] of [[-43.25,59.5],[47.25,67.5]]){
  corps(x,1,l,9,4.6,beton)
  box(x,1,4.6,l+.35,9.7,.32,metal)
  if(detail)for(const s of signs){
   const n=Math.round(l/4.2)
   for(let i=0;i<n;i++){
    const u=x+l*((i+.5)/n-.5)
    plaque(u,1+s*4.53,1.01,0,l/n-.49,2.58,i%3?vitrage:glass)
    if(detail===2)box(u,1+s*4.57,1.02,.08,.08,2.57,beton)
   }
  }
 }
 if(extension){
  // Les deux annexes côté ville sont visibles en 1992, absentes du
  // cliché de la série 1965–1980. Seul le repère 2000 les affiche.
  for(const [x,l] of [[-28.5,30],[25.5,24]]){
   corps(x,-7.3,l,7.6,4.02,beton)
   box(x,-7.3,4.02,l+.42,8,.27,0xd3cfc6)
   plaque(x,-11.16,.65,0,l-.72,2.89,vitrage)
   if(detail)for(let i=1;i<l/3;i++)box(x-l/2+i*3,-11.22,.55,.13,.14,3.35,metal)
  }
 }
 corps(0,1.1,27,15.6,11.3,beton)
 box(0,1.1,11.3,27.8,16.3,.51,metal)
 box(0,1.1,11.81,26.9,15.45,.17,0x939fa1)
 box(0,-8.25,3.82,27.9,4.12,.34,beton)
 for(const s of signs){
  const y=1.1+s*7.84
  plaque(0,y,.43,0,24.5,9.95,vitrage)
  for(const h of [3.62,6.82,10.36])box(0,y+s*.09,h,25,.33,.23,beton)
  for(let i=-4;i<=4;i++)box(i*3.03,y+s*.17,.26,.21,.38,10.32,beton)
  if(detail){
   for(let i=-4;i<4;i++){
    const u=(i+.5)*3.03
    box(u,y+s*.15,.4,.11,.14,10.02,metal)
    if(i===-1||i===0)box(u,y+s*.21,.41,2.8,.17,3.17,shadow)
   }
   if(s<0)for(let i=-6;i<=6;i++)plaque(-114.5+i*4.14,-9.34,.7,0,2.6,3.55,vitrage)
   if(s<0)for(let i=-2;i<=2;i++)plaque(-79.5+i*2.35,-20.35,1,0,1.94,4.31,vitrage)
   box(s*9.07,-9.74,-.45,.24,.31,4.27,metal)
  }
 }
 nom('ANGERS • SAINT-LAUD',0,-7.14,4.48,pi,15.1,1.57)
 if(detail){
  const centre=p(0,-7.11,8.66)
  const cadran=i=>p(Math.sin(i*pi/10)*1.24,-7.11,8.66+Math.cos(i*pi/10)*1.24)
  for(let i=0;i<20;i++)z.tri(centre,cadran(i),cadran(i+1),ivory)
  bar([0,-7.18,8.66],[-.44,-7.18,9.13],.075,iron)
  bar([0,-7.18,8.66],[.82,-7.18,9.02],.068,iron)
 }
 // Abri du premier quai puis deux marquises indépendantes.
 for(const [x,y,l,d] of [[4,7.2,154,3.6],[extension?3:-4,24.8,extension?174:159,7.8],[-36.5,39.6,94,6.8]]){
  box(x,y,4.18,l,d,.33,extension?0xd9d8d1:zinc)
  box(x,y,3.87,l,.34,.32,iron)
  const count=Math.floor(l/12)
  for(let i=0;i<=count;i++){
   const u=x+(l-5)*(i/count-.5)
   box(u,y,-2.5,.24,.25,6.46,metal)
   if(detail===2)for(const s of signs)bar([u,y,3.13],[u,y+s*d*.39,4.16],.07,metal,4)
  }
 }
}

const puits=ardoisieres(plan)
const port=ligny(plan)
// Le Ralliement, vers 1900. L'aubette sur le haut de la place et les quatre
// bancs circulaires sont attestés. Implantation métrique et couleurs estimées.
function aubette({box,toit,bar,nom,socle,detail}){
 const vert=0x205249,bord=0x173b38,ocre=0xc69659
 socle(corners(0,0,6.6,2.4))
 box(0,0,-.17,6.8,2.64,.35,stone)
 box(0,0,.18,6.38,2.14,.86,vert)
 box(0,0,1.04,6.31,2.08,1.24,glass)
 box(0,0,2.28,6.8,2.55,.37,bord)
 toit(0,0,2.65,7.36,3.18,1.24,0x597369)
 if(!detail)return
 for(const s of signs){
  box(0,1.09*s,.96,6.46,.11,.092,ocre)
  box(0,s*1.35,2.55,7.15,.12,.1,ocre)
  for(let i=-3;i<=3;i++){
   const x=i*1.05
   box(x,s*1.08,.2,.11,.12,2.2,bord)
   if(detail===2&&i<3){
    box(x+.525,s*1.07,1.07,.04,.05,1.2,vert)
    box(x+.525,s*1.1,.38,.77,.04,.4,0x396854)
   }
  }
  for(const t of signs){
   bar([3.16*t,1.08*s,1.91],[3.57*t,1.5*s,2.65],.055,bord,5)
   bar([3.61*t,1.52*s,.18],[3.61*t,1.52*s,2.68],.065,vert,6)
  }
  nom('TRAMWAYS',0,s*1.29,2.39,s<0?pi:0,3.3,.28)
  box(s*3.2,0,.21,.08,.92,2.05,bord)
  box(s*3.25,0,1.08,.05,.74,1.05,0x89aba6)
  bar([s*2.28,0,3.72],[s*2.28,0,4.27],.07,brass,6)
 }
}
function mobilierPlace(z){
 if(!lod(z)||!near(z,240,-130,44))return
 for(const [x,y] of [[229,-157],[253,-139],[216,-141],[233,-111]]){
  const {bar,box,detail}=repere(z,x,y,0,ground(z,x,y))
  bar([0,0,-.1],[0,0,.64],.31,iron,8)
  bar([0,0,.6],[0,0,4.7],.105,iron,7)
  const n=detail===2?18:12
  for(let i=0;i<n;i++){
   const a=2*pi*i/n,u=Math.cos(a),v=Math.sin(a)
   box(1.13*u,1.13*v,.45,.48,2.38*Math.tan(pi/n),.09,wood,a)
   if(detail===2&&i%3===0)box(u,v,0,.12,.14,.45,iron,a)
  }
  for(const s of [0,1,-1]){
   const h=s?4.28:4.89,d=.67*s
   if(s)bar([0,0,3.78],[d,0,h],.05,iron,5)
   bar([d,0,h-.15],[d,0,h],.15,iron,5)
   bar([d,0,h],[d,0,h+.42],.18,0xffe6a2,6)
   bar([d,0,h+.42],[d,0,h+.53],.24,iron,6)
   if(detail===2)bar([d,0,h+.53],[d,0,h+.7],.056,brass,5)
  }
 }
}
const noyau=[
 {id:'aubette',xy:[237,-118],a:-46,r:6,fin:1949,empreintes:[[0,0,6.8,2.64]],dessiner:aubette},
 ...port,...usines(plan),...aviation(plan),...puits,
 {id:'cirque',xy:plan([-.55531,47.47411]),a:-30,r:35,fin:1962,
  empreintes:[[0,0,19],[-21,0,16,11],[23,0,20,13]],dessiner:cirque},
 {id:'halles',xy:plan([-.55553,47.47260]),a:59,r:37,fin:1971,
  empreintes:[[0,0,66,20]],dessiner:halles},
 {id:'saint-laud',xy:plan([-.556748,47.464512]),a:-9,r:104,fin:1944,
  empreintes:[[0,0,136,10],[-61,-26,16,52],[80,-15,25,45],[0,16,136,26]],dessiner:g=>gare(g,true)},
 {id:'arrivees',xy:plan([-.556748,47.464512]),a:-9,r:81,debut:1944,fin:1956,
  empreintes:[[0,0,136,10],[-1.7,-1.92,26,15]],dessiner:g=>gare(g,true,true)},
 {id:'saint-laud-1956',xy:plan([-.556748,47.464512]),a:-7.5,r:147,debut:1956,fin:2001,
  empreintes:[[-114.5,-1.7,57,15.2],[-79.5,-6.9,13,26.8],[-43.25,1,59.5,9],[47.25,1,67.5,9],
   [0,1.1,27,15.6],[4,7.2,154,3.6],[-4,24.8,159,7.8],[-36.5,39.6,94,6.8]],
  extensions:[[-28.5,-7.3,30,7.6],[25.5,-7.3,24,7.6],[3,24.8,174,7.8]],
  dessiner:(g,an)=>secondeGare(g,an>=1992)},
 {id:'saint-serge',xy:plan([-.550684,47.477040]),a:30,r:113,fin:1944,
  empreintes:[[0,0,61,14],[-40,0,19,8],[32,-14,11,29],[0,-55,49,96]],dessiner:g=>gare(g,false)}
]
// Les nouveaux sites ont leur propre liste d'intersections précises.
// Ne pas retirer une aile existante à partir du rectangle d'une cour.
const anciens=[...disparus(plan),...maquettes]
const sites=[...noyau,...anciens,...bourgs1925(plan)]
// Les tours intégrées aux nouvelles maquettes remplacent aussi leur volume
// indépendant en vue verticale. Les autres millésimes le conservent.
function visible(site,an){
 if(site.id==='nord-soulaire'&&an>=1950&&an<=2010)return true
 if(an<(site.debut||1900)||an>=site.fin)return false
 if(!site.id.startsWith('clocher-'))return true
 const id=Number(site.id.slice(8))
 return toursIndependantes.has(id)||!remplaceParMaquette(id,an)
}
const ilotsVerts=new Map()
for(const site of anciens){
 const [x,y]=site.xy,r=site.r+3
 for(let j=Math.floor((y-r)/256);j<=Math.floor((y+r)/256);j++)
  for(let i=Math.floor((x-r)/256);i<=Math.floor((x+r)/256);i++){
   const k=i+j*512
   if(!ilotsVerts.has(k))ilotsVerts.set(k,[])
   ilotsVerts.get(k).push(site)
  }
}
// En vue verticale, reprendre les socles de la maquette. Les rectangles
// d'exclusion des constructions récentes comprennent aussi les cours.
const soclesPlan=new Map()
const rien=()=>{}
function socles(site,an){
 const cle=site.id+'-'+an
 if(soclesPlan.has(cle))return soclesPlan.get(cle)
 const traces=[]
 const z={aerial:true,m:{s:.5,layers:{trees:false}},bar:rien,tri:rien,quad:rien,box:rien,
  footprint:points=>traces.push(points)}
 site.dessiner(repere(z,...site.xy,site.a*rad,0),an)
 soclesPlan.set(cle,traces)
 return traces
}

export function empreintesPlan(m,an){
 if(!an||m.s<.12||m.layers.buildings===false)return
 const d=.5*Math.hypot(m.w,m.h)/m.s,c=m.c
 c.save()
 c.fillStyle='#b8c2c8';c.strokeStyle='#677e89';c.lineWidth=.85/m.s
 for(const site of sites){
  if(!visible(site,an))continue
  if(Math.abs(m.X-site.xy[0])>d+site.r||Math.abs(m.Y-site.xy[1])>d+site.r)continue
  for(const trace of socles(site,an)){
   c.beginPath()
   for(let i=0;i<trace.length;i++){
    const [x,y]=trace[i]
    if(i===0)c.moveTo(x,y)
    else c.lineTo(x,y)
   }
   c.closePath();c.fill();c.stroke()
  }
 }
 c.restore()
}

function emprise(f,site,an,marge=0){
 const [x,y]=site.xy,u=f.X-x,v=f.Y-y
 if(Math.abs(u)>site.r||Math.abs(v)>site.r)return false
 const a=site.a*rad,X=u*Math.cos(a)+v*Math.sin(a),Y=v*Math.cos(a)-u*Math.sin(a)
 const dedans=([x,y,l,d])=>d?Math.abs(X-x)<l/2+marge&&Math.abs(Y-y)<d/2+marge:Math.hypot(X-x,Y-y)<l
 return site.empreintes.some(dedans)||an>=1992&&site.extensions?.some(dedans)
}

// Intersection des empreintes orientées avec les polygones de l’atlas z14.
// Le centre d'une grande barre ou d'une marquise peut tomber hors emprise.
// Une date inconnue (0) ne justifie son retrait que pendant la restitution.
const recouvre=new Map([
 // Saint-Sylvain. L'édicule bas se projette sur la rangée boisée
 // du cliché de 1965. Ne pas l'antidater à travers les états agricoles.
 [44930068,[1980,0]],
 [44279006,[1971,0]],[44279007,[1971,1985]],[44279005,[1971,1985]],
 [44279010,[1971,2005]],
 [3324679,[1944,2001]],[21321164,[1956,2017]],[21321166,[1944,2017]],[44275653,[1944,0]],
 [44275654,[1944,2003]],[44275655,[1944,2012]],[44278259,[1944,2017]],
 [44278833,[1944,0]],[44278839,[1944,0]],[44278837,[1944,0]],
 [44279830,[1944,1998]],[44279833,[1944,1998]],[44279847,[1944,2000]],
 [44279829,[1944,1998]],[44279816,[1944,2000]],[44279832,[1944,1998]],
 [44278597,[1944,2000]],[44278830,[1944,1999]],[44278835,[1944,1998]],
 [44279848,[1944,1998]]
])
export function clairiere(x,y,an){
 const voisins=ilotsVerts.get(Math.floor(x/256)+Math.floor(y/256)*512)
 if(voisins?.some(s=>an>=s.debut&&an<s.fin&&emprise({X:x,Y:y},s,an,1)))return true
 if(an>=1900&&an<=1965&&x>-580&&x<-135&&y>-340&&y<0)return port.some(s=>emprise({X:x,Y:y},s,an,2.4))
 if(an<1950||x<3650||y<850||x>7200||y>3500)return false
 return puits.some(s=>an>=s.debut&&an<s.fin&&emprise({X:x,Y:y},s,an,1.8))
}

export function remplace(f,an){
 if(!an||an<1900)return false
 // Donjon du Plessis-Macé, églises occidentales et repères du Val.
 if(remplaceParMaquette(f.id,an))return true
 if(recouvert(f.id,an))return true
 const dates=recouvre.get(f.id)
 if(dates&&(an<dates[0]||an<dates[1]))return true
 // Les nouveaux millésimes de l’atlas peuvent introduire d’autres identifiants.
 if(an>2010||!Number.isFinite(f.X)||!Number.isFinite(f.Y))return false
 for(const s of noyau)if(an>=(s.debut||1900)&&an<s.fin&&emprise(f,s,an))return true
 return false
}

// Les troncs communs d'une même rue partagent exactement le même rail et
// le même fil. Le cache ne retient pas une séance de consultation terminée.
const reseaux=new WeakMap()
function reseau(lignes){
 const garde=reseaux.get(lignes)
 if(garde)return garde
 const axes=[],segments=new Map(),supports=[]
 const poteaux=new Map()
 for(const ligne of lignes){
  const pts=ligne.points.map(plan)
  // À chaque joint, les deux profils se rencontrent sur la même bissectrice.
  // Le facteur de projection préserve l'écartement de la voie dans la courbe.
  const normales=pts.map(([x,y],i)=>{
   const [a,b]=pts[Math.max(0,i-1)], [u,v]=pts[Math.min(pts.length-1,i+1)]
   const L=Math.hypot(x-a,y-b),M=Math.hypot(u-x,v-y)
   if(!L&&!M)return [0,0]
   if(!L)return [(y-v)/M,(u-x)/M]
   if(!M)return [(b-y)/L,(x-a)/L]
   const f=Math.max(.5,1+((x-a)*(u-x)+(y-b)*(v-y))/(L*M))
   return [((b-y)/L+(y-v)/M)/f,((x-a)/L+(u-x)/M)/f]
  })
  let s=0,suivant=14
  const voie=[]
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[u,v]=pts[i]
   const l=Math.hypot(u-x,v-y)
   if(!(l>.01))continue
   const c=(u-x)/l,d=(v-y)/l
   voie.push({x,y,c,d,s,l})
   const a=ligne.points[i-1].join(','),b=ligne.points[i].join(','),cle=a<b?a+'/'+b:b+'/'+a
   const nouveau=!segments.has(cle)
   if(nouveau)segments.set(cle,{x,y,u,v,c,d,l,depart:normales[i-1],fin:normales[i]})
   while(suivant<s+l){
    const X=x+(suivant-s)*c,Y=y+(suivant-s)*d
    // Ne pas multiplier les portées au niveau d'un embranchement.
    if(nouveau){
     const key=Math.floor(X/14)+','+Math.floor(Y/14)
     if(!poteaux.has(key)){
      poteaux.set(key,true)
      supports.push([X,Y,c,d])
     }
    }
    suivant+=29
   }
   s+=l
  }
  if(voie.length&&!ligne.fixe)axes.push({an:ligne.an,id:ligne.id,voie,l:s,circuit:ligne.circuit})
 }
 const obj={axes,segments:[...segments.values()],supports}
 reseaux.set(lignes,obj)
 return obj
}
const fil=5.62
function voieFerree(z,lignes){
 const {segments,supports}=reseau(lignes)
 const detail=lod(z)
 // La planimétrie prend le relais quand l'écartement métrique est sous le pixel.
 if(!detail)return
 for(const {x,y,u,v,c,d,l,depart,fin:arrivee} of segments){
  if(!near(z,(x+u)/2,(y+v)/2,l/2+2))continue
  const n=Math.ceil(l/7.5)
  let a=x,b=y,h=ground(z,a,b)
  for(let i=1;i<=n;i++){
   const X=x+(u-x)*i/n,Y=y+(v-y)*i/n,H=ground(z,X,Y)
   if(near(z,(X+a)/2,(Y+b)/2,7)){
    const [nx,ny]=i===1?depart:[-d,c],[mx,my]=i===n?arrivee:[-d,c]
    const cote=(w,t)=>[a+nx*w,b+ny*w,h+t],fin=(w,t)=>[X+mx*w,Y+my*w,H+t]
    for(const s of signs){
     // Rail à gorge, champignon et âme en relief sur voie pavée.
     const tete=.032,q=s*(.5+tete) // 1 m entre les faces intérieures
     z.quad(cote(q-.079,.078),cote(q+.079,.078),fin(q+.079,.078),fin(q-.079,.078),iron)
     if(detail===2){
      z.quad(cote(q-tete,.09),cote(q+tete,.09),fin(q+tete,.09),fin(q-tete,.09),0xbfc4c1)
      for(const r of signs){
       const w=q+r*.079
       z.quad(cote(w,.002),cote(w,.078),fin(w,.078),fin(w,.002),shadow)
      }
     }
    }
    if(detail===2)z.bar([a,b,h+fil],[X,Y,H+fil],.023,shadow,4)
    else z.quad(cote(.05,fil),cote(-.05,fil),fin(-.05,fil),fin(.05,fil),iron)
   }
   a=X;b=Y;h=H
  }
 }
 for(const [x,y,c,d] of supports){
  if(!near(z,x,y,10))continue
  const h=ground(z,x,y),p=(u,z)=>[x-d*u,y+c*u,h+z]
  // Rue Voltaire et environs du Ralliement, suspension transversale
  // documentée sur carte postale. Ailleurs, mâts à console indicatifs.
  if(Math.hypot(x-240,y+130)<214){
   for(const s of signs)z.bar(p(0,fil),p(s*6.4,6.41),.025,iron,4)
  }else{
   const a=x-d*3.23,b=y+c*3.23,t=ground(z,a,b)
   z.bar([a,b,t-.2],p(3.23,6.61),.115,iron,6,.067)
   z.bar([a,b,t-.12],[a,b,t+.71],.205,0x354854,7,.166)
   z.bar(p(3.23,fil+.23),p(-.36,fil+.23),.061,iron,5)
   z.bar(p(3.23,6.48),p(.18,fil+.23),.035,iron,4)
   if(detail===2){
    z.bar(p(3.23,4.59),p(1.95,fil+.23),.056,iron,4)
    z.bar(p(3.23,6.48),p(3.23,6.66),.114,brass,6)
   }
  }
  z.bar(p(0,fil),p(0,fil+.24),.069,brass,5)
 }
}

// Motrice électrique à deux essieux et plateformes ouvertes, avant leurs
// fermetures dans l'entre-deux-guerres. Dimensions et livrée interprétées.
function motrice(z,x,y,a,h,id){
 const {p,box,bar,nom,detail}=repere(z,x,y,a,h)
 const rouge=0xa23e32,creme=0xffe6ad
 box(0,0,.54,7.76,1.98,.2,wood)
 box(0,0,.26,4.68,1.48,.29,shadow)
 box(0,0,.74,5.48,2.01,.92,rouge)
 box(0,0,1.65,5.47,1.97,1.18,glass)
 box(0,0,2.84,7.99,2.14,.18,creme)
 box(0,0,3.02,7.89,2.03,.095,0x856958)
 box(0,0,3.1,5.45,1.18,.19,ivory)
 // Perche oblique et galet à la hauteur du fil de contact.
 bar([.46,0,3.29],[-3.72,0,fil],.048,iron,5)
 bar([-.33,0,3.29],[.72,0,3.29],.095,shadow,5)
 for(const s of signs){
  box(3.81*s,0,.69,.14,1.95,.94,rouge)
  box(3.81*s,0,1.62,.16,2,.096,brass)
  box(3.98*s,0,.48,.28,1.39,.14,iron)
  box(0,s*1.014,.86,5.5,.034,.088,brass)
  box(0,s*1.019,1.52,5.49,.044,.19,creme)
  for(let i=0;i<6;i++)box((i-2.5)*1.06,s*.985,1.64,.095,.086,1.21,creme)
  for(const t of signs){
   box(s*3.78,t*.94,1.65,.079,.084,1.21,wood)
   if(detail){
    bar([1.51*s,t*.41,.41],[1.51*s,t*.59,.41],.333,shadow,10)
    bar([1.51*s,t*.59,.41],[1.51*s,t*.63,.41],.19,zinc,8)
    box(3.29*s,t*1.06,.36,1.03,.26,.092,iron)
   }
  }
  if(!detail)continue
  box(2.89*s,0,.63,.36,.78,.99,wood)
  bar([3.85*s,0,1.27],[3.96*s,0,1.27],.186,iron,8)
  bar([3.97*s,0,1.27],[4*s,0,1.27],.13,ivory,8)
  box(s*3.36,0,3.09,.1,1.64,.42,iron)
  nom('LIGNE '+id,s*3.43,0,3.13,-s*pi/2,1.59,.34)
  if(detail===2){
   bar([3.38*s,0,.68],[3.38*s,0,1.48],.075,iron,6)
   bar([3.38*s,0,1.49],[3.38*s,.22,1.49],.032,brass,5)
   nom('ANGERS',0,s*1.047,.99,s>0?0:pi,2.41,.5)
   for(let i=-2;i<=2;i++){
    const u=i*1.06
    box(u,s*1.021,2.61,.95,.036,.16,0x9dbabe)
    box(u,s*1.037,2.52,.98,.038,.045,wood)
   }
   for(const t of signs){
    box(s*3.57,t*.98,.73,.92,.07,.87,rouge)
    bar([s*3.1,t*.98,1.61],[s*3.94,t*.98,1.61],.035,brass,5)
   }
   box(0,s*.625,3.17,5.58,.075,.05,brass)
  }
 }
 z.bar(p(-3.72,-.06,fil-.049),p(-3.72,.06,fil-.049),.084,brass,7)
}

// Distances choisies pour montrer le matériel sur plusieurs quartiers.
// Il ne s'agit pas d'horaires, d'affectations ou d'un parc reconstitué.
const departs={'I':[2640],'I bis':[3158],II:[21],III:[1540],IV:[367],V:[11],
 VI:[16,1509],T:[2740,4830,7290],É:[982,3941,6510]}
// Position par abscisse curviligne. Les essieux donnent le cap de la caisse,
// sans saut à chaque segment. Empattement indicatif de 2 m.
function abscisse(voie,s){
 let i=0,j=voie.length-1
 while(i<j){
  const k=(i+j+1)>>1
  if(voie[k].s<=s)i=k
  else j=k-1
 }
 const e=voie[i],t=Math.min(e.l,Math.max(0,s-e.s))
 return [e.x+e.c*t,e.y+e.d*t]
}
export function motricesTemps(z,lignes,secondes=0){
 if(!lignes?.length||z.m?.layers?.trams===false)return
 const utilise=[]
 for(const {id,an,voie,l,circuit} of reseau(lignes).axes)for(const d of an===1925?[l*.18,l*.72]:departs[id]||(circuit?[l*.18,l*.63]:[l*.5])){
  const t=(Math.min(d,l)+secondes*3.2)%(circuit?l:2*l),retour=t>l,s=retour?2*l-t:t
  const [a,b]=abscisse(voie,circuit?(s+l-1)%l:s-1),[u,v]=abscisse(voie,circuit?(s+1)%l:s+1)
  const x=(a+u)/2,y=(b+v)/2
  if(!near(z,x,y,8)||utilise.some(([u,v])=>Math.hypot(x-u,y-v)<10))continue
  utilise.push([x,y])
  motrice(z,x,y,Math.atan2(v-b,u-a)+(retour?pi:0),ground(z,x,y)+.082,id)
 }
}

// Orthophotos IGN, calage local WMTS 17 autour des témoins des bourgs.
// Silhouettes des bosquets et limites des sols, sans inventaire individuel
// des arbres ou des voitures. Les points sont en mètres est/sud.
const parvisTrelaze=plan([-.46470087,47.44613867])
const parvisSylvain=plan([-.46910884,47.51954918])
const terrasseGemme=plan([-.55910082,47.42053475])
const parcPerriere=plan([-.58001058,47.50919379])
const parcLogis=plan([-.63741184,47.54264945])
const talusErigne=plan([-.5342961,47.4001358])
export function abordsBourgs(z,an){
 if(!z.level)return
 const bosquet=([x,y],sujets)=>{
  if(z.m?.layers?.trees===false||z.aerial&&z.m?.s<.65)return
  let i=0
  for(const [u,v,r] of sujets){
   const h=z.level(x+u,y+v)
   arbreBlender(z,x+u,y+v,h,2.1*r,r,++i*1.77,i%2?0x699653:0x528356)
  }
 }
 // Rubans subdivisés pour épouser le terrain même en dévers.
 const bande=([x,y],a,b,c,d,teinte)=>{
  const ligne=t=>[a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1]),b[0]+t*(d[0]-b[0]),b[1]+t*(d[1]-b[1])]
  const sol=([u,v,s,t],r)=>{
   const X=x+u+r*(s-u),Y=y+v+r*(t-v)
   return [X,Y,z.level(X,Y)+.105]
  }
  const n=Math.ceil(Math.max(Math.hypot(a[0]-c[0],a[1]-c[1]),Math.hypot(b[0]-d[0],b[1]-d[1]))/4)
  const m=Math.ceil(Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))/4)
  for(let i=0;i<n;i++){
   const l=ligne(i/n),r=ligne((i+1)/n)
   for(let j=0;j<m;j++)z.quad(sol(l,j/m),sol(l,(j+1)/m),sol(r,(j+1)/m),sol(r,j/m),teinte)
  }
 }
 // Les deux files du parvis de Saint-Pierre à Trélazé ne se prolongent
 // pas dans les parcelles agricoles au nord du chevet (photographies IGN).
 if(an>=1950&&near(z,...parvisTrelaze,75)){
  const r=an===1950?3.12:an===2010?3.72:4.19
  bande(parvisTrelaze,[-8,27],[8,27],[-8.9,63],[8.65,63],an>=2000?0xc6a28d:0xdfd5c2)
  const arbres=[]
  for(const s of [-1,1])for(let i=0;i<8;i++){
   arbres.push([s*12.23-.43,8+i*7.31,r*(.95+.1*Math.sin(i))])
  }
  bosquet(parvisTrelaze,arbres)
 }
 // Alignements et changement de densité lisibles sur les vues de
 // Saint-Sylvain. La masse de couronne est indicative par rang.
 if(an>=1950&&near(z,...parvisSylvain,57)){
  const arbres=[]
  for(const s of [-1,1])for(let i=0;i<7;i++){
   const k=i*7.37-23
   if(an===1950&&i===0)continue
   arbres.push([.63*k+.78*s*20.8,-.78*k+.63*s*20.8,an===1950?3.25:5.27])
  }
  bosquet(parvisSylvain,arbres)
 }
 // Le jardin en compartiments sur la terrasse orientale de Sainte-Gemme
 // est lisible en 2002 et en 2008. Aucun report aux états antérieurs.
 if(an>=2000&&near(z,...terrasseGemme,53)){
  const x=terrasseGemme
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const X=19+i*7+j*3.1,Y=-22-i*3.1+j*7
   bande(x,[X,Y],[X+5.52,Y-2.44],[X+2.44,Y+5.52],[X+7.96,Y+3.08],0x76985b)
  }
  bande(x,[25,-24.62],[26.02,-25.08],[31.36,-10.26],[32.38,-10.72],0xe9dabc)
  bande(x,[21.6,-16.05],[22.06,-15.03],[35.96,-22.41],[36.42,-21.39],0xe9dabc)
 }
 if(an===2010&&near(z,...parcPerriere,85)){
  // Le parc de stationnement de 2008 occupe le sud-ouest de la cour.
  bande(parcPerriere,[-40,29],[-4,10],[-21,63],[15,44],0xb3ada1)
  bosquet(parcPerriere,[[-46,24,5],[-45,33,6],[-40,40,5],[-36,48,5],[-33,56,4.7],[-28,61,5]])
 }
 if(an>=1950&&an<=1980&&near(z,...parcLogis,84)){
  // Cour et départ des allées. L'image de 1949 renseigne les dégagements
  // des deux côtés du logis, pas le revêtement précis ni les plantations.
  const k=0xe0d5bf
  bande(parcLogis,[-5,-31],[3,-27],[-23,13],[-15,17],k)
  bande(parcLogis,[13,-23],[21,-19],[-5,22],[3,26],k)
  bande(parcLogis,[-23,13],[3,26],[-25,19],[1,32],k)
  bande(parcLogis,[-25,15],[-23,19],[-63,24],[-62,28],k)
  bande(parcLogis,[15,-14],[17,-10],[69,-19],[69,-15],k)
 }
 if((an===1980||an===2000)&&near(z,...talusErigne,56)){
  // Deux franges arborées de 1992 et 2002. Le dégagement central reste libre.
  bosquet(talusErigne,[[9,20,5],[13,26,6],[9,32,5],[16,38,5],[19,31,5],
   [23,23,5],[30,18,6],[36,21,5],[43,22,4],[-28,15,4],[-35,18,5],[-43,16,5]])
 }
}

export function patrimoineTemps(z,an,lignes,secondes=0,mobiles=true){
 if(!(an>=1900&&an<=2010))return
 const code=z.code,protege=z.protege
 try{
  z.code=0
  if(z.m?.layers?.buildings!==false){
   z.protege=!!z.m?.layers?.labels
   abordsBourgs(z,an)
   if(an===1900||an===1925)mobilierPlace(z)
   if(z.F.bati)z.F.bati=z.F.bati.filter(f=>!remplace(f,an))
   for(const s of sites){
    const [x,y]=s.xy
    if(!visible(s,an)||!near(z,x,y,s.r))continue
    s.dessiner(repere(z,x,y,s.a*rad,z.level(x,y)),an)
   }
  }
  z.protege=false
  if((an===1900||an===1925)&&lignes?.length&&z.m?.layers?.trams!==false){
   voieFerree(z,lignes)
   if(mobiles)motricesTemps(z,lignes,secondes)
  }
 }finally{
  z.code=code;z.protege=protege
 }
}
