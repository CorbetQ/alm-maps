// Le chemin logiciel de la promenade est aussi employé en cas de perte du GPU.
// Contrôle des octets transmis à putImageData, alpha et arrondis compris.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {classique} from '../app/src/main/assets/atlas/projection.js'
import {eclairageNatif,preparerVoirie} from '../app/src/main/assets/atlas/voirie-native.js'

function projection(source,night){
 let rgba
 const ctx={
  createImageData:()=>({data:source.slice()}),
  putImageData:result=>{rgba=result.data}
 }
 const soft=classique({getContext:()=>ctx},true)
 const scene={m:{sky:{night}},maps:[],x:0,y:0,data:[]}
 soft.draw(scene,{x:0,y:0,z:0,a:0,pitch:0},source.length/4,1,1)
 return rgba
}
function classiqueNuit(pix,night){
 for(let k=0;k<pix.length;k+=4){
  const r=pix[k],g=pix[k+1],b=pix[k+2]
  const lamp=r>245&&g>229&&b>=164&&b<215
  pix[k]=r*(1-night)+night*(lamp?255:r*.23+5)
  pix[k+1]=g*(1-night)+night*(lamp?239:g*.32+14)
  pix[k+2]=b*(1-night)+night*(lamp?163:b*.49+32)
 }
}
function compare(a,b){
 assert.equal(a.length,b.length)
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])assert.fail('Octet '+i+' : '+a[i]+' ≠ '+b[i])
}
const source=new Uint8ClampedArray(720*450*4)
let state=88
for(let i=0;i<source.length;i++){
 state=Math.imul(1664525,state)+1013904223
 source[i]=state>>>24
}
const instants=[0,.0001,.1,.25,.5,.73,.975,1]
const reference=instants.map(night=>projection(source,night))
assert.equal(eclairageNatif(source,.5),false)
assert(await preparerVoirie(readFileSync(new URL('../app/src/main/assets/atlas/voirie.wasm',import.meta.url))))
assert.equal(eclairageNatif(source,NaN),false)
assert.equal(eclairageNatif(source,-1),false)
assert.equal(eclairageNatif(source.subarray(1),.6),false)
for(const [i,t] of instants.entries())compare(reference[i],projection(source,t))
// Traverser les 16 777 216 couleurs dont les seuils exacts des lampes.
// Une ligne de 65 536 pixels traverse deux blocs de travail de 32 768.
const ligne=new Uint8ClampedArray(65536*4)
for(let r=0;r<256;r++){
 for(let j=0;j<65536;j++){
  const i=j*4
  ligne[i]=r;ligne[i+1]=j>>8;ligne[i+2]=j&255;ligne[i+3]=(r+j)&255
 }
 const a=ligne.slice(),b=ligne.slice()
 const t=[1,.5,.125,.79][r%4]
 classiqueNuit(a,t)
 assert(eclairageNatif(b,t))
 compare(a,b)
}
for(const n of [0,1,32767,32768,32769,65535,65536,65537]){
 const a=source.slice(0,n*4),b=source.slice(0,n*4)
 classiqueNuit(a,.9375)
 assert(eclairageNatif(b,.9375))
 compare(a,b)
}
const cpu=()=>{const t=process.cpuUsage();return t.user+t.system}
const entree=source.slice()
function mesurer(fn){
 entree.set(source)
 const t=cpu()
 fn(entree,.9)
 return (cpu()-t)/1000
}
const js=[],cpp=[]
for(let i=0;i<19;i++){
 const a=mesurer(i%2?classiqueNuit:eclairageNatif)
 const b=mesurer(i%2?eclairageNatif:classiqueNuit)
 if(i>=4){js.push(i%2?a:b);cpp.push(i%2?b:a)}
}
const mediane=x=>x.sort((a,b)=>a-b)[7]
console.log({couleurs:256**3,images:instants.length,ecarts:0,medianeCpuMsJS:mediane(js),medianeCpuMsCpp:mediane(cpp)})
