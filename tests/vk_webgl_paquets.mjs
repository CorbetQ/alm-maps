import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const source=await readFile(new URL('../app/src/main/assets/atlas/paquet-pieton.js',import.meta.url))
const {morceauxScene,tailleScene,paquetImage}=await import('data:text/javascript;base64,'+source.toString('base64'))
const lectures=[]
const maps=Array.from({length:6},(_,i)=>({
 width:512,height:512,getContext:()=>({
  getImageData:(x,y,w,h)=>{
   lectures.push([i,x,y,w,h])
   return {data:new Uint8ClampedArray(w*h*4).fill(i+1)}
  }
 })
}))
const scene={m:{sky:{night:1}},x:10,y:15,innerUV:[.5,.75],placage:[.25,.25,0,1],
 lamps:[[12,15,4],[12,17,5],[11,14,8]],data:new Float32Array(54).subarray(27),
 glass:new Float32Array(27),wallVersion:2,pavingVersion:1,maps}
for(const [previous,ids,vertices] of [
 [null,[0,1,2,3,4,5],216],
 [{wallVersion:1,pavingVersion:1},[3],108],
 [{wallVersion:2,pavingVersion:0},[5],0],
 [{wallVersion:0,pavingVersion:0},[3,5],108],
 [{wallVersion:2,pavingVersion:1},[],0],
]){
 lectures.length=0
 const length=tailleScene(scene,previous)
 assert.equal(lectures.length,0)
 const parts=[...morceauxScene(scene,previous)]
 assert.equal(length,parts.reduce((s,p)=>s+p.byteLength,0))
 assert.equal(length,56+vertices+ids.length*512*512*4)
 const header=new Uint32Array(parts[0].buffer)
 assert.equal(header[0],vertices?108:0xffffffff)
 assert.equal(header[1],previous?0xffffffff:108)
 assert.deepEqual([...header.slice(2)],maps.flatMap((_,i)=>ids.includes(i)?[512,512]:[0xffffffff,0xffffffff]))
 assert.deepEqual(lectures,ids.flatMap(i=>[0,128,256,384].map(y=>[i,0,y,512,128])))
}
const camera={x:11,y:15,z:1.75,a:0,pitch:0}
const pose=new Float32Array(paquetImage(scene,camera,720,450,360,0).buffer)
assert.equal(pose.length,46)
assert.deepEqual([...pose.slice(0,11)],[720,450,1,0,1.75,1,1,0,1,0,1])
assert.deepEqual([...pose.slice(14,22)],[.5,.75,.25,.25,0,0,0,0])
assert.deepEqual([...pose.slice(22,31)],[2,0,4,1,-1,8,2,2,5])
assert.equal(pose[31],1000)
scene.dynamic=new Float32Array(27).fill(3)
assert.equal(paquetImage(scene,camera,720,450,360,0).byteLength,184+108)
console.log('Paquets Vulkan complets et différentiels, caméra, lampes et animation vérifiés.')

// Murs recalculés après l'arrêt de la caméra. Le paquet conserve les
// positions, même si les indices commencent au milieu de la géométrie.
const N=1800
const positions=new Float32Array(54*N+27).map((_,i)=>i/8)
const fonds=positions.slice()
const indices=Array.from({length:N},(_,i)=>27+54*i)
const justeAvant={wallVersion:7,pavingVersion:1}
const proche={data:positions,dirtyUV:indices,wallVersion:8,pavingVersion:1,maps:[]}
for(const i of indices){
 for(let j=0;j<6;j++){
  const p=i+j*9+3
  positions.set([1,.5,.75,.25,.125,4],p)
 }
}
const parts=[...morceauxScene(proche,justeAvant)]
const size=tailleScene(proche,justeAvant)
assert.equal(size,56+148*N)
assert.equal(size,parts.reduce((s,p)=>s+p.byteLength,0))
assert.equal(new Uint32Array(parts[0].buffer)[0],0x80000000+148*N)
assert.ok(parts.length>2)
let compte=0
for(const piece of parts.slice(1)){
 assert.ok(piece.byteLength<=256*1024)
 const offsets=new Uint32Array(piece.buffer)
 const values=new Float32Array(piece.buffer)
 for(let p=0;p<offsets.length;){
  const first=offsets[p++]
  assert.equal(first,indices[compte++])
  for(let j=0;j<6;j++){
   fonds.set(values.subarray(p,p+6),first+9*j+3)
   p+=6
  }
 }
}
assert.equal(compte,N)
assert.deepEqual(fonds,positions)
assert.equal(tailleScene({...proche,dirtyUV:[]},justeAvant),56)
for(const bad of [[-27],[1],[54*N],[27,27],[27,54],[81,27],undefined]){
 assert.equal(tailleScene({...proche,dirtyUV:bad},justeAvant),56+positions.byteLength)
}
assert.equal(tailleScene(proche,{...justeAvant,wallVersion:6}),56+positions.byteLength)
console.log('Retouches sur 1 800 pans, contrôle de chaque flottant et repli pour une révision manquante vérifiés.')
