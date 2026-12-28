// Exercer, sur une capture réelle du Ralliement, les révisions d'UV qui
// arrivent après le premier affichage des façades. Aucune écriture dans l'atlas.
import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {morceauxScene,tailleScene} from '../app/src/main/assets/atlas/paquet-pieton.js'
const [, ,root,target]=process.argv
const raw=fs.readFileSync(join(root,'scene.bin'))
const header=new Uint32Array(raw.buffer,raw.byteOffset,14)
const data=new Float32Array(raw.buffer,raw.byteOffset+56,header[0]/4)
const indices=[]
for(let i=0;i<data.length-53;i+=27){
 if(data[i+8]===4&&data[i+35]===4){
  indices.push(i)
  for(let j=0;j<6;j++){
   data[i+9*j+3]=.1
   data[i+9*j+6]=1-data[i+9*j+6]
  }
  i+=27
 }
}
let offset=56+header[0]+header[1]
const maps=Array.from({length:6},(_,i)=>{
 const width=header[i*2+2],height=header[i*2+3],start=offset
 offset+=width*height*4
 return {width,height,getContext:()=>({getImageData:(x,y,w,h)=>({data:raw.subarray(start+y*w*4,start+(y+h)*w*4)})})}
})
const scene={data,maps,dirtyUV:indices,pavingVersion:0,wallVersion:2}
const previous={pavingVersion:0,wallVersion:1}
const partial=Buffer.concat([...morceauxScene(scene,previous)])
const total=tailleScene(scene,previous)
assert.equal(partial.length,total)
assert.ok(indices.length)
const full=tailleScene(scene,{...previous,wallVersion:0})
assert.ok(total<full)
fs.writeFileSync(join(target,'partial.bin'),partial)
fs.writeFileSync(join(target,'mesh.bin'),new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
console.log(JSON.stringify({pans:indices.length,partiel_octets:total,geometrie_et_texture_octets:full}))
