// Exerce le paquet autonome réel en simulant les seuls canaux du worker.
// Le fil principal de référence n'initialise aucun module WebAssembly.
import {runInThisContext} from 'node:vm'
import {readFileSync as file} from 'node:fs'
import assert from 'node:assert/strict'
import {Paysage} from '../app/src/main/assets/atlas/paysage.js'
const root=new URL('../app/src/main/assets/atlas/',import.meta.url)
const wasm=name=>file(new URL(name+'.wasm',root))
globalThis.self=globalThis
globalThis.location={protocol:'blob:',href:'blob:https://appassets.androidplatform.net/test'}
let response
globalThis.postMessage=data=>{response=data}
globalThis.fetch=async()=>{throw Error('Accès réseau inattendu')}
const W=128,H=116,T=124,s=3
function setup(){
 const f={id:12345,p:{u:'Résidentiel',a:1,h:5,m2:120},X:0,Y:0,
 lines:[[{x:-6,y:-5},{x:6,y:-5},{x:6,y:5},{x:-6,y:5},{x:-6,y:-5}]]}
 const mesh={floor:1,peak:9,v:new Int32Array([-60,-50,60,60,-50,60,60,50,60,-60,50,60,0,-50,90,0,50,90]),
 q:new Uint16Array([0,4,5,0,5,3,4,1,2,4,2,5])}
 // Une toiture ajustée à deux pans, un maillage à gradins et une emprise
 // sans relevé utilisent les trois voies de dessin sur la même grille.
 const translate=(x,id)=>({...f,id,X:x,lines:[f.lines[0].map(p=>({x:p.x+x,y:p.y}))]})
 const terrace=translate(14,12346),outline=translate(-14,12347)
 const surface={x:-22,y:-6,step:1,width:17,height:13,data:new Int16Array(17*13).fill(63)}
 const raw={...mesh,terrasse:true,v:mesh.v.map((v,i)=>i%3===0?v+140:v)}
 const args={furniture:[],works:[],W,H,T,s,src:new Uint8ClampedArray(W*T*4).fill(197),sx:64,sy:62,
 m:{ca:1,sa:0,cp:.8,sp:.6,s,layers:{buildings:true,smooth:true,roofs:true,shadows:true},X:0,Y:0},photo:false,
 rect:[-22,-21,22,21],feat:[f,terrace,outline],F:{},materials:false}
 return {args,update:{heights:[],gridKeys:[],surfaces:[["local",surface]],discard:[],mesh:[[f.id,mesh],[terrace.id,raw]]}}
}
const ref=setup()
const p=Object.assign(Object.create(Paysage.prototype),{heights:[],surfaces:Object.fromEntries(ref.update.surfaces),mesh:new Map(ref.update.mesh),trees:[]})
const expected=await p.raster(ref.args)
assert.equal(expected.methods[2],"surface")
assert.ok(Math.abs(expected.peaks[2]-6.3)<1e-12)
for(const id of [1,2,3])assert.ok(expected.pick.includes(id))
for(const active of [true,false]){
 runInThisContext(file(new URL('relief-autonome.js',root),'utf8'),{filename:'relief-autonome.js'})
 await onmessage({data:{amorce:{survol:active?wasm('survol'):null,finition:active?wasm('finition'):null}}})
 assert.deepEqual(response,{amorce:true,survol:active,finition:active})
 await onmessage({data:setup()})
 assert.equal(response.error,undefined,response.error)
 for(const key of ['pix','depth','pick','profiles','methods','peaks'])assert.deepEqual(response[key],expected[key])
 console.log({active,profiles:response.profiles,pixels:response.pix.length})
}
