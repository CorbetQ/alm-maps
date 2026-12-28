import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {placetteBleuets} from '../app/src/main/assets/atlas/bleuets.js'

const data=new URL('../app/src/main/assets/atlas/data/sols/1_-5.bin',import.meta.url)
const source=JSON.parse(gunzipSync(readFileSync(data))).find(v=>v.id==='a4_-19_3')
const original=structuredClone(source)
const aire=p=>p.reduce((s,[x,y],i)=>{
 const [a,b]=p[(i+1)%p.length]
 return s+(x*b-y*a)/2
},0)
const surface=r=>aire(r.xy)+r.holes.reduce((s,h)=>s+aire(h),0)
const bord=r=>r.xy.filter(([,y])=>y===r.cell[3])
let empreinte
for(const vue of ['plan','survol','promenade','sans arbres']){
 const F=vue==='promenade'?undefined:{},f={surfaces:[],plazas:[],extra:[]}
 placetteBleuets(source,f,F,vue!=='sans arbres')
 assert.deepEqual(source,original)
 const [r]=f.surfaces
 assert.deepEqual(bord(r),bord(source))
 assert.equal(r.holes.length,1)
 assert.equal(r.holes[0],f.plazas[0].xy)
 assert.ok(aire(r.holes[0])<0&&aire(r.holes[0])>-5.3)
 assert.ok(surface(r)>829&&surface(r)<831)
 assert.ok(surface(r)-surface(source)>300)
 if(vue==='sans arbres')assert.ok(!f.extra.length&&!F.tree)
 else{
  const point=F?[F.tree[0].X,F.tree[0].Y]:f.extra[0].xy[0]
  for(const [x,y] of r.holes[0])assert.ok(Math.abs(Math.hypot(x-point[0],y-point[1])-1.28)<1e-6)
 }
 if(empreinte)assert.equal(empreinte,r)
 empreinte=r
}
console.log('Rue des Bleuets · enrobé dans la cellule',surface(source).toFixed(2),'→',surface(empreinte).toFixed(2),'m²')
