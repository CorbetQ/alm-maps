// Vérifier tous les supports de caténaire et le dédoublonnage des lampes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {catenaire} from '../app/src/main/assets/atlas/catenaire.js'
import {nouvellesLampes} from '../app/src/main/assets/atlas/lampes-releves.js'
import {nouveauxSupports} from '../app/src/main/assets/atlas/tram-releves.js'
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
