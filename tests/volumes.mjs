import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {bordsEstimes,estDeduit,volumeEstime} from '../app/src/main/assets/atlas/volumes.js'
import {profils} from '../app/src/main/assets/atlas/profils-estimes.js'
import {variante} from '../app/src/main/assets/atlas/variantes.js'
const read=path=>gunzipSync(file(path)).toString().trim().split(/\r?\n/).slice(1).map(row=>row.split(';'))
const total=read('docs/saint-aubin/controle/inventaire.csv.gz')
const before=new Map(total.filter(r=>r[2]==='bdtopo').map(r=>[+r[0],r]))
assert.equal(total.length,165383)
assert.equal(before.size,7755)
const after=read('docs/aquavita/volumes.csv.gz')
assert.equal(Object.keys(profils).length,7714)
assert.equal(after.length,7714)
assert.equal(volumeEstime({id:19824755}),null)
const shapes=new Set(),cities=new Set(),anchors=new Map()
let triangles=0,vertices=0,walls=0,steps=0,samples=0
for(const row of after){
 const id=+row[0],src=before.get(id),f={id}
 assert(src&&!variante(id)&&estDeduit(id))
 before.delete(id)
 assert.equal(src[1],row[1])
 cities.add(row[1]);shapes.add(row[9])
 anchors.set(row[15],(anchors.get(row[15])||0)+1)
 assert.equal(+src[7],+row[7])
 samples+=+row[7]
 const mesh=volumeEstime(f),{v,q,peak,floor}=mesh
 assert(mesh.estime&&mesh.terrasse&&mesh===volumeEstime(f))
 assert(Math.abs(floor-Number(row[6]))<.011)
 assert(Math.abs(peak-floor-Number(row[12]))<.001)
 assert(peak>floor&&Number(row[11])>0&&Number(row[11])<Number(row[12]))
 assert.equal(v.length,+row[13]*3)
 assert.equal(q.length,+row[14]*3)
 triangles+=q.length/3;vertices+=v.length/3
 const tops=[],used=new Set()
 for(let j=0;j<v.length;j+=3){
  const a=[v[j]*.1,v[j+1]*.1,v[j+2]*.1]
  assert(a.every(Number.isFinite)&&a[2]>0&&a[2]<80)
  tops.push(a)
 }
 let area=0
 for(let j=0;j<q.length;j+=3){
  const [a,b,c]=[q[j],q[j+1],q[j+2]].map(n=>{used.add(n);return tops[n]})
  const det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
  assert(det>.000001,'triangle inversé '+id)
  area+=det*.5
 }
 assert.equal(used.size,tops.length)
 assert(area>0)
 const edges=bordsEstimes(mesh,tops)
 assert(edges.length>=3)
 let perimeter=0
 for(const e of edges){
  assert(Number.isFinite(e.len)&&e.len>0)
  if(e.seuil==null){walls++;perimeter+=e.len}
  else{
   assert(Number.isFinite(e.seuil+e.seuilB))
   assert(e.seuil+e.seuilB<e.A[2]+e.B[2]+.001)
   steps++
  }
 }
 assert(perimeter>0)
}
assert.equal(before.size,41)
for(const id of before.keys())assert(variante(id)&&!estDeduit(id))
assert.equal(samples,273019)
assert.equal(shapes.size,12)
assert.equal(triangles,30287)
assert.equal(vertices,43988)
assert.equal(walls,42095)
assert.equal(steps,67)
assert.equal(cities.size,29)
assert.deepEqual(Object.fromEntries(anchors),{
 'référence':4129,'centrage':3497,'centrage limité':45,'médiane bornée':7,'profil MNS':36
})
console.log({communes:cities.size,volumes:after.length,formes:shapes.size,pointsMNS:samples,sommets:vertices,triangles,facades:walls,decrochements:steps})
