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
