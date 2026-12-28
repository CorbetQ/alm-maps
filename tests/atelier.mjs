import {architecture} from '../app/src/main/assets/atlas/atelier.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
import assert from 'node:assert/strict'
for(const [x,y,id] of [[460,-1124,17961197],[2660,-1915,44299079],[130,-759,19824755],[540,-1034,21066878]]){
 for(const aerial of [false,true])for(const selected of [id,null]){
  const other={id:123}, z=Object.assign(new Formes(),{x,y,R:148,range:260,aerial,m:{s:2.5,selected,layers:{buildings:true}},
   F:{bati:[{id},other]},codes:new Map([[id,42]]),level:()=>1,inView:(a,b,r)=>Math.hypot(a-x,b-y)<160+r,
   close:(a,b,r)=>Math.hypot(a-x,b-y)<r,ca:.8,sa:.6})
  let count=0
  z.tri=()=>{if(!aerial||z.code===42)count++}
  architecture(z)
  assert(count>350)
  assert.deepEqual(z.F.bati,[other])
  z.m.layers.buildings=false
  z.F.bati.push({id})
  architecture(z)
  assert.equal(z.F.bati.length,2)
 }
}
console.log("Quatre sites conservés en sélection, deux caméras, sans double emprise.")

// Les contours vus au niveau du trottoir préservent les vides. Les centres des
// tours et des deux ailes sont occupés. Les deux patios et la voûte restent libres.
const {inside}=await import('../app/src/main/assets/atlas/scene.js')
const footprints=[]
for(const [x,y] of [[460,-1124],[2660,-1915],[130,-759]]){
 const z=Object.assign(new Formes(),{x,y,R:160,m:{layers:{buildings:true}},F:{bati:[]},
  close:(a,b,r)=>Math.hypot(a-x,b-y)<r,level:()=>1,tri:()=>{},
  footprint:(...rings)=>footprints.push(rings.map(r=>r.map(([x,y])=>({x,y}))))})
 architecture(z)
}
const inBuilding=(x,y)=>footprints.some(rings=>rings.reduce((hit,r)=>inside(x,y,r)!==hit,false))
for(const p of [[460,-1124],[130,-770],[2610,-1912],[2667,-1820]])assert(inBuilding(...p))
const world=(u,v)=>[540+u*Math.cos(.54)-v*Math.sin(.54),-1034+u*Math.sin(.54)+v*Math.cos(.54)]
for(const p of [[-25,-16],[-22,36],[23,-40]])assert(inBuilding(...world(...p)))
for(const p of [[-30,0],[4.28,-4.04],[12.51,26.06]])assert(!inBuilding(...world(...p)))
console.log("Passage et patios ouverts, socles reconnus.")

import {readFileSync} from 'node:fs'
const presets=readFileSync(new URL('../app/src/main/assets/atlas/marche.js',import.meta.url),'utf8')
const views=Array.from(presets.matchAll(/\['aubin-([a-z0-9]+)','[^']+',(-?\d+),(-?\d+),/g))
assert.equal(views.length,4)
for(const [,id,x,y] of views)assert(!inBuilding(+x,+y),id+' doit démarrer dehors')
