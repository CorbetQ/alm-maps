// Orthophotos et BDNB ont des unités d'observation différentes. On compte
// ici les objets de la couche des bâtiments de l'atlas (un id une fois).
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync as unzip} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {anneeBati,chargerMillesimes} from '../app/src/main/assets/atlas/millesimes.js'
import {plausible} from '../app/src/main/assets/atlas/voirie-temps.js'
import {remplace} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {absentPhoto,chargerIndices} from '../app/src/main/assets/atlas/indices-temps.js'
import {bati1925} from '../app/src/main/assets/atlas/disparus-temps.js'
import {reseauxTemps} from '../app/src/main/assets/atlas/reseaux-temps.js'
import {terrains} from '../app/src/main/assets/atlas/terrains-temps.js'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {ilots} from '../app/src/main/assets/atlas/ilots-temps.js'
import {volumeEstime} from '../app/src/main/assets/atlas/volumes.js'

const lire=p=>file(new URL('../app/src/main/assets/atlas/'+p,import.meta.url))
const ancien=globalThis.fetch
try{
 globalThis.fetch=async p=>new Response(lire(p))
 await chargerMillesimes()
 await chargerIndices()
}finally{globalThis.fetch=ancien}

const detail=process.argv.includes('--1925')
const annees=detail?[1900,1925,1950]:[1900,1950,1965,1980,2000,2010]
const gares=detail?reseauxTemps(1925,plane):null
const secteurs=annees.map(an=>terrains(plane,an))
const insee=new Map(unzip(file(new URL('../docs/saint-aubin/controle/inventaire.csv.gz',import.meta.url)))
 .toString().trim().split(/\r?\n/).slice(1).map(l=>{
  const [id,commune]=l.split(';')
  return [+id,commune]
 }))
const communes=new Map(JSON.parse(lire('data/territoire.json')).cities.map(({code,name})=>
 [code,{nom:name,n:0,dates:0,compte:annees.map(()=>[0,0])}]))
assert.equal(communes.size,29)
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
const deja=new Set()
for(const tuile of JSON.parse(lire('data/bati/index.json'))){
 const [x,y]=tuile.split('/').map(Number)
 const couche=mvt(unzip(lire('data/bati/'+tuile+'.bin'))).batiments
 const taille=U/2**14,ouest=x*taille-U/2-cx,nord=y*taille-U/2-cy
 for(let i=0;i<couche.length;i++){
  const bati=couche.feature(i),id=bati.id||i
  assert(!deja.has(id))
  deja.add(id)
  const commune=communes.get(insee.get(id))
  assert(commune, 'Code INSEE manquant, bâtiment '+id)
  const pas=taille/bati.extent
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const ring of bati.loadGeometry())for(const p of ring){
   l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)
  }
  const X=ouest+(l+r)*pas/2,Y=nord+(t+b)*pas/2
  const f={id,X,Y},date=anneeBati(f)
  commune.n++
  if(date)commune.dates++
  for(const [j,an] of annees.entries()){
   if(an===1925&&gares.remplace(f))continue
   const document=an===1925?bati1925(id):undefined
   if(document!==undefined?!document:date?date>an:!plausible(X,Y,an)||absentPhoto(id,an))continue
   if(secteurs[j].contient(X,Y))continue
   if(remplace(f,an)||id===44279305&&an<2000||id===19824700)continue
   commune.compte[j][date&&date<=an?0:1]++
  }
 }
}
assert.equal(deja.size,165383)
assert.equal(ilots.length,147)
for(const {xy,h} of ilots){
 const ring=xy.map(([x,y])=>({x,y}))
 ring.push(ring[0])
 const toit=volumeEstime({p:{ilot:1971,h},lines:[ring]})
 if(xy.length!==4)continue
 assert.equal(toit.v.length,18)
 assert.equal(toit.q.length,18)
 assert(toit.v.every(Number.isFinite)&&toit.q.every(i=>i<6))
 assert(toit.peak>h&&toit.peak<=h+3.9)
}
const ligne=(code,nom,n,dates,compte)=>[code,nom,n,dates,...compte.flat()].join(';')
console.log(['insee','commune','atlas','dates',...annees.flatMap(a=>[a+'_dates',a+'_estimes'])].join(';'))
for(const [code,{nom,n,dates,compte}] of communes){
 assert(n>=dates&&dates>0)
 for(const [d,e] of compte)assert(d>0&&d<=dates&&e>=0&&e<=n-dates,nom)
 console.log(ligne(code,nom,n,dates,compte))
}
