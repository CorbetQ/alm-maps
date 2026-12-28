import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {measured,reserver} from '../app/src/main/assets/atlas/reservations.js'
import {dejaPeint} from '../app/src/main/assets/atlas/traits-releves.js'
import {construireReseau,sections,traceLibre} from '../app/src/main/assets/atlas/corridors.js'
const routes=JSON.parse(gunzipSync(readFileSync('app/src/main/assets/atlas/data/ouvrages.bin')))
const liste=construireReseau(routes)
const debut=new Map()
let fourches=0,continu=0,points=0
for(const r of liste){
 const l=sections(r),a=l[0],b=l.at(-1)
 assert(Number.isFinite(a.phase))
 assert(l.slice(1).every((p,i)=>p.t>l[i].t&&p.t-l[i].t<2.00001))
 points+=l.length
 for(const s of [a,b])if(s.fourche)fourches++
 if(!a.fourche)debut.set([a.x,a.y].join(),[a,r.link])
}
for(const r of liste){
 const l=sections(r),a=l[0],b=l.at(-1)
 const [q,k]=debut.get([b.x,b.y].join())||[]
 if(!b.fourche&&b.voisin&&q&&q.phase&&r.link===k){
  assert(Math.abs(q.phase-b.t-a.phase)<1e-6);continu++
 }
}
console.log({fourches,continu,points})
assert(fourches>40&&continu>100)
const masque=[],premier=reserver(masque,null,5,2.85,10)
assert.equal(premier,reserver(masque,premier,18,2.85,10))
assert.notEqual(premier,reserver(masque,premier,47,2.85,10))
assert.deepEqual(masque,[[2.15,20.85],[44.15,49.85]])
const photo=measured([1,14,27].map(x=>({type:'dash',xy:[[x,0],[x+3,0]]})))
globalThis.Path2D=class{pts=[];lineTo(...p){this.pts.push(p)}moveTo(...p){this.lineTo(...p)}}
const output=[]
const c={stroke(p){if(p.pts.length>1)output.push([this.lineDashOffset,p.pts[0][0],p.pts.at(-1)[0]])}}
const axe=Array.from({length:61},(_,t)=>({x:t,y:0,t,nx:0,ny:1,phase:3}))
const tester=d=>traceLibre(c,axe,()=>d,()=>true,[3,10],photo)
tester(0);tester(3.35)
assert.deepEqual(output,[[11,34,60],[3,0,60]])
assert.equal(dejaPeint.size,3)
// Ne pas décaler la matrice des bâtiments, des arbres et des rails après le sol.
const {drawAsphalt}=await import('../app/src/main/assets/atlas/chaussees.js')
let depth=0
const ctx=new Proxy({save(){depth++},restore(){assert(depth>0);depth--}},{get:(t,k)=>t[k]??(()=>{})})
drawAsphalt(ctx,{surfaces:[]},5,null,[])
assert.equal(depth,0)
