import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {remplace,patrimoineTemps,empreintesPlan} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {nord1925} from '../app/src/main/assets/atlas/nord-1925.js'

const sites=nord1925(plane)
assert.equal(sites.length,16)
assert.equal(new Set(sites.map(s=>s.id)).size,16)
const vues=JSON.parse(readFileSync(new URL('sites_1925.json',import.meta.url)))
const nord=['49048','49055','49129','49130','49135','49200','49214','49339','49377']
const proches=new Set(),masques=[],centres=new Map()
for(const {id,xy:[x,y],r,debut,fin,batiId} of sites){
 assert(x&&y&&Number.isFinite(x+y+r)&&r>0,id)
 assert.deepEqual([debut,fin],[1925,1926])
 const commun=vues.filter(([code])=>nord.includes(code)).filter(([,p])=>{
  const [u,v]=plane(p)
  return Math.hypot(u-x,v-y)<155
 })
 assert.equal(commun.length,1,id)
 proches.add(commun[0][0])
 centres.set([x,y].join(),[x,y])
 if(batiId){
  masques.push(batiId)
  for(const an of [0,1900,1925,1950,1965,1980,2000,2010]){
   assert.equal(remplace({X:x,Y:y,id:batiId},an),an===1925,id+' en '+an)
  }
  assert.equal(remplace({X:x,Y:y,id:-1},1925),false,id)
 }
}
assert.deepEqual(proches,new Set(nord))
assert.deepEqual(masques.sort((a,b)=>a-b),[21319457,44142561,44381993,44599224,44927800])

// Les deux décors de la cour de la Thibaudière partagent le même point.
for(const [x,y] of centres.values()){
 let traces=0
 const point=(u,v)=>{assert(Number.isFinite(u+v));traces++}
 const noop=()=>{}
 const c={save:noop,restore:noop,beginPath:noop,fill:noop,closePath:noop,stroke:noop,moveTo:point,lineTo:point}
 empreintesPlan({s:4,w:96,h:96,X:x,Y:y,c,layers:{buildings:true}},1925)
 if(sites.some(s=>s.batiId&&s.xy[0]===x&&s.xy[1]===y))assert(traces>=3)
 for(const s of [0,.5,1.3,4]){
  const visible=(X,Y)=>Math.hypot(X-x,Y-y)<.01
  const z=Object.assign(Object.create(Scene.prototype),{
   x,y,n:0,R:50,va:new Float32Array(810),aerial:s>0,
   m:{s,layers:{buildings:true,trams:false,trees:s!==.5,relief:s!==1.3},exaggeration:1.15},
   F:{bati:[]},code:187,protege:true,level:()=>0,origin:30,
   footprint:noop,close:visible,inView:visible
  })
  patrimoineTemps(z,1925,[])
  assert(z.n>0,[x,y,s].join())
  assert.equal(z.n%27,0)
  assert(z.va.subarray(0,z.n).every(Number.isFinite))
  assert.equal(z.code,187)
  assert(z.protege)
  z.n=0
  z.m.layers.buildings=false
  patrimoineTemps(z,1925,[])
  assert.equal(z.n,0)
 }
}
console.log('Nord 1925 · 9 communes, 16 éléments, 5 substitutions datées, plan, survol et promenade vérifiés.')
