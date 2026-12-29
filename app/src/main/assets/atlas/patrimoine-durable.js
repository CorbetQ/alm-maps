// Les notices de 1925 documentent des maquettes. Les durées ci-dessous
// portent uniquement sur les volumes permanents recoupés lors de l'audit.
// Le mobilier, les plantations et les aménagements spécifiques restent datés.
import {nefsRelevees,toursIndependantes} from './nefs-relevees.js'
import {bourgs1925} from './bourgs-1925.js'
import {nord1925} from './nord-1925.js'
import {est1925} from './est-1925.js'
import {ouest1925} from './ouest-1925.js'
import {color} from './formes.js'

const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),merc=y=>Math.asinh(Math.tan(y*rad))
const plan=([x,y])=>[R*(x+.555)*rad,R*(merc(47.47)-merc(y))]
const iron=0x304855,slate=0x465b73,zinc=0x80939d
const lod=z=>!z.aerial||z.m?.s>=3?2:z.m?.s>=1.15?1:0

export function repere(z,X,Y,A,H){
 const co=Math.cos(A),si=Math.sin(A),detail=lod(z)
 const p=(u,v,h=0)=>[X+u*co-v*si,Y+u*si+v*co,H+h]
 const box=(u,v,h,l,d,t,k,a=0)=>z.box(...p(u,v,h),l,d,t,k,A+a)
 const quad=(k,a,b,c,d,uv)=>z.quad(p(...a),p(...b),p(...c),p(...d),k,uv)
 const bar=(a,b,r,k,n=5)=>z.bar(p(...a),p(...b),r,k,n)
 const socle=ring=>z.footprint?.(ring.map(([x,y])=>p(x,y)))
 // L'orientation des UV suit la face. Les couleurs de repli restent lisibles
 // quand le budget des textures est atteint ou que les textures sont coupées.
 function plaque(x,y,h,a,w,height,k,uv){
  const u=Math.cos(a)*w*.5,v=Math.sin(a)*w*.5
  quad(uv?[1,1,1]:k,[x-u,y-v,h],[x+u,y+v,h],[x+u,y+v,h+height],[x-u,y-v,h+height],uv)
 }
 function nom(text,x,y,h,a,w,height){
  if(detail<2)return
  const uv=z.page?.piece('temps:'+text,384,56,(c,W,H)=>{
   c.fillStyle='#213f49';c.fillRect(0,0,W,H)
   c.strokeStyle='#d5bc8b';c.lineWidth=2;c.strokeRect(3,3,W-6,H-6)
   c.font='bold 34px serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle='#fff0ce';c.fillText(text,W/2,H/2,W-16)
  })
  if(uv)plaque(x,y,h,a,w,height,iron,uv)
 }
 // Pavillons à quatre versants et nefs à deux pans avec pignons fermés.
 function toit(u,v,h,l,d,rise,k=slate,hip=true){
  const e=l*.5,f=d*.5,g=hip?Math.max(.22,e-Math.min(e*.48,f*.88)):e
  const a=p(u-e,v-f,h),b=p(u+e,v-f,h),c=p(u+e,v+f,h),d0=p(u-e,v+f,h)
  const l0=p(u-g,v,h+rise),r0=p(u+g,v,h+rise)
  z.quad(a,b,r0,l0,color(k,.86));z.quad(d0,c,r0,l0,color(k,1.15))
  z.tri(a,d0,l0,color(k,.73));z.tri(b,c,r0,color(k,1.02))
  if(detail){
   z.bar(l0,r0,.105,zinc,4)
   if(hip&&detail===2)for(const t of [a,b,c,d0])z.bar(t,t===a||t===d0?l0:r0,.06,zinc,4)
  }
 }
 return {z,p,box,bar,quad,socle,nom,plaque,toit,detail}
}

// AP67L05065, AP67L05073 et AP12R054072 encadrent la cour de la
// Thibaudière. La quatrième aile est déjà comprise dans la couche courante.
// PA00109231, AP12R053247, AP65V01659 et les séries IGN documentent le
// donjon ouvert, la chapelle de Montriou, le pont et les emprises conservées.
const permanents=new Set([
 'nord-donjon','nord-thibaudiere','nord-montriou','nord-pont',
 'nord-ecouflant','nord-villeveque','est-sarrigne','ouest-savennieres','ouest-saint-clement',
 'est-foudon','est-mathurin','ouest-saint-martin'
])
const historiques=new Set([
 'nord-cavalerie','nord-ecurie','nord-grange',
 // Le gestionnaire atteste l'occupation ancienne du domaine. L'état exact
 // des deux ailes de Briançon avant la vue 1926 reste une interpolation.
 'est-briancon','est-dagueniere'
])
export const maquettes=[...nord1925(plan),...est1925(plan),...ouest1925(plan)].map(s=>{
 // La vue de 2011 documente la flèche actuelle de Saint-Lambert.
 if(s.id==='ouest-saint-lambert')return {...s,actuel:true}
 const actuel=permanents.has(s.id)
 if(!actuel&&!historiques.has(s.id))return s
 return {...s,actuel,debut:s.id==='ouest-saint-clement'?1925:1900,fin:2011}
})
// Plessis-Bourré, vues AP65V01662 et AP65V01659. L’état intermédiaire
// d’après-guerre reste à établir. Conserver le repère initial de 1925.
maquettes.push({...maquettes.find(s=>s.id==='nord-couronnement'),
 id:'nord-couronnement-1965',debut:1965,fin:2011,actuel:true})
maquettes.push(...nefsRelevees(plan))
const actuelles=maquettes.filter(s=>s.actuel||s.id==='nord-soulaire')
// Les nefs d'Écouflant et de Villevêque ont une tour indépendante.
// À Érigné le tambour percé est restitué sur le volume existant.
actuelles.push(...bourgs1925(plan).filter(s=>
 s.id.startsWith('clocher-')&&toursIndependantes.has(Number(s.id.slice(8)))))
const parId=new Map(maquettes.filter(s=>s.batiId).map(s=>[s.batiId,s]))
export function remplaceParMaquette(id,an){
 const s=parId.get(id)
 return !!s&&(an===0?!!s.actuel:an>=s.debut&&an<s.fin)
}

export function patrimoineActuel(z){
 if(z.m.temps||z.m.layers?.buildings===false)return
 const ancien=z.code
 const retirer=new Set()
 for(const s of actuelles){
  const [x,y]=s.xy
  if(z.aerial?!z.inView(x,y,s.r,46):!z.close(x,y,z.R+s.r+8))continue
  if(s.batiId){
   retirer.add(s.batiId)
  }
  z.code=s.batiId&&z.codes?.get(s.batiId)||0
  s.dessiner(repere(z,x,y,s.a*rad,z.level(x,y)),0)
 }
 if(retirer.size&&z.F.bati)z.F.bati=z.F.bati.filter(f=>!retirer.has(f.id))
 z.code=ancien
}
