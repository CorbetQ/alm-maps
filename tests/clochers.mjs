import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {readMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {clocher} from '../app/src/main/assets/atlas/clochers.js'
import {nef} from '../app/src/main/assets/atlas/nefs.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'

const b=gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/mns/8159/5731.bin',import.meta.url)))
const f={id:44499817,p:{n:'Eglise',h:11.6}}
const source=readMeshes(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)).get(f.id)
const original=source.v.slice()
assert.ok(nef(f,source))
assert.equal(clocher({}, {id:123},source,0,58),source)
const futur={...source,v:original.slice()}
futur.v[194]+=1
assert.equal(clocher({},f,futur,0,58),futur)
const stats=[]
for(const [aerial,s,ref] of [[false,0,57.4],[true,1.3,20],[true,3,44],[true,10,57.4]]){
 const z=new Formes(),faces=[]
 z.aerial=aerial
 z.m={s}
 z.tri=(a,b,c,k)=>{
  assert.ok([...a,...b,...c,...k].every(Number.isFinite))
  const [u,v,w]=b.map((t,i)=>t-a[i]),[x,y,h]=c.map((t,i)=>t-a[i])
  assert.ok(Math.hypot(v*h-w*y,w*x-u*h,u*y-v*x)>1e-6)
  faces.push([a,b,c])
 }
 const mesh=clocher(z,f,source,source.floor-ref,ref)
 assert.equal(mesh.q,source.q)
 assert.deepEqual(source.v,original)
 let n=0
 for(let i=0;i<original.length;i+=3){
  assert.equal(mesh.v[i],original[i])
  assert.equal(mesh.v[i+1],original[i+1])
  if(mesh.v[i+2]===original[i+2])continue
  n++
  assert.ok(mesh.v[i+2]>685&&mesh.v[i+2]<=735)
  assert.ok((mesh.v[i]/10+11624.7)*.731+(mesh.v[i+1]/10-1179.1)*.683<5)
 }
 assert.ok(n>30&&n<50)
 const apex=faces.flat().sort((a,b)=>b[2]-a[2])[0]
 assert.deepEqual(apex,[-11624.7,1179.1,source.peak-ref])
 assert.equal(faces.filter(face=>face.includes(apex)).length,8)
 stats.push({aerial,s,n,triangles:faces.length})
}
assert.ok(stats[1].triangles<stats[2].triangles&&stats[2].triangles<stats[3].triangles)
assert.equal(stats[0].triangles,stats[3].triangles)
console.log(stats)
