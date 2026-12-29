import {reseauxTemps} from '../app/src/main/assets/atlas/reseaux-temps.js'
import {bati1925} from '../app/src/main/assets/atlas/disparus-temps.js'
import {place1925} from "../app/src/main/assets/atlas/ralliement-1925.js"
// Exécuter avec node tests/couloirs_tram.mjs. Atlas embarqué, pas de requête distante.
import assert from 'node:assert/strict'
import {readFileSync as lire} from 'node:fs'
import {gunzipSync as extraire} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {ilots} from '../app/src/main/assets/atlas/ilots-temps.js'
import {terrains} from '../app/src/main/assets/atlas/terrains-temps.js'
import {plausible} from '../app/src/main/assets/atlas/voirie-temps.js'
import {chargerMillesimes,anneeBati} from '../app/src/main/assets/atlas/millesimes.js'
import {chargerIndices,absentPhoto} from '../app/src/main/assets/atlas/indices-temps.js'
import {remplace,patrimoineTemps} from '../app/src/main/assets/atlas/patrimoine-temps.js'
const asset=p=>lire(new URL('../app/src/main/assets/atlas/'+p,import.meta.url))
const an=process.argv.includes('--1925')?1925:1900
const tram=JSON.parse(asset('../chrono/tram'+an+'.json'))
const projection=t=>t.map(v=>({id:v.id,xy:v.points.map(plane)}))
const pistes=projection(tram)
const initiales=an===1900?projection(JSON.parse(lire(new URL('../outils/chrono/noeuds1900.json',import.meta.url)))):[]
if(an===1900){
 assert.deepEqual(pistes.map(p=>p.id),['I','I bis','II','III','IV','V','VI','T','É'])
 assert.deepEqual(initiales.map(p=>p.id),pistes.map(p=>p.id))
}else{
 assert.deepEqual(pistes.map(p=>p.id),['I','IV','V','T','É'])
 const aiguilles=tram.find(l=>l.aiguilles).aiguilles
 pistes.push(...projection([place1925[0],...aiguilles.map((points,i)=>({points,id:'aiguille-'+i}))]))
}
for(const {xy}of pistes)assert(xy.length>2&&xy.every(p=>p.every(Number.isFinite)))
const sauf=globalThis.fetch
try{
 globalThis.fetch=async p=>new Response(asset(p))
 await Promise.all([chargerMillesimes(),chargerIndices()])
}finally{globalThis.fetch=sauf}
const parcelles=terrains(plane,an)
const trains=an===1925?reseauxTemps(an,plane):null
const rues=new Map()
function cases(l,t,r,b,fn){
 for(let a=Math.floor(l/80);a<=Math.floor(r/80);a++)
  for(let c=Math.floor(t/80);c<=Math.floor(b/80);c++)fn(a+c*2000)
}
// Les cases sont données en mètres. Même sélection de bâtiments pour le
// tracé antérieur et pour sa correction. La marge de 5 m couvre les nez.
for(const {xy}of [...pistes,...initiales,...projection(place1925)])for(let i=1;i<xy.length;i++){
 const [x,y]=xy[i-1],[u,v]=xy[i]
 cases(Math.min(x,u)-5,Math.min(y,v)-5,Math.max(x,u)+5,Math.max(y,v)+5,k=>rues.set(k,[]))
}
let total=0
function ajouter(id,anneaux){
 const coords=anneaux.flat(),xx=coords.map(p=>p[0]),yy=coords.map(p=>p[1])
 const bati={id,anneaux}
 total++
 cases(Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy),k=>rues.get(k)?.push(bati))
}
// Filtrage du bâti des tuiles de zoom 14 conforme à construireEpoque
// (epoques.js). Chaque îlot de substitution et empreinte d’un site
// patrimonial est ensuite ajouté sans consulter les couches modernes.
for(const t of JSON.parse(asset('data/bati/index.json'))){
 const [x,y]=t.split('/').map(Number)
 const couche=mvt(extraire(asset('data/bati/'+t+'.bin'))).batiments
 for(const f of tileFeatures(couche,14,x,y)){
  const [l,h,r,b]=f.b
  let proche=false
  cases(l,h,r,b,k=>{if(rues.has(k))proche=true})
  if(!proche)continue
  if(f.id===44279305||f.id===19824700||parcelles.contient(f.X,f.Y))continue
  if(an===1925){
   if(trains.remplace?.(f))continue
   const temoin=bati1925(f.id)
   if(temoin!==undefined){
    if(temoin&&!remplace(f,an))ajouter(f.id,f.lines.map(ring=>ring.map(p=>[p.x,p.y])))
    continue
   }
  }
  const date=anneeBati(f)
  if(date?date>an:!plausible(f.X,f.Y,an)||absentPhoto(f.id,an))continue
  if(!remplace(f,an))ajouter(f.id,f.lines.map(ring=>ring.map(p=>[p.x,p.y])))
 }
}
const nbMVT=total
for(const [i,t]of ilots.entries())if(an<t.fin)ajouter(2000000000+i,[t.xy])
const avantPatrimoine=total
const scene=Object.assign(Object.create(Scene.prototype),{
 n:0,x:0,y:0,R:30000,va:new Float32Array(1800),m:{layers:{buildings:true,trams:false}},
 F:{},z:()=>0,level:()=>0,footprint(ring){ajouter('patrimoine-'+total,[ring])}
})
patrimoineTemps(scene,an,[])
assert(nbMVT>1000&&total>avantPatrimoine,'Contrôler le chargement du bâti historique')
console.log('Empreintes examinées',nbMVT,'MVT,',avantPatrimoine-nbMVT,'îlots,',total-avantPatrimoine,'patrimoniales')
function croise(a,b,c,d){
 const u=b[0]-a[0],v=b[1]-a[1],x=d[0]-c[0],y=d[1]-c[1],det=u*y-v*x
 if(Math.abs(det)<1e-10)return null
 const l=c[0]-a[0],h=c[1]-a[1]
 const t=(l*y-h*x)/det,s=(l*v-h*u)/det
 if(t>=0&&t<=1&&s>=0&&s<=1)return t
 return null
}
function dedans(x,y,anneaux){
 let hit=false
 for(const r of anneaux)for(let i=0,j=r.length-1;i<r.length;j=i++){
  const [u,v]=r[i],[a,b]=r[j]
  if(v>y!==b>y&&x<u+(y-v)*(a-u)/(b-v))hit=!hit
 }
 return hit
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const point=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
function collisions(a,b){
 const vus=new Set(),zones=[]
 cases(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),k=>{
  for(const f of rues.get(k)){
   if(vus.has(f))continue
   vus.add(f)
   const t=[0,1]
   for(const r of f.anneaux)for(let i=0,j=r.length-1;i<r.length;j=i++){
    const u=croise(a,b,r[j],r[i])
    if(u!==null)t.push(u)
   }
   t.sort((a,b)=>a-b)
   for(let j=1;j<t.length;j++){
    const m=point(a,b,(t[j-1]+t[j])/2)
    if((t[j]-t[j-1])*dist(a,b)>.005&&dedans(...m,f.anneaux))
     zones.push([f.id,(t[j]-t[j-1])*dist(a,b),m])
   }
  }
 })
 return zones
}
// La motrice dessinée dans patrimoine-temps.js avance en restant tangente à
// chaque segment. Contrôler un rectangle glissé en continu sur ce segment,
// jusqu'au nez, à la toiture ou aux marchepieds. Les extrémités ne sont pas
// tronquées dans les courbes. Un anneau intérieur vide reste traversable.
const volumes=[
 [0,.579,'rail'],[3.995,1.07,'toiture'],[4.12,.695,'tampon'],
 [3.805,1.19,'marchepied']
]
function couloir(a,b){
 const vus=new Set(),zones=[]
 const l=dist(a,b),ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l
 const repere=([x,y])=>[(x-a[0])*ux+(y-a[1])*uy,(y-a[1])*ux-(x-a[0])*uy]
 // Intersection d'une arête avec le rectangle ouvert. Les intervalles le
 // long de l'arête sont d'abord limités sur l'axe, puis en largeur.
 function contact([s,t],[x,y],long,lar){
  let lo=0,hi=1
  for(const [u,v,min,max]of [[s,x,-long,l+long],[t,y,-lar,lar]]){
   if(Math.max(u,v)<=min||Math.min(u,v)>=max)return null
   if(Math.abs(v-u)<1e-10)continue
   const c=(min-u)/(v-u),d=(max-u)/(v-u)
   lo=Math.max(lo,Math.min(c,d))
   hi=Math.min(hi,Math.max(c,d))
   if(hi<=lo)return null
  }
  return point(a,b,Math.max(0,Math.min(1,(s+(x-s)*(.5*(lo+hi)))/l)))
 }
 cases(Math.min(a[0],b[0])-5,Math.min(a[1],b[1])-5,Math.max(a[0],b[0])+5,Math.max(a[1],b[1])+5,k=>{
  for(const f of rues.get(k)||[]){
   if(vus.has(f))continue
   vus.add(f)
   if(dedans(...a,f.anneaux)){zones.push([f.id,'rail',a]);continue}
   const anneaux=f.anneaux.map(r=>r.map(repere))
   boucle:for(const [long,lar,type]of volumes){
    for(const r of anneaux)for(let i=0,j=r.length-1;i<r.length;j=i++){
     const q=contact(r[j],r[i],long,lar)
     if(q){zones.push([f.id,type,q]);break boucle}
    }
   }
  }
 })
 return zones
}

// Des tronçons peuvent être communs à deux lignes. Un aller-retour sur
// une même ligne, en revanche, doit être signalé, même si les sommets ne
// sont pas placés à la même distance sur les deux traversées.
function retour(a,b,c,d){
 if(croise(a,b,c,d)!==null)return true
 const u=b[0]-a[0],v=b[1]-a[1]
 const axe=p=>(p[0]-a[0])*u+(p[1]-a[1])*v
 const normal=p=>(p[0]-a[0])*v-(p[1]-a[1])*u
 return Math.abs(normal(c))<1e-8&&Math.abs(normal(d))<1e-8&&
  Math.max(axe(c),axe(d))>=0&&Math.min(axe(c),axe(d))<=u*u+v*v
}
const cap=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
const degres=x=>Math.atan2(Math.sin(x),Math.cos(x))*180/Math.PI
const controle=(lignes,detail)=>{
 const fautes=[]
 const immeubles=new Set(),franchis=new Set(),aretes=new Set()
 let total=0,longueur=0,plusFort=0,minRayon=Infinity,ruptures=0,croisements=0,zigzags=0,marcheArriere=0
 for(const {id,xy}of lignes){
  let angle=0,precedent=0,l=0,interne=0
  for(let i=0;i<xy.length-1;i++){
   const a=xy[i],b=xy[i+1],taille=dist(a,b)
   if(taille<.01){fautes.push([id,i,'tronçon de moins de 1 cm']);continue}
   l+=taille
   const cle=[a.join(','),b.join(',')].sort().join('/')
   aretes.add(cle)
   if(i){
    const c=xy[i-1]
    const variation=degres(cap(a,b)-cap(c,a))
    angle=Math.max(angle,Math.abs(variation))
    if(Math.abs(variation)>4){
     ruptures++
     fautes.push([id,i,'changement de direction supérieur à 4°',variation.toFixed(2),a])
    }
    if(Math.abs(variation)>90)marcheArriere++
    if(variation*precedent<0&&Math.min(Math.abs(variation),Math.abs(precedent))>4&&dist(a,c)<20)zigzags++
    precedent=variation
    const sinus=Math.sin(Math.abs(variation)*Math.PI/180)
    if(sinus>1e-7)minRayon=Math.min(minRayon,dist(c,b)/(2*sinus))
   }
   for(let j=0;j<i-1;j++){
    if(id==="tour"&&i===xy.length-2&&j===0)continue
    if(retour(a,b,xy[j],xy[j+1])){
     croisements++
     fautes.push([id,i,'recoupe le tronçon',j])
    }
   }
   for(const [f,d,m]of collisions(a,b)){
    interne+=d
    franchis.add(f)
    fautes.push([id,i,'axe dans une emprise',f,d.toFixed(3),m])
   }
   for(const [f,type,m]of couloir(a,b)){
    immeubles.add(f)
    fautes.push([id,i,'dégagement insuffisant',type,f,m])
   }
  }
  total+=interne
  longueur+=l
  plusFort=Math.max(plusFort,angle)
  if(detail)console.log(id,xy.length-1,'tronçons',l.toFixed(1),'m, angle max.',angle.toFixed(2),'°, axe dans le bâti',interne.toFixed(2),'m')
 }
 console.log(lignes.length,'itinéraires',longueur.toFixed(1),'m cumulés,',aretes.size,'tronçons distincts')
 console.log('Changement de direction maximal',plusFort.toFixed(2),'°,',ruptures,'au-delà de 4°,',marcheArriere,'au-delà de 90°,',zigzags,'zigzags,',croisements,'recoupements')
 console.log('Rayon circonscrit minimal estimé',minRayon.toFixed(2),'m')
 console.log(total.toFixed(2),'m cumulés dans',franchis.size,'emprises,',immeubles.size,'emprises en conflit avec le gabarit')
 if(detail||process.argv.includes('--detail'))for(const erreur of fautes)console.error(...erreur)
 return fautes
}
// Vérifier les prédicats, notamment les trous des cours et retours colinéaires.
assert(retour([0,0],[4,0],[3,0],[2,0]))
assert(retour([0,0],[4,0],[2,1],[2,-1]))
assert(!retour([0,0],[4,0],[5,0],[6,0]))
assert(Math.abs(degres(-358*Math.PI/180)-2)<1e-8)
const cour=[[[0,0],[8,0],[8,8],[0,8]],[[3,3],[5,3],[5,5],[3,5]]]
assert(dedans(1,1,cour)&&!dedans(4,4,cour))
if(initiales.length){
 console.log('Avant correction, nœuds de référence')
 controle(initiales,false)
}
console.log('Carte embarquée',an)
const erreurs=controle(pistes,true)
assert.equal(erreurs.length,0,'Conflits avec les bâtiments, ruptures ou recoupements sur les lignes du tramway de '+an)
if(an===1900){
// Ne pas inclure les aiguilles dans le kilométrage commercial des parcours.
const triangles=tram.find(l=>l.id==='VI').aiguilles
assert.equal(triangles.length,2)
assert.deepEqual(triangles[1][1],triangles[0].at(-2))
assert.deepEqual(controle(projection(triangles.map((points,i)=>({points,id:'triangle-'+i}))),true),[])
const [boucle,...branches]=place1925
assert.equal(boucle.circuit,true)
assert(branches.every(q=>q.fixe))
const anneau=boucle.points
assert.deepEqual(anneau[0],anneau.at(-1))
const sens=anneau.map(plane)
assert(Math.abs(degres(cap(sens[0],sens[1])-cap(sens.at(-2),sens[0])))<4)
const abscisse=sens.slice(1).reduce((s,p,i)=>s+dist(p,sens[i]),0)
assert(abscisse>190&&abscisse<230)
const reseau=new Set(anneau.map(p=>p.join(',')))
for(const branche of branches){
 assert(branche.points.some(p=>reseau.has(p.join(','))),branche.id+' sans raccord')
 for(const p of branche.points)reseau.add(p.join(','))
}
const p1925=projection(place1925)
const erreurs25=controle(p1925,false)
for(const e of erreurs25)console.log(JSON.stringify(e))
assert.equal(erreurs25.length,0,'Voies de 1925 au Ralliement')
}
