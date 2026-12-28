import assert from 'node:assert/strict'
const MiB=1024**2
let data=[],refuse=false
globalThis.AtlasGPU={postMessage(b){
 const [op,id,len,offset]=new Uint32Array(b,0,4)
 assert.ok(id&&op===4&&b.byteLength<=MiB+16)
 data.push([len,offset,b.byteLength-16])
 queueMicrotask(()=>this.onmessage({data:refuse?'erreur':offset+b.byteLength-16===len?new ArrayBuffer(16):'suite'}))
}}
const {calcul,pose,mesures}=await import('../app/src/main/assets/atlas/vulkan.js')
const {imageDroite}=await import('../app/src/main/assets/atlas/vulkan-pieton.js')
const a=pose(15,9,38,12,{a:1,b:2,c:3,d:4,e:5,f:6})
assert.deepEqual([...new Uint32Array(a.buffer,0,4)],[15,9,38,12])
assert.deepEqual([...new Float32Array(a.buffer,16,8)],[1,3,5,0,2,4,6,0])
const total=2*MiB+48
const jobs=[calcul(4,[a,new Uint8Array(total-64)],total),calcul(4,[a],64)]
const results=await Promise.all(jobs)
assert.deepEqual(data,[[total,0,MiB],[total,MiB,MiB],[total,2*MiB,48],[64,0,64]])
assert.equal(results[1].length,16)
assert.equal(mesures[4].length,2)
assert.deepEqual([...imageDroite(new Uint8Array([0,8,64,128,255,255,255,255]))],[0,16,128,128,255,255,255,255])
await assert.rejects(calcul(4,[a],68))
await assert.rejects(calcul(4,[a],64,()=>false))
refuse=true
await assert.rejects(calcul(4,[a],64))
refuse=false
assert.equal((await calcul(4,[a],64)).length,16)
console.log('Passerelle binaire, reprise, transparence, matrices et annulation vérifiées.')
