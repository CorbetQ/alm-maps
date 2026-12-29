// Géométrie produite par le moteur, puis comparaison des socles aux polygones
// du bâti actuel. Un bon recouvrement ne prouve pas l'état historique du bien.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync as unzip} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
import {ouest1925,eglisesOuest} from '../app/src/main/assets/atlas/ouest-1925.js'
import {patrimoineTemps,remplace} from '../app/src/main/assets/atlas/patrimoine-temps.js'

const sites=ouest1925(plane)
const ids=[44139947,44506768,44499817,44501526,44192768,44192948]
assert.deepEqual(sites.map(s=>s.batiId),ids)
assert.deepEqual(eglisesOuest,new Set(ids.slice(0,5)))

function batiment(s){
 const [lon,lat]=ouest1925(p=>p).find(t=>t.id===s.id).xy
 const u=Math.floor((180+lon)/360*16384)
 const v=Math.floor((1-Math.asinh(Math.tan(Math.PI*lat/180))/Math.PI)*8192)
 const tuile=new URL('../app/src/main/assets/atlas/data/bati/'+u+'/'+v+'.bin',import.meta.url)
 const f=tileFeatures(mvt(unzip(file(tuile))).batiments,14,u,v).find(t=>t.id===s.batiId)
 assert(f&&Math.hypot(f.X-s.xy[0],f.Y-s.xy[1])<3.5,s.id+' · recalage')
 return f
}
function dedans(x,y,r){
 let dans=false
 for(let j=r.length-1,i=0;i<r.length;j=i++){
  const [a,b]=r[j],[c,d]=r[i]
  if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))dans=!dans
 }
 return dans
}
function rapport(f,polygones){
 const r=f.lines[0].map(p=>[p.x,p.y])
 let intersection=0,union=0
 for(let i=-120;i<=120;i++)for(let j=-120;j<=120;j++){
  const x=f.X+i*.25,y=f.Y+j*.25
  const p=dedans(x,y,r),q=polygones.some(r=>dedans(x,y,r))
  if(p&&q)intersection++
  if(p||q)union++
 }
 return intersection/union
}
function sonde(s,f,taille,rayon=.1,texture=false){
 const z=new Formes(),[X,Y]=s.xy
 const proche=(x,y)=>Math.hypot(X-x,Y-y)<rayon
 const socles=[]
 const textures=new Set()
 if(texture)z.page={piece(cle,w,h,dessine){
  assert(w>0&&h>0)
  const valides=(...p)=>assert(p.every(Number.isFinite))
  const vide=()=>{}
  dessine({fillRect:valides,moveTo:valides,lineTo:valides,beginPath:vide,stroke:vide},w,h)
  textures.add(cle)
  return [1.01,.01,1.99,.99]
 }}
 let n=0,sommet=0
 Object.assign(z,{F:{bati:[f]},m:{s:taille,layers:{buildings:true}},aerial:!!taille,
  ca:1,sa:0,R:50,level:()=>0,inView:proche,close:proche,
  footprint:r=>socles.push(r),
  tri(a,b,c){
   n++
   for(const p of [a,b,c]){
    assert(p.every(Number.isFinite)&&Math.hypot(p[0]-X,p[1]-Y)<s.r,s.id+' · hors emprise')
    sommet=Math.max(p[2],sommet)
   }
   const [u,v,w]=b.map((b,i)=>b-a[i]),[x,y,h]=c.map((c,i)=>c-a[i])
   assert(Math.hypot(v*h-w*y,w*x-u*h,u*y-v*x)>1e-8,s.id+' · face dégénérée')
  }
 })
 patrimoineTemps(z,1925)
 assert.equal(z.F.bati.length,0)
 assert(socles.length&&n>30&&n<7000,s.id+' · géométrie')
 return {n,sommet,socles,textures}
}
const h=[27.9,24.94,28.14,21.85,31.25,13.43]
for(const [i,s] of sites.entries()){
 const f=batiment(s)
 for(const an of [0,1900,1925,1950,1965,1980,2000,2010]){
  assert.equal(an>=s.debut&&an<s.fin,an===1925)
  assert.equal(remplace(f,an),an===1925||an>=1900&&[44501526,44192768].includes(s.batiId)||an>=1925&&s.batiId===44139947,s.id+' · remplacement '+an)
 }
 const [loin,moyen,pres,rue]=[.5,2,7,0].map(t=>sonde(s,f,t))
 for(const vue of [moyen,pres,rue])assert.deepEqual(vue.socles,loin.socles)
 assert(pres.n>loin.n&&rue.n>=pres.n)
 assert(Math.abs(loin.sommet-h[i])<.05,s.id+' · faîte')
 // Les quatre tours génériques sont décalées de 2,8 à 17,9 m du centre.
 // Élargir le champ ne doit en ajouter aucune à la maquette de 1925.
 const elargi=sonde(s,f,7,24,true)
 assert.deepEqual(elargi,sonde(s,f,7,.1,true),s.id+' · ancienne tour en double')
 if(i<5)assert(elargi.textures.has('temps:ardoise-ouest'))
 if(i===4)assert(elargi.textures.has('temps:appareil-savennieres'))
 const taux=rapport(f,pres.socles)
 console.log(s.id,(100*taux).toFixed(1)+' %',loin.n,moyen.n,pres.n,rue.n)
 assert(taux>.91,s.id+' · accord du socle')
}
