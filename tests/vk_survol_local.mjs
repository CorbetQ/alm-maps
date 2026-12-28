// Node 22.12+. Exécuter après tests/vk_survol_capture.py ou sans argument.
// Le chronomètre Wasm inclut la copie de toutes les entrées et sorties du worker.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {projeterSurvol} from '../app/src/main/assets/atlas/survol-raster.js'
import {paquetSurvol,lireSurvol} from '../app/src/main/assets/atlas/paquet-survol.js'
import {preparerLocal} from '../app/src/main/assets/atlas/survol-local.js'

const folder=process.argv[2],runs=Number(process.argv[3]||13)
assert.ok(Number.isInteger(runs)&&runs>0)
const url=new URL('../app/src/main/assets/atlas/survol.wasm',import.meta.url)
const wasm=readFileSync(url)
assert.deepEqual(WebAssembly.Module.imports(await WebAssembly.compile(wasm)),[])
let requests=0
globalThis.fetch=async u=>{
 assert.equal(u.href,url.href)
 requests++
 return new Response(wasm)
}
const engine=await preparerLocal()
assert.equal(engine.disponible,true)
assert.equal(await preparerLocal(),engine)
assert.equal(requests,1)
globalThis.fetch=async()=>{throw Error('Indisponible')}
const blocked=await (await import('../app/src/main/assets/atlas/survol-local.js?absent')).preparerLocal()
assert.equal(blocked.disponible,false)
assert.equal(blocked.projeter(),false)

function fixture(){
 const W=43,H=37,n=W*H
 const list=[{W:2,H:2,data:new Uint8Array([33,85,155,255,255,139,112,0,180,210,204,120,67,103,170,255])}]
 const tri=(x,y,d,code,rgb,t)=>[x,y,d,x+31,y,d,x,y+29,d,rgb,code,t,0,0,1,0,0,1]
 const v=new Float32Array([
  ...tri(-6,-3,15,-1,0x236747,0),...tri(1,1,12,4,0x934567,0),
  ...tri(5,2,18,7,0xffffff,1),...tri(8,3,18.1,-1,0x684290,-.43)
 ])
 const mask=new Uint8Array(Math.ceil(n/8))
 mask[0]=255
 const sample=[{v,list},W,H,new Uint32Array(n).fill(0xff889911),new Uint32Array(n).fill(19),new Float32Array(n),1,mask]
 const bytes=paquetSurvol(...sample)
 // Une erreur en fin de scène ne doit laisser aucune écriture partielle.
 v[v.length-7]=33
 assert.equal(engine.projeter(...sample),false)
 v[v.length-7]=Math.fround(-.43)
 assert.deepEqual(paquetSurvol(...sample),bytes)
 return bytes
}

const median=v=>[...v].sort((a,b)=>a-b)[Math.floor(v.length/2)]
function measure(name,src){
 const b=src.buffer,off=src.byteOffset
 const [magic,W,H,N,T,flag,,words]=new Uint32Array(b,off,8)
 assert.equal(magic,0x31564c41);assert.equal(words*4,src.byteLength)
 const night=new Float32Array(b,off+24,1)[0]
 const n=W*H,count=n*3+(flag?Math.ceil(n/32):0)
 const v=new Float32Array(b,off+4*(8+count),N*18)
 const list=Array.from({length:T},(_,i)=>{
  const [W,H,start]=new Uint32Array(b,off+4*(8+count+N*18+i*3),3)
  return {W,H,data:new Uint8Array(b,off+start*4,W*H*4)}
 })
 const detail={v,list},pix=new Uint32Array(n),pick=new Uint32Array(n),front=new Float32Array(n)
 const mask=flag?new Uint8Array(Math.ceil(n/8)):null
 const raw=src.subarray(32,32+count*4)
 const args=[detail,W,H,pix,pick,front,night,mask]
 const js=[],local=[]
 let expected
 function draw(useLocal,i){
  lireSurvol(raw,pix,pick,front,mask)
  const t=performance.now()
  if(useLocal){
   if(!engine.projeter(...args))throw Error(name)
  }else projeterSurvol(...args)
  if(i>=0)(useLocal?local:js).push(performance.now()-t)
  if(i===-3||i===runs-1){
   const result=paquetSurvol(...args).subarray(32,32+count*4)
   if(expected)assert.equal(Buffer.compare(expected,result),0,name)
   else expected=result
  }
 }
 for(let i=-3;i<runs;i++){
  draw(i%2===0,i)
  draw(i%2!==0,i)
 }
 const info={name,W,H,triangles:N,textures:T,night,verified_bytes:count*4,js_ms:median(js),wasm_ms:median(local)}
 console.log(info)
 return {...info,js,wasm:local}
}
const data=[measure('test',fixture())]
if(folder){
 for(const file of readdirSync(folder).filter(x=>x.endsWith('.model')).sort())
  data.push(measure(file.slice(0,-6),readFileSync(join(folder,file))))
 data.push(measure('test-final',fixture()))
 writeFileSync(join(folder,'survol-local.json'),JSON.stringify({
  node:process.version,wasm_bytes:wasm.length,runs,warmup:3,scenes:data
 },null,2))
}
