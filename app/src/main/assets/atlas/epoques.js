import {Atlas,plane,wgs} from './atlas.js'
import {promenade} from './marche.js'
import icons from './icons/index.js'
import {chargerMillesimes,anneeBati} from './millesimes.js'
import {voirieTemps,plausible} from './voirie-temps.js'
import * as patrimoine from './patrimoine-temps.js'

const el=id=>document.getElementById(id)
const marche=el('walk'),message=el('messageTemps')
const envoyer=s=>window.Voyage?.message(s)
const montrer=()=>{
 if(!message.hidden){message.hidden=true;envoyer('ok')}
}
function erreur(e){
 console.error(e?.stack||e)
 message.textContent='Ville indisponible. Relancez le chargement.'
 message.hidden=false
 envoyer('erreur')
}

const echelle=2**24/(40075016.6856*Math.cos(47.47*Math.PI/180))
let gauche,droite,ressources,reseau,tons
const noop=()=>{}

// Les tracés sont dessinés dans le même repère métrique que la chaussée.
// Aux grandes échelles, rails, perches et véhicules sont de vrais maillages.
function solTram(lignes){
 const rails=new Path2D(),urbain=new Path2D(),banlieue=new Path2D(),bouts=new Path2D()
 for(const {points,id} of lignes){
  const [a,...suite]=points.map(plane)
  const famille=id==='T'||id==='É'?banlieue:urbain
  for(const p of [a,suite[suite.length-1]]){bouts.moveTo(...p);bouts.lineTo(...p)}
  for(const chemin of [rails,famille]){
   chemin.moveTo(...a)
   for(const p of suite)chemin.lineTo(...p)
  }
 }
 return ({c,s})=>{
  if(!lignes.length)return
  c.save()
  c.lineJoin=c.lineCap='round'
  const trait=(w,t,p=rails)=>{c.lineWidth=w;c.strokeStyle=t;c.stroke(p)}
  if(s<1.1){
   trait(4/s,'#fff6df');trait(2.2/s,'#943d2c',urbain);trait(2.2/s,'#125c84',banlieue)
   trait(8/s,'#233c41',bouts);trait(4/s,'#fff7dd',bouts)
  }
  else{trait(1.47,'#ad9c84');trait(1.14,'#413733');trait(.86,'#c7bca9')}
  c.restore()
 }
}

function construireEpoque(an,lignes,anime){
 const sol=solTram(lignes)
 return {
  an,
  filtrer(F,bati){
   if(!bati){voirieTemps(F,an);return}
   if(!F.bati)return
   F.bati=F.bati.filter(f=>{
    const date=anneeBati(f)
    if(date?date>an:!plausible(f.X,f.Y,an))return false
    return !patrimoine.remplace(f,an)
   })
  },
  detail(z,q){
   if(!z.idsTemps)z.idsTemps=new Set(z.F.bati?.map(f=>f.id))
   return z.idsTemps.has(q.bid)
  },
  sol,
  construire(z){
   const pieton=anime&&lignes.length&&!z.aerial
   patrimoine.patrimoineTemps(z,an,lignes,0,!pieton)
   if(pieton){
    const mobile=Object.create(z)
    mobile.va=new Float32Array(81000)
    const debut=performance.now()
    z.motrices=()=>{
     mobile.n=0
     patrimoine.motricesTemps(mobile,lignes,(performance.now()-debut)/1000)
     z.dynamic=mobile.va.subarray(0,mobile.n)
    }
    z.motrices()
   }
  }
 }
}

function nouvelle(id){
 const carte=new Atlas(el(id),ressources,n=>{
  if(!n&&id==='gauche'&&carte.annee!=null)montrer()
  return []
 },noop,s=>console.warn(s))
 carte.chronologie=true
 carte.tones=tons
 carte.saison='ete'
 carte.layers.pins=false
 carte.layers.photo=false
 carte.reduceMotion=true
 return carte
}

function cadrer(m,an,v){
 const ligne=an===1900&&v.tram?(v.ligne||'*'):''
 const millesime=[an,ligne,v.anime].join('_')
 const changement=m.layers.millesime!==millesime
 if(changement){
  const chemins=ligne?reseau.filter(l=>ligne==='*'||ligne===l.id):[]
  m.temps=an?construireEpoque(an,chemins,v.anime):null
  m.transit=chemins.length?{ground:(carte=m)=>m.temps?.sol(carte),hit:()=>false,paint:noop,close:noop}:null
  m.annee=an
  Object.assign(m.layers,{millesime,trams:!!chemins.length||!an,contact:!an,recorded:!!an&&an<1980})
  m.tileVersion++
  m.reliefCache=m.planCache=m.gestureBase=m.model.key=null
 }
 const cle=[v.lon,v.lat,v.angle,v.volume,v.zoom].join('/')
 if(!changement&&cle===m.cadreTemps)return
 m.cadreTemps=cle
 const instant=performance.now()
 m.moving=!changement&&instant-m.dernierGeste<95
 m.dernierGeste=instant
 m.anim++
 ;[m.X,m.Y]=plane([v.lon,v.lat])
 m.angle=v.angle
 m.pitch=v.volume?Math.acos(.62):0
 m.s=echelle*2**(v.zoom-16)
 clearTimeout(m.stopTimer)
 if(m.moving)m.stopTimer=setTimeout(()=>{m.moving=false;m.redraw()},100)
 m.redraw()
}

function vision(v){
 try{
  if(marche.open){
   if(!v.rue)el('w-back').click()
   return
  }
  cadrer(gauche,v.an,v)
  if(v.rue){
   el('anneeRue').textContent=v.an?'Angers Loire · '+v.an:'Angers Loire · Aujourd’hui'
   gauche.rueMobile()
   return
  }
  const autre=el('droite')
  if(v.autre>=0){
   const reprendre=autre.hidden
   autre.hidden=false
   if(!droite)droite=nouvelle('droite')
   if(reprendre){droite.resize();droite.cadreTemps=null}
   autre.style.clipPath='inset(0 0 0 '+(100*v.part)+'%)'
   cadrer(droite,v.autre,v)
  }else autre.hidden=true
 }catch(e){erreur(e)}
}
async function charger(){
 const json=async path=>{
  const r=await fetch(path)
  if(!r.ok)throw Error(path+' '+r.status)
  return r.json()
 }
 const [territoire,plan,bati,teintes,lignes]=await Promise.all([
  ...['territoire','plan/index','bati/index','regards/tons'].map(n=>json('./data/'+n+'.json')),
  json(location.hostname==='appassets.androidplatform.net'?'./tram1900.json':'../chrono/tram1900.json'),
  chargerMillesimes()
 ])
 ressources={territoire,plan,bati};tons=teintes;reseau=lignes
 for(const e of document.querySelectorAll('[data-i]'))
  e.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(icons[e.dataset.i]||'')+'</svg>'
 gauche=nouvelle('gauche')
 promenade(gauche,{wgs,closePop:noop,tourSols:[],endCompare:noop})
 marche.addEventListener('close',()=>envoyer('retour '+wgs([gauche.X,gauche.Y]).join(' ')))
 window.vision=vision
 envoyer('pret')
}
charger().catch(erreur)
