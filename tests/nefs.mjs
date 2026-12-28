import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {indexMns} from '../app/src/main/assets/atlas/controle-mns.js'
import {readMeshes} from '../app/src/main/assets/atlas/maillages.js'
const root='app/src/main/assets/atlas/'
const load=f=>gunzipSync(file(root+f))
const bytes=f=>{const b=load(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const index=k=>JSON.parse(file(root+'data/'+k+'/index.json'))
const edit=indexMns(bytes('hauteurs-mns.bin')),fine=new Map()
for(const key of index('toits'))for(const [id,m]of readMeshes(bytes('data/toits/'+key+'.bin'),edit))fine.set(id,m)
const insee=new Map(gunzipSync(file('docs/saint-aubin/controle/inventaire.csv.gz')).toString().trim().split(/\r?\n/).slice(1).map(l=>{
 const [id,city]=l.split(';');return [+id,city]
}))
let total=0,fermes=0,aretes=0,triangles=0,exceptions=0
const photos=new Set(Object.values(JSON.parse(file(root+"data/textures/textures.json"))).map(t=>t.building))
const secteurs=new Set(),retenus=[]
import {nef,pignons} from "../app/src/main/assets/atlas/nefs.js"
for(const key of index('mns'))for(const [id,m]of readMeshes(bytes('data/mns/'+key+'.bin'),edit))fine.set(id,m)
assert.equal(fine.size,157628)
for(const key of index('bati')){
 const tile=mvt(load('data/bati/'+key+'.bin')).batiments
 for(let j=0;j<tile.length;j++){
  const item=tile.feature(j),p=item.properties,id=item.id,mesh=fine.get(id)
  if(!['Eglise','Chapelle'].includes(p.n))continue
  total++
  const before=mesh&&mesh.v.slice(),r=nef({p,id},mesh)
  if(!r)continue
  if(photos.has(id)){exceptions++;continue}
  assert.equal(!!mesh.terrasse,false)
  assert.ok(p.u==='Religieux','Usage '+p.u+' '+id)
  assert.equal(nef({p,id},mesh),r)
  assert.ok(r.min>0&&r.min<=.66*p.h)
  const {v,q}=mesh,pts=[],edges=new Map()
  for(let i=0;i<v.length;i+=3)pts.push([v[i]/10,v[i+1]/10,Math.max(r.min,v[i+2]/10-mesh.floor)])
  for(let i=0;i<q.length;i+=3)for(let k=0;k<3;k++){
   let a=q[i+k],b=q[i+(k+1)%3]
   const key=a<b?a+':'+b:b+':'+a
   edges.set(key,1+(edges.get(key)||0))
  }
  assert.equal(r.rim.length,[...edges.values()].filter(i=>i===1).length)
  let cible=0,surface=0
  for(const [a,b] of r.rim){
   const A=pts[a],B=pts[b]
   assert.equal(edges.get(a<b?a+':'+b:b+':'+a),1)
   cible+=.5*Math.hypot(B[0]-A[0],B[1]-A[1])*(A[2]+B[2]-2*r.min)
   aretes++
  }
  pignons({tri(a,b,c,k){
   assert([a,b,c,k].flat().every(Number.isFinite))
   const x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i])
   const aire=.5*Math.hypot(x[1]*y[2]-x[2]*y[1],x[0]*y[2]-x[2]*y[0])
   assert(aire>0);surface+=aire;triangles++
  }},r,pts,r.min,0xccaabb)
  assert.ok(Math.abs(cible-surface)<.000001)
  assert.deepEqual(mesh.v,before)
  secteurs.add(insee.get(id))
  retenus.push(id);fermes++
 }
}
console.log({total,fermes,aretes,triangles,exceptions,communes:secteurs.size})
assert(retenus.includes(44499817))
assert.equal(total,169);assert.equal(fermes,86);assert.equal(secteurs.size,27);assert.equal(aretes,7856)
