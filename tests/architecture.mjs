import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {styles} from '../app/src/main/assets/atlas/styles-angers.js'
import {modules} from '../app/src/main/assets/atlas/modules-angers.js'
import {profilLocal} from '../app/src/main/assets/atlas/quartiers.js'
import {lecture,mitoyen,planche,reliefs,colonne,teinte,nbEtages} from '../app/src/main/assets/atlas/architecture.js'
const json=name=>JSON.parse(file(name))
const refs=json('outils/architecture/styles.json')
const bilan=json('docs/architecture/bilan.json')
const photos=new Set(),dessins=new Set()
assert.equal(refs.length,50)
for(const [i,s] of refs.entries()){
 const id=i+1
 assert.equal(id,s.id)
 assert.equal(styles[id].nom,s.nom)
 assert(new Set(s.refs).size>=3)
 for(const url of s.refs){
  assert(new URL(url).protocol==='https:')
  photos.add(url)
 }
 assert.equal(file('docs/architecture/vues/'+String(id).padStart(2,'0')+'.png').readUInt32BE(0),0x89504e47)
 const kit=modules[id]
 assert(kit.baie&&kit.porte)
 assert(!s.balcons||kit.balcon)
 assert(!s.lucarnes||kit.lucarne)
 assert(s.type!=='commerce'||kit.boutique)
 dessins.add(JSON.stringify(kit))
 for(const [name,[v,fs]] of Object.entries(kit)){
  assert(v.every(Number.isSafeInteger)&&v.length%3===0)
  assert(fs.every(([rgb,...face])=>rgb>0&&rgb<=0xffffff&&[3,4].includes(face.length)&&face.every(k=>k>=0&&k<v.length/3)))
  const {pix}=planche(s,name)
  assert(pix.some(c=>c!==0))
 }
}
assert.equal(photos.size,182)
assert.equal(dessins.size,50)
let count=0,protect=0,traits=0,tech=0,faces=0
const ids=new Set(),hist={},vus=new Set()
const dir='app/src/main/assets/atlas/data/bati/'
for(const key of json(dir+'index.json')){
 const layer=mvt(gunzipSync(file(dir+key+'.bin'))).batiments
 for(let j=0;j<layer.length;j++){
  const item=layer.feature(j),p=item.properties,id=item.id,f={p,id}
  assert(!ids.has(id))
  ids.add(id)
  const g=lecture(f)
  assert(g&&Number.isFinite(g.h)&&Number.isFinite(g.rise)&&g.h>=0&&g.rise>=0)
  const rings=item.loadGeometry(),edges=rings.reduce((n,r)=>n+r.length-1,0)
  assert(g.pan<edges)
  if(g.pan>=0)assert(!mitoyen(g,g.pan))
  for(let k=0;k<edges;k++){if(mitoyen(g,k))protect++}
  const style=f.style=profilLocal(f)
  if(style.tech)tech++
  if(!g.kit)continue
  const s=g.kit
  assert(g.pan>=0)
  assert.equal(style.g,g)
  count++;hist[s.id]=(hist[s.id]||0)+1
  if(vus.has(s.id))continue
  vus.add(s.id)
  for(const a of [0,.16,.5,1]){
   const col=colonne(f,g.pan,8.4,8.4*a,null,false)
   for(const h of [0,.1,.76,1,1.98])assert(teinte(col,h,s.mur)>0)
  }
  const check=(...a)=>{assert(a.flat().every(Number.isFinite));traits++}
  const z={aerial:false,close:()=>true,tri:check,box:check,m:{layers:{roofs:false}}}
  reliefs(z,f,g,g.pan,[0,0,g.h],[8.4,0,g.h],1,0,8.4,0,g.h,nbEtages(p,g.h),false)
  faces+=edges
 }
}
assert.equal(ids.size,165383)
assert.equal(count,bilan.total)
assert.deepEqual(hist,bilan.styles)
assert.equal(protect,bilan.proteges)
assert.equal(vus.size,50)
assert(traits>100&&faces>0)
console.log({objets:ids.size,styles:vus.size,photos:photos.size,modeles:count,paroisTechniques:tech,proteges:protect,primitivesTestees:traits})
