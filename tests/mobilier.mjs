// Vérifier tous les supports de caténaire et le dédoublonnage des lampes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {catenaire} from '../app/src/main/assets/atlas/catenaire.js'
import {nouvellesLampes} from '../app/src/main/assets/atlas/lampes-releves.js'
import {nouveauxSupports} from '../app/src/main/assets/atlas/tram-releves.js'
import {implantations} from '../app/src/main/assets/atlas/tram-implantations.js'
import {luminaireTram} from '../app/src/main/assets/atlas/lampes-irigo.js'
import {lampes} from '../app/src/main/assets/atlas/lampes.js'
import {sky} from '../app/src/main/assets/atlas/ambiance.js'
const read=file=>readFileSync(new URL('../app/src/main/assets/atlas/data/sols/'+file,import.meta.url))
const lamps=new Map(),posts=new Map(),uids=new Set()
for(const cell of JSON.parse(read('index.json')).cells){
 for(const r of JSON.parse(gunzipSync(read(cell+'.bin')))){
  if(r.kind==='lamp')lamps.set(r.uid,r)
  if(r.kind==='support'&&r.rail==='rail')posts.set(r.uid,r)
 }
}
for(const o of [...nouveauxSupports,...nouvellesLampes]){
 assert(o.uid<0&&!uids.has(o.uid)&&o.estimated&&o.equipment&&o.source)
 uids.add(o.uid)
 const [x,y]=o.xy[0],[l,b,r,t]=o.bounds
 assert(l<x&&x<r&&b<y&&y<t&&o.h>=2&&o.h<18)
 if(o.kind==='lamp')lamps.set(o.uid,o)
}
assert.equal(posts.size,529)
assert.equal(lamps.size,8887+nouvellesLampes.length)
const shared=new Set(implantations.filter(r=>r.kind==='support').map(r=>r.xy[0].join()))
assert.equal(new Set(implantations.map(o=>o.uid)).size,implantations.length)
let added=0
for(const o of implantations){
 if(o.kind!=='lamp')continue
 if(!lamps.has(o.uid)){added++;assert(o.uid<=-851000)}
 assert(o.estimated&&o.equipment&&(o.form==='lanterne'?o.arm===0:['dalle','disque'].includes(o.form)&&o.arm>0)&&o.h>=2&&o.h<18)
 if(o.shared)assert(shared.has(o.xy[0].join()))
 for(const detail of [true,false]){
  let count=0
  luminaireTram(o,(a,b,r,c)=>{count++;assert([...a,...b,r,c].every(Number.isFinite)&&r>0)},
   (...a)=>{count++;assert(a.every(Number.isFinite)&&a.slice(3,6).every(t=>t>0))},detail)
  assert(count>=6)
 }
 lamps.set(o.uid,o)
}
assert(added>=133)
const lights=new Map()
for(const [key,list]of Object.entries(lampes))for(let i=0;i<list.length;i+=4){
 const [x,y,z,t]=list.slice(i,i+4)
 assert.equal(key,Math.floor(x/3200)+':'+Math.floor(y/3200))
 const k=[x,y].join()
 if(!lights.has(k))lights.set(k,[])
 lights.get(k).push([z,t])
}
// L’index Python arrondit les moitiés au décimètre pair.
const decimetres=v=>{const x=v*10,n=Math.floor(x);return x-n===.5?n+Math.abs(n%2):Math.round(x)}
for(const o of lamps.values()){
 const [x,y]=o.xy[0],d=o.arm||0
 const k=[x+d*Math.cos(o.angle),y+d*Math.sin(o.angle)].map(decimetres).join()
 const possible=lights.get(k)
 assert(possible,'Point nocturne absent '+o.uid)
 const i=possible.findIndex(([z,t])=>Math.abs(z-o.h*10)<=.500001&&t===Number(o.lampType==='led'))
 assert(i!==-1,'Hauteur incohérente '+o.uid)
 possible.splice(i,1)
}
assert.equal(Object.values(lampes).reduce((s,c)=>s+c.length/4,0),lamps.size)
for(const v of posts.values()){
 let n=0
 catenaire(v,0,()=>0,(a,b,r,c)=>{n++;assert([...a,...b,r,c].every(Number.isFinite)&&r>0)},true)
 assert(n>=5)
}
const config=['auto',0,0,0,0]
assert.equal(sky(config,Date.UTC(2026,5,21,12)).night,0)
assert.equal(sky(config,Date.UTC(2026,11,21,0)).night,1)
assert(sky(['day',71,1,6,95]).snow)
console.log(lamps.size,'lampadaires et',posts.size,'supports ferroviaires vérifiés, alternance jour/nuit et neige.')
