import {readMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {gunzipSync} from 'node:zlib'
import {readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data='app/src/main/assets/atlas/data'
const bilan=JSON.parse(readFileSync('docs/bellebeille/toits.json'))
let total=0,plateaux=0,triangles=0
for(const dir of ['toits','mns']){
 const origin=data+'/'+dir
 for(const file of readdirSync(origin,{recursive:true}).filter(x=>x.endsWith('.bin'))){
  const raw=gunzipSync(readFileSync(origin+'/'+file))
  const meshes=readMeshes(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
  total+=meshes.size
  for(const [id,m] of meshes){
   assert(m.peak>0&&Number.isFinite(m.floor))
   if(!m.terrasse)continue
   plateaux++
   triangles+=m.q.length/3
   assert(bilan.terrasses.find(f=>f.id===id))
   const {v,q}=m
   for(let j=0;j<q.length;j+=3){
    const a=3*q[j],b=3*q[j+1],c=3*q[j+2]
    assert.notEqual((v[b]-v[a])*(v[c+1]-v[a+1])-(v[b+1]-v[a+1])*(v[c]-v[a]),0)
    assert.equal(v[a+2],v[b+2]);assert.equal(v[b+2],v[c+2])
   }
  }
 }
}
assert.deepEqual([total,plateaux,triangles],[bilan.lus,bilan.plateaux,bilan.apres])
console.log({total,plateaux,triangles})
import {pans} from '../app/src/main/assets/atlas/facades-blender.js'
import {frontons} from '../app/src/main/assets/atlas/frontons.js'
const stats=JSON.parse(readFileSync('docs/bellebeille/pans.json'))
let count=0
for(const aerial of [true,false]){
 for(const id of Object.keys(pans)){
  let nb=0
  frontons({aerial,inView:()=>true,close:()=>true,page:{piece:()=>null},tri(a,b,c,k){
   assert([...a,...b,...c,k].every(Number.isFinite))
   assert(k>=0&&k<=0xffffff)
   nb++
  }},Number(id),0)
  assert.equal(nb,stats.filter(s=>s[0]===Number(id)).reduce((a,r)=>a+r[3],0));count+=nb
 }
}
console.log('Pans vérifiés dans les deux vues',stats.length,count/2)
