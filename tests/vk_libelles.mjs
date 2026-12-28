import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as ref from '../app/src/main/assets/atlas/libelles-voirie.js?ref'
import * as cpp from '../app/src/main/assets/atlas/libelles-voirie.js'
assert(await cpp.preparerLibelles(await readFile('app/src/main/assets/atlas/libelles.wasm')))
let seed=1949
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const m={w:720,h:1280,s:3,screen:(x,y)=>[x,y]}
const f={stripes:Array.from({length:110},()=>({xy:[[rand()*720,rand()*1280]]}))}
const a=ref.protegerMarques(m,f),b=cpp.protegerMarques(m,f)
let n=0,calls=0
for(let k=0;k<2000;k++){
 const x=rand()*720,y=rand()*1280,angle=rand()*6.28
 const len=12+220*rand(),size=10+12*rand()
 const lines=[0,1,2].map((i)=>Array.from({length:22},(_,j)=>({
  x:x+Math.cos(angle)*(j-11)*24+i*135,y:y+Math.sin(angle)*(j-11)*24+rand()*i*4
 })))
 lines[0].splice(6,0,lines[0][5])
 const exec=(module,zones)=>{
  let seen=[]
  const value=module.placeSurAxe(m,lines,len,size,(u,v,r,l,t)=>{
   seen.push([u,v,r,l,t])
   return !module.couvreMarque(zones,u,v,r,len,size)&&Math.abs(v-640)>48
  })
  return {value,seen}
 }
 const before=exec(ref,a),after=exec(cpp,b)
 assert.deepEqual(after,before)
 calls+=before.seen.length
 if(after.value)n++
}
assert(n>300)
console.log('Placement C++ · 2 000 cas,',calls,'candidats,',n,'placements identiques')
