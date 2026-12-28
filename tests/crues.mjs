import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {hydro} from '../app/src/main/assets/atlas/hydro.js'
import {fonds} from '../app/src/main/assets/atlas/lits/tuiles.js'
const atlas='app/src/main/assets/atlas/'
const index=JSON.parse(readFileSync(atlas+'crues/index.json'))
for(const key of fonds)assert.equal(readFileSync(atlas+'lits/'+key+'.webp').toString('ascii',8,12),'WEBP')
assert.equal(fonds.size,62)
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const m={redraw(){}}
const send=(name,[id,ok])=>{m.last={name,id,ok}}
const request=(ids,n)=>hydro(m,[ids,true,[],n],p=>p,send)
globalThis.fetch=async url=>new Response(readFileSync(atlas+url))
for(const row of index){
 await request([row.id],row.id)
 assert.equal(m.last.ok,true)
 assert.ok(m.zones.length>0)
}
let release
const late=new Promise(resolve=>{release=resolve})
globalThis.fetch=()=>late
const first=request([7989],25)
await request([],26)
release(new Response(readFileSync(atlas+'crues/7989.bin')))
await first
assert.deepEqual(m.last,{name:'hydro',id:26,ok:true})
assert.deepEqual(m.zones,[])
globalThis.fetch=async()=>new Response('erreur',{status:404})
await request([7989],27)
assert.equal(m.last.ok,false)
assert.deepEqual(m.zones,[])
console.log('62 fonds · 23 scénarios · retour au direct · erreur de chargement')
