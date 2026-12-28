import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {bitume,dalleRoutiere} from '../app/src/main/assets/atlas/enrobe.js'
import {roadworks} from '../app/src/main/assets/atlas/ouvrages.js'
import {preparerOuvrages,profilUtile,rive} from '../app/src/main/assets/atlas/raccords-ouvrages.js'
import {pieceLibre} from '../app/src/main/assets/atlas/carrefours-ponts.js'
const rows=JSON.parse(gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/ouvrages.bin',import.meta.url))))
preparerOuvrages(rows)
for(const extra of [{k:2},{surface:'gravel'},{surface:'paving_stones'},{rail:'tram'},{rail:'rail'}])assert(!bitume({k:4,...extra}))
const area=([x,y,z],[a,b,c],[u,v,w])=>.5*Math.hypot((b-y)*(w-z)-(c-z)*(v-y),(c-z)*(u-x)-(a-x)*(w-z),(a-x)*(v-y)-(b-y)*(u-x))
let faces=0,triangles=0,delta=0,acces=0,tabliers=0
for(const r of rows){
 if(!bitume(r)||r.doublon||r.kind!=='bridge'&&r.kind!=='apron')continue
 const line=profilUtile(r)
 if(r.kind==='bridge')tabliers++
 else acces++
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i]
  if(!pieceLibre(r,a,b))continue
  const p=rive(a,-a.w),q=rive(a,a.w),u=rive(b,b.w),v=rive(b,-b.w)
  const target=area(p,q,u)+area(u,v,p)
  let sum=0
  const z={tri(A,B,C,color,unit,X,Y,Z){
   sum+=area(A,B,C)
   assert.equal(unit,2)
   assert(color.every(Number.isFinite))
   for(const [p,uv] of [[A,X],[B,Y],[C,Z]])for(let k=0;k<2;k++){
    const t=(uv[k]-.125)*2
    assert.ok(t>=-1e-8&&t<=1+1e-8)
    const metres=p[k]-12*t
    assert.ok(Math.abs(metres-12*Math.round(metres/12))<1e-6)
   }
   triangles++
  }}
  dalleRoutiere(z,p,q,u,v,0x72879a,[.125,.125,.625,.625])
  delta=Math.max(delta,Math.abs(sum-target));faces++
 }
}
assert.ok(delta<1e-6&&faces>1000&&triangles>2*faces)
// Le changement de matériau d'un vrai pont ne déplace ni le tablier ni le terrain.
// Les modes photographique et relevés ne doivent pas recevoir de grain.
let changes=0
for(const [X,Y,angle] of [[2415,-2856,.5],[7963,2519,-.6],[3182,-4514,0],[686,-2117,.73]]){
 const W=270,H=190,T=360,s=6,ref=25,sa=Math.sin(angle),ca=Math.cos(angle)
 const works=rows.filter(r=>r.kind!=='grass'&&(r.z||r.kind==='wall')&&r.xy.some(([x,y])=>Math.hypot(x-X,y-Y)<190))
 function paint(layers){
  const m={X,Y,s,sa,ca,sp:.6,cp:.8,layers}
  const Z=new Float32Array(W*T)
  const out=roadworks({works:structuredClone(works),m,W,H,T,s,sx:W/2-(X*ca-Y*sa)*s,sy:T/2-(X*sa+Y*ca)*s,Z,src:new Uint8ClampedArray(W*T*4),ref,get:()=>ref,exag:1,hex:k=>k})
  const pix=new Uint32Array(W*H),front=new Float32Array(W*H).fill(-1e6)
  out.paint(pix,pix.slice(),front)
  return {pix,Z,front}
 }
 const a=paint({}),b=paint({textures:true})
 assert.deepEqual(a.Z,b.Z);assert.deepEqual(a.front,b.front)
 for(let i=0;i<a.pix.length;i++)if(a.pix[i]!==b.pix[i])changes++
 for(const k of ['recorded','photo'])assert.deepEqual(paint({[k]:true}),paint({[k]:true,textures:true}))
}
assert.ok(changes>500)
console.log({tabliers,acces,faces,triangles,delta,changes})
