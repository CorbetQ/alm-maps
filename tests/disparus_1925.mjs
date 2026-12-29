import {ouest1925,eglisesOuest} from '../app/src/main/assets/atlas/ouest-1925.js'
import {nord1925} from '../app/src/main/assets/atlas/nord-1925.js'
import {est1925,recouvertEst} from '../app/src/main/assets/atlas/est-1925.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {tileFeatures,plane} from '../app/src/main/assets/atlas/atlas.js'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {inside,Scene} from '../app/src/main/assets/atlas/scene.js'
import {patrimoineTemps,abordsBourgs} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {bourgs1925,bati1925,disparus} from '../app/src/main/assets/atlas/disparus-temps.js'

const lire=p=>readFileSync(new URL(p,import.meta.url))
const data=p=>lire('../app/src/main/assets/atlas/data/'+p)
const villes=JSON.parse(data('territoire.json')).cities
const temoins=JSON.parse(lire('../versions/controles/Epoques/Temoins1925.json'))
const embarque=p=>lire('../app/src/main/assets/chrono/bourgs1925/'+p)
assert.deepEqual(JSON.parse(embarque('index.json')),temoins.map(({image,...notice})=>notice))
const vues=JSON.parse(lire('sites_1925.json'))
assert.deepEqual(temoins.map(t=>t.code),vues.map(v=>v[0]))
assert.deepEqual(new Set(temoins.map(t=>t.code)),new Set(villes.map(v=>v.code)))
assert.equal(vues.length,29)
for(const [i,t] of temoins.entries()){
 const [code,xy,an]=vues[i]
 assert.equal(an,1925)
 assert.equal(embarque(code+'.webp').toString('ascii',8,12),'WEBP')
 assert(t.site&&t.legende&&/^\w+\.jpg$/.test(t.image))
 assert(/^https:\/\/(remonterletemps\.ign\.fr|data\.geopf\.fr)\//.test(t.url))
 const [x,y]=plane(xy)
 const ville=villes.find(v=>v.code===code)
 assert(ville.border.some(ring=>inside(x,y,ring.map(pt=>{const [x,y]=plane(pt);return {x,y}}))),code)
}
assert.equal(temoins.filter(t=>t.numero).length,12)
assert.equal(disparus(plane).filter(s=>s.debut<=1925&&s.fin>1925).length,11)
for(const id of [44384214,44604258,44620689,44501526,44317516])assert.equal(bati1925(id),true)
assert.equal(bati1925(44503342),undefined)

const sites=bourgs1925(plane)
const modeles=[...ouest1925(plane),...est1925(plane),...nord1925(plane)]
const tours=sites.filter(s=>s.id.startsWith('clocher-'))
assert.equal(tours.length,17)
// La tour doit rester dans sa propre nef, même quand son pied est décentré.
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
for(const {xy:[x,y],id} of tours){
 const i=Math.floor((x+U/2+cx)/U*16384),j=Math.floor((y+U/2+cy)/U*16384)
 const layer=mvt(gunzipSync(data('bati/'+i+'/'+j+'.bin'))).batiments
 const host=tileFeatures(layer,14,i,j).find(f=>f.id===Number(id.slice(8)))
 assert(host&&inside(x,y,host.lines[0]),id)
}
for(const {xy,id,debut,fin} of sites)for(const an of [0,1900,1925,1950,1965,1980,2000,2010]){
 const hote=id.startsWith('clocher-')?Number(id.slice(8)):0
 const remplace=an===1925&&(eglisesOuest.has(hote)||recouvertEst(hote,an))||an>=1900&&[44501526,44186976].includes(hote)||an>=1925&&hote===44139947
 const remplacement=remplace?modeles.find(s=>s.batiId===hote):null
 if(remplace)assert(remplacement&&Math.hypot(remplacement.xy[0]-xy[0],remplacement.xy[1]-xy[1])<remplacement.r,id)
 const [x,y]=remplacement?.xy??xy
 const z=Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:50,va:new Float32Array(810),m:{layers:{buildings:true,trams:false}},
  F:{bati:[]},code:187,protege:true,level:()=>0,
  footprint:()=>{},close:(X,Y)=>Math.hypot(X-x,Y-y)<.01
 })
 patrimoineTemps(z,an,[])
 // En 2010 seules l'aire et la lisière sont visibles à la Perrière.
 const parking=id==='cour-perriere'&&an===2010
 assert.equal(z.n>0,an>=debut&&an<fin||parking,id+' en '+an)
 if(parking){
  const n=z.n
  z.n=0;abordsBourgs(z,an);assert.equal(z.n,n)
 }
 assert.equal(z.n%27,0)
 assert(z.va.subarray(0,z.n).every(Number.isFinite))
}
console.log('29 vues et sources, 17 clochers dans leurs nefs, 11 volumes disparus et visibilité vérifiés.')

for(const [ll,dates] of [
 [[-.58001058,47.50919379],[2010]],
 [[-.63741184,47.54264945],[1950,1965,1980]],
 [[-.5342961,47.4001358],[1980,2000]]
]){
 const [x,y]=plane(ll)
 for(const an of [0,1900,1925,1950,1965,1980,2000,2010])for(const trees of [false,true]){
  const z=Object.assign(Object.create(Scene.prototype),{
   x,y,n:0,R:50,va:new Float32Array(810),m:{layers:{trees}},level:(u,v)=>.05*(u-x)+.03*(v-y),
   close:(u,v)=>Math.hypot(u-x,v-y)<.01
  })
  abordsBourgs(z,an)
  assert.equal(z.n>0,dates.includes(an)&&(trees||dates[0]!==1980))
  assert(z.va.subarray(0,z.n).every(Number.isFinite))
 }
}
for(const [ll,dates,avecSol]of [
 [[-.46470087,47.44613867],[1950,1965,1980,2000,2010],true],
 [[-.46910884,47.51954918],[1950,1965,1980,2000,2010],false],
 [[-.55910082,47.42053475],[2000,2010],true]
]){
 const [x,y]=plane(ll)
 for(const an of [0,1900,1925,1950,1965,1980,2000,2010])for(const trees of [false,true]){
  const z=Object.assign(Object.create(Scene.prototype),{
   x,y,n:0,R:50,va:new Float32Array(810),m:{layers:{trees}},level:(u,v)=>.05*(u-x)+.03*(v-y),
   close:(u,v)=>Math.hypot(u-x,v-y)<.01
  })
  abordsBourgs(z,an)
  assert.equal(z.n>0,dates.includes(an)&&(trees||avecSol))
  assert(z.va.subarray(0,z.n).every(Number.isFinite))
 }
}
