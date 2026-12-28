// Grille de hauteur. Comparer à une lecture exhaustive du même fichier.
// Node 24, depuis la racine du dépôt.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {Roads}=await import('../app/src/main/assets/atlas/infrastructures.js')
const packed=readFileSync(new URL('../app/src/main/assets/atlas/data/ouvrages.bin',import.meta.url))
const rows=JSON.parse(gunzipSync(packed))
const segments=[]
for(const r of rows)if(r.rail&&r.z)for(let k=1;k<r.xy.length;k++){
 const [x,y]=r.xy[k-1],[u,v]=r.xy[k]
 segments.push({x,y,dx:u-x,dy:v-y,r,k})
}
const m={light:true,layers:{relief:true},model:{get:(x,y)=>30+Math.sin(x+y)},exaggeration:1.75,
         tileVersion:0,redraw(){}}
const roads=new Roads(m)
globalThis.fetch=async()=>new Response(packed)
await roads.load()
const tram=segments.filter(s=>s.r.rail==='tram')
let count=0,linear=0,local=0
function reference(x,y,all){
 let best=16,value,weight
 const pool=all?segments:tram
 linear+=pool.length
 for(const {x:a,y:b,dx,dy,r,k} of pool){
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
  const d=(x-a-dx*t)**2+(y-b-dy*t)**2
  if(d<best){
   best=d
   value=r.z[k-1]+t*(r.z[k]-r.z[k-1])
   weight=Math.min(1,(16-d)/9)
   if(r.blend&&!r.graded)weight*=1-r.blend[k-1]-t*(r.blend[k]-r.blend[k-1])
  }
 }
 if(value==null||weight<.003)return null
 return (m.layers.relief?(value-m.model.get(x,y))*m.exaggeration:5.5)*weight+.14
}
function check(x,y,all){
 count++
 const list=roads.tracks.get(Math.floor(x/64)*65536+Math.floor(y/64))||[]
 local+=list.filter(s=>all||s.r.rail==='tram').length
 assert.equal(roads.track(x,y,all),reference(x,y,all),JSON.stringify({x,y,all}))
}
for(const {x,y,dx,dy,r} of segments){
 const d=Math.hypot(dx,dy)||1
 for(const all of r.rail==='tram'?[false,true]:[true]){
  check(x,y,all)
  check(x+dx/2,y+dy/2,all)
  check(Math.round(x/64)*64,y,all)
  check(x,Math.round(y/64)*64,all)
  check(x-3.99*dy/d,y+3.99*dx/d,all)
  check(x+4*dy/d,y-4*dx/d,all)
  m.layers.relief=false
  check(x+dx*.6,y+dy*.6,all)
  m.layers.relief=true
 }
}
assert(local<linear/5)
console.log(JSON.stringify({segments:segments.length,tram:tram.length,comparaisons:count,
                            candidatsAvant:linear,candidatsApres:local}))
