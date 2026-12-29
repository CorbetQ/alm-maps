import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {maquettes,remplaceParMaquette,patrimoineActuel} from '../app/src/main/assets/atlas/patrimoine-durable.js'
import {patrimoineTemps} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {edificesReleves} from '../app/src/main/assets/atlas/edifices-releves.js'
import {bosquets} from '../app/src/main/assets/atlas/abords-releves.js'

const lire=p=>readFileSync(new URL('../app/src/main/assets/atlas/data/'+p,import.meta.url))
const visites=JSON.parse(lire('visites.json'))
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
function batiment(id,x,y){
 const i=Math.floor((x+U/2-R*.555*rad)/U*16384)
 const j=Math.floor((y+U/2-R*Math.asinh(Math.tan(47.47*rad)))/U*16384)
 const layer=mvt(gunzipSync(lire('bati/'+i+'/'+j+'.bin'))).batiments
 const f=tileFeatures(layer,14,i,j).find(row=>row.id===id)
 assert(f,'Identifiant BD TOPO manquant '+id)
 return f
}
function scene(x,y,bati,s,selected){
 const visible=(X,Y)=>Math.hypot(X-x,Y-y)<.3
 const socles=[]
 return Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:120,va:new Float32Array(810),aerial:s>0,code:27,protege:true,
  m:{selected,s,layers:{buildings:true,trams:false,trees:true,relief:true},exaggeration:1.15},
  F:{bati:[...bati,{id:-1}]},level:()=>0,z:()=>0,origin:30,
  codes:new Map(bati.map((f,i)=>[f.id,i+1])),close:visible,inView:visible,
  footprint:ring=>socles.push(ring),socles
 })
}
const fini=z=>{
 assert(z.n>0&&z.n%27===0)
 assert(z.va.subarray(0,z.n).every(Number.isFinite))
 assert.equal(z.code,27)
 assert(z.socles.flat(2).every(Number.isFinite))
}
let n=0
for(const site of maquettes){
 if(site.debut!==1900&&!site.actuel)continue
 const [x,y]=site.xy
 for(const an of [1900,1925,1950,1965,1980,2000,2010,0]){
  if(!an&&!site.actuel||an&&(an<site.debut||an>=site.fin))continue
  const bati=site.batiId?[{id:site.batiId,X:x,Y:y}]:[]
  if(bati.length)assert(remplaceParMaquette(site.batiId,an),site.id)
  for(const s of [0,2.1,5]){
   const z=scene(x,y,bati,s,site.batiId)
   if(an)patrimoineTemps(z,an,[])
   else patrimoineActuel(z)
   fini(z);assert.deepEqual(z.F.bati.map(f=>f.id),[-1])
   n++
  }
 }
}
assert(!remplaceParMaquette(44187854,1900))
assert(!remplaceParMaquette(44187854,0))
for(const num of [175,176,180,181,199,201,215,222,223,137]){
 const {lon,lat,bid}=visites[num-1],[x,y]=plane([lon,lat])
 const ids=[bid,...({176:[3742335],181:[44263940],215:[3742162]}[num]||[])]
 const initial=ids.map(id=>[44932910,44933814,17961634,44290764].includes(id)?batiment(id,x,y):{id})
 for(const s of [0,.82,2.4,6.1]){
  const z=scene(x,y,initial,s,ids.at(-1))
  z.close=z.inView=(X,Y)=>Math.hypot(X-x,Y-y)<3
  z.m.temps={an:1950};edificesReleves(z);assert.equal(z.n,0)
  z.m.temps=null;z.m.layers.buildings=false;edificesReleves(z);assert.equal(z.n,0)
  z.m.layers.buildings=true
  if(s>2)z.page={piece:(_key,w,h)=>{assert(Number.isFinite(w+h)&&w>0&&h>0);return [.002,.002,.998,.998]}}
  edificesReleves(z)
  fini(z)
  const ajout=[137,223].includes(num)
  assert.deepEqual(z.F.bati.map(f=>f.id),ajout?[bid,-1]:[-1],num+' · emprise parasite')
  if(!ajout)assert(z.socles.length>0)
  n++
 }
}
for(const [, [l,t,r,b],,,trees]of bosquets){
 assert(trees.length>0)
 for(const [x,y,h,w]of trees)assert(x>l&&x<r&&y>t&&y<b&&w>0&&h>w)
}
console.log(n+' projections finies, substitutions sans doublon et '+bosquets.length+' emprises boisées contrôlées.')
