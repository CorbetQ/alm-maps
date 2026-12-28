import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {appuisLibres,profilPlan,preparerOuvrages,rive,finitions,bouche,retourSol,rampePlane,marquesPont} from '../app/src/main/assets/atlas/raccords-ouvrages.js'
import {roadworks} from '../app/src/main/assets/atlas/ouvrages.js'
import {travees} from '../app/src/main/assets/atlas/travees.js'
const rows=JSON.parse(gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/ouvrages.bin',import.meta.url))))
const audit=preparerOuvrages(rows)
assert.deepEqual(audit,{axes:849,tabliers:184,raccords:1438,jonctions:273,interieurs:36,branches:57,directs:85,ailes:1936,interrompus:90})
const items=rows.filter(r=>['bridge','deck','apron','tunnel'].includes(r.kind)).map(r=>({r,line:profilPlan(r)}))
const piles=items.filter(t=>t.r.piers?.length)
assert.equal(piles.reduce((n,t)=>n+t.r.piers.length,0),88)
assert.deepEqual(piles.filter(t=>t.r.pilesEcartees.length).map(t=>[t.r.id,t.r.pilesEcartees]),[[629288328,[24]],[629274949,[482.69]]])
for(const {r,line}of piles)for(const s of appuisLibres(r,line.at(-1).l))assert.ok(!r.pilesEcartees.includes(s))
const spans=new Map(items.filter(t=>t.r.kind==='bridge').map(t=>[t.r.id,t.line]))
let err=0,portails=0,retours=0,entrees=0,faces=0
function face(a,b,c,d,k){
 for(const p of [a,b,c,d])assert.ok(p.slice(0,3).every(Number.isFinite))
 assert.ok(Number.isInteger(k)||Array.isArray(k)&&k.every(Number.isFinite))
 faces++
}
for(const {r,line} of items){
 if(r.kind==='apron'){
  const p=spans.get(r.id).at(r.back?0:-1),q=line[0]
  assert.equal(q.z,p.z)
  for(const d of [-1,0,1]){
   const A=rive(p,p.w*d),B=rive(q,q.w*(r.back?-d:d))
   err=Math.max(err,Math.hypot(A[0]-B[0],A[1]-B[1]))
  }
  assert.equal(retourSol(r,0,5,0),5)
  if(retourSol(r,line.length-1,5,0)===0)retours++
 }
 if(r.kind==='tunnel'){
  for(const [d,on]of [[-1,r.start],[1,r.end]])if(on){
   bouche(r,line.at(d<0?0:-1),d,'rue',face);portails++
  }
 }
}
for(const r of rows)if(r.ramp){
 const f=i=>rampePlane(r,i)
 assert.ok(r.xy.every((_,i)=>Math.abs(f(i))<=5.8001))
 if(r.basAmont){assert.equal(f(0),-5.8);entrees++}
 if(r.basAval){assert.equal(f(r.xy.length-1),-5.8);entrees++}
}
console.log({...audit,err,portails,retours,entrees})
assert.ok(err<.0001)
assert.equal(portails,56)
assert.equal(entrees,55)
assert.equal(retours,203)
for(const mode of ['survol','plan','rue']){
 faces=0
 finitions(items,mode,face)
 assert.equal(faces,mode==='plan'?8268:27648)
 console.log(mode,faces)
}
const exemple={kind:'bridge',one:true,k:8,w:9.5,n:2,xy:[[0,0],[100,0]]}
const peinture=[]
marquesPont(exemple,...profilPlan(exemple),7,(a,b,c,d,k)=>peinture.push([a[0],b[0],(a[1]+d[1])/2]))
assert.ok(peinture.some(([x,y,d])=>Math.abs(d-2.7)<1e-6&&Math.abs(y-x-39)<1e-6))
assert.ok(peinture.some(([x,y,d])=>Math.abs(d+.82)<1e-6&&Math.abs(y-x-3)<1e-6))
const ctx=new Proxy({},{get:()=>()=>{}})
for(const [X,Y]of [[2415,-2856],[7963,2519],[3182,-4514],[1390,-2346],[-5110,-2682],[686,-2117],[-1148,-2669]]){
 const W=270,T=360,H=180,s=1.5,ref=25
 const close=(x,y,r)=>Math.hypot(x-X,y-Y)<r
 const works=rows.filter(r=>r.kind!=='grass'&&(r.z||r.kind==='wall')&&r.xy.some(([x,y])=>close(x,y,190)))
 for(const exag of [0,1]){
  const m={X,Y,s,sa:0,ca:1,sp:.6,cp:.8,layers:{}}
  const Z=new Float32Array(W*T)
  const out=roadworks({works:structuredClone(works),m,W,H,T,s,sx:W/2-X*s,sy:T/2-Y*s,Z,src:new Uint8ClampedArray(W*T*4),ref,get:()=>exag?ref:0,exag,hex:k=>k})
  const pix=new Uint32Array(W*H)
  out.paint(pix,pix.slice(),new Float32Array(W*H).fill(-1e6))
  assert.ok(Z.every(v=>Number.isFinite(v)&&(exag||Math.abs(v)<17)))
  if(X!==-1148)assert.ok(pix.some(Boolean))
 }
 const z={ctx,nearby:ctx,origin:ref,R:115,level:()=>0,grade:()=>0,close,m:{layers:{}},F:{highways:{model:works},water:[]},quad:face}
 travees(new Proxy(z,{get:(t,k)=>k==='page'?null:t[k]??(()=>{})}))
}
