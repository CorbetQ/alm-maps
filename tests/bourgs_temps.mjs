import {ouest1925} from '../app/src/main/assets/atlas/ouest-1925.js'
import {nord1925} from '../app/src/main/assets/atlas/nord-1925.js'
import {est1925} from '../app/src/main/assets/atlas/est-1925.js'
// Les identifiants sont ceux des témoins, dans l’ordre des communes du carnet.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync as unzip} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {anneeBati,chargerMillesimes} from '../app/src/main/assets/atlas/millesimes.js'
import {absentPhoto,chargerIndices} from '../app/src/main/assets/atlas/indices-temps.js'
import {plausible} from '../app/src/main/assets/atlas/voirie-temps.js'
import {terrains} from '../app/src/main/assets/atlas/terrains-temps.js'
import {remplace} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {bourgs1925,batiBourgs,bati1925} from '../app/src/main/assets/atlas/disparus-temps.js'

const lire=p=>file(new URL('../app/src/main/assets/atlas/'+p,import.meta.url))
const ancien=globalThis.fetch
try{
 globalThis.fetch=async p=>new Response(lire(p))
 await chargerMillesimes()
 await chargerIndices()
}finally{globalThis.fetch=ancien}

const vues=JSON.parse(file(new URL('sites_1925.json',import.meta.url)))
const ids=[44276833,44958427,44502822,44193022,44804215,44384214,44604258,44927800,44395273,44381994,
 44142238,21319457,44620689,44589495,44408192,44646030,44139947,44800049,44506768,44499817,
 44501526,44611992,21319967,44186976,44192768,44317516,44387691,44649195,44599224]
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
const dates=[1900,1925,1950,1965,1980,2000,2010]
const secteurs=dates.map(an=>terrains(plane,an))
const sites=bourgs1925(plane)
const modeles=[...ouest1925(plane),...est1925(plane),...nord1925(plane)]
const cas=dates.map(()=>0)
let corriges=0
for(const [i,id] of ids.entries()){
 const [code,pt]=vues[i],[x,y]=plane(pt)
 const u=Math.floor((x+U/2+cx)/U*16384),v=Math.floor((y+U/2+cy)/U*16384)
 const layer=mvt(unzip(lire('data/bati/'+u+'/'+v+'.bin'))).batiments
 const f=tileFeatures(layer,14,u,v).find(t=>t.id===id)
 assert(f&&Math.hypot(f.X-x,f.Y-y)<(code==='49007'?90:35),code+' · emprise')
 const d=anneeBati(f)
 assert.equal(batiBourgs(id,0),undefined)
 assert.equal(batiBourgs(id,1925),bati1925(id))
 for(const [j,an]of dates.entries()){
  const ordinaire=d?d<=an:plausible(f.X,f.Y,an)&&!absentPhoto(id,an)
  const verdict=batiBourgs(id,an)
  const specifique=modeles.find(s=>s.batiId===id&&s.debut<=an&&an<s.fin)
  if(specifique){
   assert.equal(an,1925)
   assert(remplace(f,an)&&Math.hypot(f.X-specifique.xy[0],f.Y-specifique.xy[1])<specifique.r)
  }
  const present=!!specifique||((verdict??ordinaire)&&!remplace(f,an)&&!secteurs[j].contient(f.X,f.Y))
  if(an!==1900||code!=='49223')assert(present,code+' · '+an)
  if(present)cas[j]++
  if(present&&!ordinaire&&an!==1925)corriges++
  const tour=sites.find(s=>s.id==='clocher-'+id)
  if(tour&&an>=tour.debut&&an<tour.fin)assert(present,code+' · tour sans nef')
 }
}
assert.deepEqual(cas,[28,29,29,29,29,29,29])
assert.deepEqual(dates.map(an=>sites.filter(s=>an>=s.debut&&an<s.fin).length),[14,20,20,20,20,17,17])
assert.equal(batiBourgs(44503342,2010),undefined)
assert.equal(batiBourgs(12252289,1900),undefined)
assert.equal(batiBourgs(44958426,1980),undefined)
console.log('203 contrôles sur 29 communes, '+cas.join('/')+' témoins visibles, '+corriges+' rétablis hors 1925.')
