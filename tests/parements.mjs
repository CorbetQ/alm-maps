import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {styles} from '../app/src/main/assets/atlas/styles-angers.js'
import {parement,couverture,tuileGrise,plaque,patiner} from '../app/src/main/assets/atlas/parements.js'
import {plaques} from '../app/src/main/assets/atlas/reliefs-blender.js'

const noms=['ardoise','tuile','zinc','tuffeau','enduit','schiste','bardage','bois','enrobe']
assert.deepEqual(Object.keys(plaques),noms)
let memoire=0
for(const nom of noms){
 // Les PNG Blender sont en niveaux de gris non filtrés, un unique IDAT.
 const p=file('outils/ardoise/textures/'+nom+'.png')
 const n=nom==='enrobe'?256:128,L=n===256?12:3.2,g=tuileGrise(nom)
 assert.equal(p.readUInt32BE(0),0x89504e47)
 assert.equal(p.readUInt32BE(16),n)
 assert.equal(p.readUInt32BE(20),n)
 assert.equal(p.readUInt16BE(24),2048)
 assert.equal(p.toString('ascii',37,41),'IDAT')
 const png=inflateSync(p.subarray(41,41+p.readUInt32BE(33)))
 assert.equal(png.length,n*(n+1))
 for(let i=0;i<n;i++){
  const a=i*(n+1)
  assert.equal(png[a],0)
  assert.deepEqual(png.subarray(a+1,a+n+1),Buffer.from(g.subarray(i*n,i*n+n)))
 }
 const delta=n===256?25:30
 assert(g.every(x=>Math.abs(x-128)<=delta))
 assert(Math.abs(g.reduce((a,b)=>a+b)/g.length-128)<.15)
 assert(g.reduce((s,x)=>s+(x-128)**2,0)/g.length>4)
 assert.equal(plaque(nom,2.7),null)
 for(let level=0;level<4;level++){
  const t=plaque(nom,Math.max(3,n/(L*2**level))),k=n>>level
  assert.equal(t.data,tuileGrise(nom,level))
  assert.equal(t.data.length,k*k)
  memoire+=t.data.length
  for(let i=0;i<k;i++){
   const u=L*(i+.5)/k,v=L*(k-i-.5)/k
   const c=patiner(0x808080,t,u,v)
   assert.equal(c,t.data[(k-i-1)*k+i]*0x010101)
   assert.equal(c,patiner(0x808080,t,u-L,v+2*L))
   assert.equal(c,patiner(0x808080,t,u+L,v-3*L))
  }
 }
}
assert(memoire<262144)
const ids=new Set(styles.slice(1).map(kit=>parement({g:{kit}})))
assert.deepEqual(ids,new Set(['enduit','bois','schiste','tuffeau','bardage']))
assert.equal(parement({tech:'halle'}),'bardage')
assert.equal(parement({g:{kit:styles[17]}}),'schiste')
assert.equal(couverture({roof:0x9ca9ad}),'zinc')
assert.equal(couverture({roof:0xc37850}),'tuile')
assert.equal(couverture({roof:0x40516a}),'ardoise')
console.log({matieres:noms.length,niveaux:4,octetsNiveaux:memoire,styles:styles.length-1})
