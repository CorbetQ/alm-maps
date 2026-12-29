import {bati1925} from './disparus-temps.js'
import {place1925} from './ralliement-1925.js'
import {reseauxTemps} from './reseaux-temps.js'
import {chargerRelief,reliefHistorique} from './relief-temps.js'
import {chargerIndices,absentPhoto} from './indices-temps.js'
import {terrains} from './terrains-temps.js'
import {solAviation} from './aviation-temps.js'
import {jardins} from './jardins.js'
import {chargerTerres,paysageRural} from './terres.js'
import {ilots} from './ilots-temps.js'
import {Atlas,Trace,plane,wgs} from './atlas.js'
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
let gauche,droite,ressources,reseau,reseau25,tons
const noop=()=>{}

// Les tracés sont dessinés dans le même repère métrique que la chaussée.
// Aux grandes échelles, rails, perches et véhicules sont de vrais maillages.
function solEpoque(lignes,an,parcelles,trains){
 const rails=new Path2D(),urbain=new Path2D(),banlieue=new Path2D(),bouts=new Path2D()
 for(const {points,id,circuit,fixe} of lignes){
  const [a,...suite]=points.map(plane)
  const famille=id==='T'||id==='É'?banlieue:urbain
  if(!circuit&&!fixe)for(const p of [a,suite[suite.length-1]]){bouts.moveTo(...p);bouts.lineTo(...p)}
  for(const chemin of [rails,famille]){
   chemin.moveTo(...a)
   for(const p of suite)chemin.lineTo(...p)
  }
 }
 return ({c,s})=>{
  parcelles.sol(c)
  solAviation(an,c,s)
  trains.sol(c,s)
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

// Objets propres à chaque côté. Le renderer peut mettre en cache les
// matériaux et les formes sans contaminer la date voisine.
function maison({xy,h,fin},i){
 const ring=xy.map(([x,y])=>({x,y}))
 ring.push({...ring[0]})
 const xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1])
 const b=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 const m2=Math.abs(xy.reduce((s,[x,y],j)=>s+x*ring[j+1].y-y*ring[j+1].x,0))*.5
 const p={n:'Indifférenciée',u:'Résidentiel',m2,h,e:Math.round(h/3.3),ilot:fin}
 return new Trace(p,[ring],b,(b[0]+b[2])/2,(b[1]+b[3])/2,2000000000+i,3)
}
function construireEpoque(an,lignes,anime){
 const parcelles=terrains(plane,an)
 const trains=reseauxTemps(an,plane)
 const sol=solEpoque(lignes,an,parcelles,trains)
 const maisons=an<1971?ilots.map(maison):[]
 return {
  an,terres:paysageRural(an),
  relief:g=>reliefHistorique(g,an),
  plan:m=>patrimoine.empreintesPlan(m,an),
  sansArbre:(x,y)=>trains.sansArbre(x,y)||parcelles.contient(x,y)||patrimoine.clairiere(x,y,an),
  ajouter([x0,y0,x1,y1],F){
   for(const f of maisons){
    const [l,t,r,b]=f.b
    if(r>=x0&&l<=x1&&b>=y0&&t<=y1)(F.bati??=[]).push(f)
   }
  },
  filtrer(F,bati){
   if(!bati){
    voirieTemps(F,an)
    trains.filtrer(F)
    parcelles.nettoyer(F)
    if(an<2000&&F.water)F.water=F.water.filter(v=>
     !(v.p.s===211&&Math.abs(v.X+147)<12&&Math.abs(v.Y-536)<12))
    // Le bassin contemporain de la place du Ralliement n'existe pas encore.
    if(an<=2010&&F.street?.plazas)F.street.plazas=F.street.plazas.filter(f=>{
     if(an<2000&&(f.uid===88773||f.uid>=88861&&f.uid<=88871||f.uid>=89486&&f.uid<=89491))return false
     if(!['fountain','planter','platform'].includes(f.type)||!f.xy?.length)return true
     const [x,y]=f.xy[0]
     return Math.hypot(x-239.67,y+131.47)>72
    })
    return
   }
   if(!F.bati)return
   F.bati=F.bati.filter(f=>{
    if(an===1925&&trains.remplace(f))return false
    if(f.p.ilot)return an<f.p.ilot
    // Le bâtiment triangulaire de la place Molière est absent avant la rénovation.
    if(f.id===44279305&&an<2000||f.id===19824700&&an<2023)return false
    if(parcelles.contient(f.X,f.Y))return false
    if(an===1925){
     const temoin=bati1925(f.id)
     if(temoin!==undefined)return temoin&&!patrimoine.remplace(f,an)
    }
    const date=anneeBati(f)
    if(date?date>an:!plausible(f.X,f.Y,an)||absentPhoto(f.id,an))return false
    return !patrimoine.remplace(f,an)
   })
  },
  detail(z,q){
   if(!z.idsTemps)z.idsTemps=new Set(z.F.bati?.map(f=>f.id))
   return z.idsTemps.has(q.bid)
  },
  sol,
  construire(z){
   trains.construire(z)
   if(!z.aerial||z.m.s>=.72)jardins(z)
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
  if(!n&&id==='gauche'&&carte.annee!=null&&(!carte.pitch||carte.hasWarned||carte.model.key===carte.model.viewKey()))montrer()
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
 const ligne=(an===1900||an===1925)&&v.tram?(v.lignes?.[an]||v.ligne||'*'):''
 const millesime=[an,ligne,v.anime].join('_')
 const changement=m.layers.millesime!==millesime
 if(changement){
  const chemins=ligne?(an===1925?reseau25:reseau).filter(l=>ligne==='*'||ligne===l.id):[]
  if(an===1925&&chemins.length)chemins.unshift(place1925[0])
  const annexes=chemins.find(l=>l.aiguilles)?.aiguilles
  if(annexes)for(const points of annexes)chemins.push({points,id:an===1925?'aiguille':'triangle',fixe:true})
  m.temps=an?construireEpoque(an,chemins,v.anime):null
  m.transit=an?{ground:(carte=m)=>m.temps?.sol(carte),hit:()=>false,paint:noop,close:noop}:null
  m.annee=an
  m.model.niveaux()
  m.model.bounds=null
  m.origin=null
  Object.assign(m.layers,{millesime,annee:an,trams:!!chemins.length||!an,contact:!an,recorded:!!an&&an<1980})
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
 const [territoire,plan,bati,teintes,lignes,lignes25]=await Promise.all([
  ...['territoire','plan/index','bati/index','regards/tons'].map(n=>json('./data/'+n+'.json')),
  json(location.hostname==='appassets.androidplatform.net'?'./tram1900.json':'../chrono/tram1900.json'),
  json(location.hostname==='appassets.androidplatform.net'?'./tram1925.json':'../chrono/tram1925.json'),
  chargerMillesimes(),chargerTerres(),chargerIndices(),chargerRelief()
 ])
 ressources={territoire,plan,bati};tons=teintes;reseau=lignes;reseau25=lignes25.map(l=>({...l,an:1925}))
 for(const e of document.querySelectorAll('[data-i]'))
  e.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(icons[e.dataset.i]||'')+'</svg>'
 gauche=nouvelle('gauche')
 promenade(gauche,{wgs,closePop:noop,tourSols:[],endCompare:noop})
 marche.addEventListener('close',()=>envoyer('retour '+wgs([gauche.X,gauche.Y]).join(' ')))
 window.vision=vision
 envoyer('pret')
}
charger().catch(erreur)
