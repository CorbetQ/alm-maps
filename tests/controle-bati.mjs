import assert from 'node:assert/strict'
import {readFileSync as file,readdirSync as ls} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {indexMns,frontMns} from '../app/src/main/assets/atlas/controle-mns.js'
import {readMeshes,fetchMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {fronts} from '../app/src/main/assets/atlas/fronts-mns.js'
const root='app/src/main/assets/atlas/'
const {total,communes}=JSON.parse(file('docs/saint-aubin/controle/bilan.json'))
const decompress=f=>{
 const b=gunzipSync(file(root+f))
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const raw=decompress('hauteurs-mns.bin'),fix=indexMns(raw)
assert.throws(()=>indexMns(raw.slice(0,raw.byteLength-1)))
assert.equal(communes.length,29)
assert.equal(total.total,165383)
assert.equal(total.maillages,157628)
assert.equal(new DataView(raw).getUint32(0,true),total.retouches)
for(const commune of communes){
 assert(commune.retouches>0)
 assert(commune.controle_apres<commune.controle_avant)
 assert(commune.apres<commune.avant)
}
const protections=new Set([19824755,21066878,17961197,20718164,20718450,44278282,44651248,44276833,21066817,21320591,44299079,21320685,21320686])
const changes=new Set()
let tiles=0,roofs=0,points=0,height=0,levels=0
for(const cat of ['mns','toits']){
 const dir='data/'+cat+'/'
 for(const name of ls(root+dir,{recursive:true}).filter(s=>s.endsWith('.bin'))){
  const payload=decompress(dir+name)
  const base=readMeshes(payload),after=readMeshes(payload,fix)
  assert.equal(base.size,after.size)
  tiles++
  for(const [id,b] of after){
   roofs++
   const a=base.get(id)
   if(!b.recale)continue
   assert.equal(cat,'mns')
   assert(!a.terrasse&&!protections.has(id)&&!changes.has(id))
   changes.add(id)
   assert.equal(a.floor,b.floor)
   assert.deepEqual(a.q,b.q)
   assert.equal(a.v.length,b.v.length)
   let max=-Infinity,n=0
   for(let j=0;j<a.v.length;j+=3){
    assert.equal(a.v[j],b.v[j]);assert.equal(a.v[j+1],b.v[j+1])
    const z=b.v[j+2],dz=Math.abs(a.v[j+2]-z)
    max=Math.max(max,z)
    if(dz){assert(dz>=2&&dz<=9);n++}
   }
   assert.equal(max/10,b.peak);assert(n>0)
   points+=n
  }
 }
}
assert.equal(changes.size,total.retouches)
for(let i=0;i<fronts.length;i+=3){
 const id=fronts[i]
 assert(!protections.has(id))
 if(i)assert(id>fronts[i-3])
 const p={h:5,e:2}
 frontMns(id,p)
 assert.equal(p.h,5);assert.equal(p.e,2)
 if(p.frontMns){assert.equal(p.frontMns*10,fronts[i+1]);height++}
 if(p.niveauxMns){assert.equal(p.niveauxMns,fronts[i+2]);levels++}
 changes.add(id)
}
assert.deepEqual([roofs,points,height,levels,changes.size],[total.maillages,total.sommets,total.hauteurs,total.niveaux,total.modifies])
console.log({tiles,roofs,points,height,levels,changes:changes.size})

// Chargement réel par le lecteur asynchrone utilisé dans la WebView.
// Deux requêtes concurrentes doivent partager une seule lecture du complément.
const oldFetch=globalThis.fetch
let calls=0
try{
 globalThis.fetch=async path=>{
  if(path==='./hauteurs-mns.bin')calls++
  return new Response(file(root+path))
 }
 const [one,two]=await Promise.all([fetchMeshes('8156/5726'),fetchMeshes('8156/5727')])
 assert.equal(calls,1)
 for(const tile of [one,two])assert([...tile.values()].some(m=>m.recale))
}finally{globalThis.fetch=oldFetch}
