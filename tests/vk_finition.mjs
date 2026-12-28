// Node 22.12+, avec le dossier des .result de vk_survol_capture.py en argument facultatif.
// Grilles d’ombre synthétiques, profondeurs capturées. Médianes JS et Wasm en ms, copies incluses.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {preparerFinition,ombresRapides,profondeurRapide,contoursRapides} from '../app/src/main/assets/atlas/finition.js'
const wasm=readFileSync(new URL('../app/src/main/assets/atlas/finition.wasm',import.meta.url))
assert.equal(await preparerFinition(new Uint8Array(0)),false)
assert.equal(profondeurRapide(new Float32Array(2),new Int16Array(2),1),false)
assert.equal(ombresRapides(new Float32Array(2),new Float32Array(2),1,2,1),false)
assert.deepEqual(WebAssembly.Module.imports(await WebAssembly.compile(wasm)),[])
assert.ok(await preparerFinition(wasm))
for(const w of [1,2,3,13,824,8192]){
 const n=w*177,z=Float32Array.from({length:n},(_,i)=>Math.sin(i)*1000)
 const p=Float32Array.from(z,x=>x+5),ref=p.slice()
 for(let i=0;i<n;i++)ref[i]=Math.max(z[i],ref[i]-200,i>=w&&i%w?ref[i-w-1]-.83:-999)
 assert.ok(ombresRapides(p,z,w,177,.83))
 assert.equal(Buffer.compare(Buffer.from(ref.buffer),Buffer.from(p.buffer)),0)
}
const exotic=new Float32Array([0,-1.125,7.625,.125,1e9,-1e30,NaN,Infinity,-Infinity,23.875,3.125,-4.375])
const exact=Int16Array.from(exotic,x=>Math.round((x-3.5)*4)),target=new Int16Array(exotic.length)
assert.ok(profondeurRapide(exotic,target,7))
assert.deepEqual(target,exact)

const median=arr=>arr.sort((a,b)=>a-b)[arr.length>>1]
function compare(name,ref,accel,src,dst,reps=21){
 const A=dst.slice(), B=dst.slice(), j=[],w=[]
 for(let i=-5;i<reps;i++)for(let r=0;r<2;r++){
  const mode=(i+r)&1,buf=mode?A:B
  buf.set(src)
  const t=performance.now()
  if(mode)ref(buf)
  else if(!accel(buf))throw Error('refus')
  if(i>=0)(mode?j:w).push(performance.now()-t)
 }
 assert.equal(Buffer.compare(Buffer.from(A.buffer),Buffer.from(B.buffer)),0,name)
 console.log(name,median(j),median(w))
}
function contour(w,h,src,d,fade,reps){
 const n=w*h
 const pix=src?new Uint32Array(src.buffer,src.byteOffset,n):Uint32Array.from({length:n},(_,i)=>Math.imul(i,672318997))
 const ids=src?new Uint32Array(src.buffer,src.byteOffset+n*4,n):Uint32Array.from({length:n},(_,i)=>i%87<41?i/23|0:0)
 const original=ids.slice()
 compare('contours '+n+' (d='+d+')',p=>{
  for(let y=d;y<h-d;y++){
   for(let i=y*w+d,end=y*w+w-d;i<end;i++){
    const code=ids[i]
    if(!code)continue
    if(ids[i-d]!==code||ids[i+d]!==code||ids[i-d*w]!==code||ids[i+d*w]!==code){
     const c=p[i],a=1-fade
     p[i]=0xff000000|(((c>>16)&255)*a+fade*75)<<16|(((c>>8)&255)*a+fade*51)<<8|((c&255)*a+fade*36)
    }
   }
  }
 },p=>contoursRapides(p,ids,w,h,d,fade),pix,pix,reps)
 assert.deepEqual(ids,original)
}
for(const w of [1,3,7,23,127,8192])contour(w,47,null,2,.08,1)
function run(w,h,src){
 const n=w*h,z=Float32Array.from({length:n},(_,i)=>Math.sin(i)*43),s=Float32Array.from(z,(v,i)=>i%73?0:v+220)
 contour(w,h,src,1,.431,15)
 contour(w,h,src,2,.54,15)
 const drop=0.641
 compare('ombres '+n,p=>{for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++)p[k]=Math.max(z[k],p[k]-200,y&&x?p[k-w-1]-drop:-999)},p=>ombresRapides(p,z,w,h,drop),s,s)
 const f=src?new Float32Array(src.buffer,src.byteOffset+8*n,n):z
 const depth=new Int16Array(n)
 compare('profondeur '+n,p=>{for(let i=0;i<n;i++)p[i]=Math.round((f[i]-h*.5)*4)},p=>profondeurRapide(f,p,h),depth,depth)

}
run(901,1421)
if(process.argv[2])for(const stem of ['quai','chateau','nuit','ice']){
 console.log(stem)
 const path=process.argv[2]+'/'+stem
 const {W,H}=JSON.parse(readFileSync(path+'.json'))
 run(W,H,readFileSync(path+'.result'))
}
