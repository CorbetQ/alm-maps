import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {once} from 'node:events'
import {Paysage} from '../app/src/main/assets/atlas/paysage.js'
import {paquetTerrain,terrainClassique,terrainRendu,reliefNatif,bilanTerrain} from '../app/src/main/assets/atlas/terrain-vulkan.js'

globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {plane}=await import('../app/src/main/assets/atlas/atlas.js')
const atlas=new URL('../app/src/main/assets/atlas/',import.meta.url)
const json=path=>JSON.parse(file(new URL(path,atlas)))
const grids=json('deniveles/grilles.json'),cities=json('data/territoire.json').cities
const levels=['centre','angers','metro'].map(n=>({...grids[n],source:'deniveles/'+n}))
levels.push({...json('data/terrain/terrain.json').metro,source:'terrain/metro'})
globalThis.fetch=async path=>new Response(file(new URL(path,atlas)))
function camera(X,Y,s,angle,W=257,T=421){
 const ca=Math.cos(angle),sa=Math.sin(angle)
 const m={ca,sa,X,Y,s,exaggeration:1.55,layers:{relief:true},pitch:.83}
 return {m,W,T,s,sx:W*.5-(X*ca-Y*sa)*s,sy:T*.5-(X*sa+Y*ca)*s}
}
async function load(args){
 const tasks=[]
 const engine=Object.assign(Object.create(Paysage.prototype),{
  grids:levels,map:args.m,started:true,heightCache:new Map(),requested:new Set(),
  load(key,fn){tasks.push(fn())}
 })
 const {X,Y}=args.m
 const radius=Math.hypot(args.W,args.T)/args.s*.5+168+20/args.s
 engine.terrain([X-radius,Y-radius,X+radius,Y+radius])
 await Promise.all(tasks)
 assert.ok(engine.heights.length)
 return engine
}
// Les contrôles d'invalidation instrumentent get(). Faire les chronos
// dans un autre processus pour conserver les sites d'appel du moteur réel.
if(!process.argv.includes('--export')&&!process.argv.includes('--cache')){
const first=camera(211,-110,1.3,-.17),engine=await load(first)
const z=terrainClassique(engine,first)
const ref=()=>terrainClassique(engine,first)
assert(z.every(Number.isFinite)&&z.some(v=>v!==0))
assert.equal(paquetTerrain(engine,first,1,true).length,80)
assert.throws(()=>paquetTerrain(engine,{...first,W:0}),RangeError)
assert.throws(()=>paquetTerrain(engine,{...first,W:8192,T:8192}),RangeError)
const bad=Object.assign(Object.create(Paysage.prototype),{heights:engine.heights})
let sends=0
const rejected=await reliefNatif(bad,first,ref,async packet=>{
 sends++
 assert(packet.length>80)
 const changed=z.slice()
 changed[500]+=1
 return {buffer:changed.buffer,fin:performance.timeOrigin+performance.now()}
})
assert.deepEqual(rejected,z)
await reliefNatif(bad,first,ref,()=>{throw Error('appel inattendu')})
assert.equal(sends,1)
assert(bilanTerrain(bad).stop)
const lost=Object.assign(Object.create(Paysage.prototype),{heights:engine.heights})
for(let i=0;i<2;i++){
 assert.deepEqual(await reliefNatif(lost,first,ref,()=>Promise.reject(Error('indisponible'))),z)
 await new Promise(resolve=>setImmediate(resolve))
}
assert.equal(bilanTerrain(lost).stop,true)

// Le premier retour est mutable, comme après application des bâtiments,
// de la voirie et des arbres. Un deuxième calcul doit repartir du terrain nu.
const testCache=Object.assign(Object.create(Paysage.prototype),{heights:engine.heights.slice()})
let appels=0
testCache.get=function(...a){appels++;return engine.get.apply(this,a)}
const p=terrainRendu(testCache,first)
assert.deepEqual(p,z)
p.fill(-123)
appels=0
const q=terrainRendu(testCache,first)
assert.deepEqual(q,z)
assert.equal(appels,0)
q.fill(88)
assert.deepEqual(terrainRendu(testCache,first),z)
const invalider=pose=>{
 appels=0
 const c=terrainRendu(testCache,pose)
 assert.ok(appels>0)
 assert.deepEqual(c,terrainClassique(testCache,pose))
}
invalider({...first,sx:first.sx+1e-9})
invalider(first)
invalider({...first,m:{...first.m,exaggeration:2.1}})
invalider(first)
testCache.heights.reverse()
invalider(first)
testCache.heights.reverse()
invalider(first)
const tile=testCache.heights[0]
testCache.heights[0]={...tile,data:tile.data.slice()}
invalider(first)
testCache.heights[0].data.fill(-1)
testCache.heights[0].version=1
invalider(first)
testCache.heights[0].seam=[-1800,-1600,1800,1600,2]
invalider(first)
testCache.heights[0].seam[0]++
invalider(first)
testCache.heights[0]=tile
invalider(first)
assert(terrainRendu(testCache,{...first,m:{...first.m,layers:{relief:false}}}).every(x=>x===0))
invalider(first)
let natifs=0
testCache.terrainNatif=async(engine,args,solution)=>{
 natifs++
 return solution()
}
const autre=camera(211,-110,1.3,-.13)
const attendu=terrainClassique(testCache,autre)
const calcul=await terrainRendu(testCache,autre)
assert.deepEqual(calcul,attendu)
calcul.fill(0)
assert.deepEqual(await terrainRendu(testCache,autre),attendu)
assert.equal(natifs,1)
const grand={...autre,W:2049,T:1024}
testCache.terrainNatif=async()=>{natifs++;return new Float32Array(grand.W*grand.T)}
await terrainRendu(testCache,grand)
await terrainRendu(testCache,grand)
assert.equal(natifs,3)

}
async function send(data){
 if(!process.stdout.write(data))await once(process.stdout,'drain')
}
async function item(name,engine,args,id,reuse=false,measure=false){
 const packet=paquetTerrain(engine,args,id,reuse)
 const heights=terrainClassique(engine,args)
 let times=[]
 if(measure){
  const initial=terrainRendu(engine,args)
  initial.fill(-321)
  for(let i=0;i<56;i++){
   const start=performance.now()
   const b=paquetTerrain(engine,args,id,true)
   const duration=performance.now()-start
   const begin=performance.now()
   const r=terrainClassique(engine,args)
   const ms=performance.now()-begin
   assert.equal(b.length,80)
   assert.equal(r[i],heights[i])
   const beginCache=performance.now()
   const hit=terrainRendu(engine,args)
   const msCache=performance.now()-beginCache
   assert.equal(hit[i],heights[i])
   if(i>=8)times.push([ms,duration,msCache])
  }
 }
 const meta=Buffer.from(JSON.stringify({name,id,reuse,size:packet.length,grids:engine.heights.length,n:heights.length,times}))
 const length=Buffer.alloc(4)
 length.writeUInt32LE(meta.length)
 await send(length);await send(Buffer.from(meta))
 await send(Buffer.from(packet.buffer));await send(Buffer.from(heights.buffer))
}
if(process.argv.includes('--cache')){
 const quantile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]
 for(const [name,x,y] of [['IceParc',418,-1046],['Ralliement',211,-110],['Périphérie',7910,6174]]){
  const pose=camera(x,y,1.2,.381,720,1257)
  const e=await load(pose),reference=terrainClassique(e,pose)
  terrainRendu(e,pose).fill(17)
  const mesures=[[],[]]
  for(let i=0;i<56;i++){
   for(const k of i%2?[1,0]:[0,1]){
    const debut=performance.now()
    const resultat=k?terrainRendu(e,pose):terrainClassique(e,pose)
    const ms=performance.now()-debut
    assert.deepEqual(resultat,reference)
    if(i>=8)mesures[k].push(ms)
   }
  }
  console.log(JSON.stringify({name,grids:e.heights.length,bytes:reference.byteLength,unit:'ms',
    count:48,warmup:8,measurements:mesures.map((v,k)=>({cache:!!k,
    p50:quantile(v,.5),p95:quantile(v,.95),mean:v.reduce((a,b)=>a+b)/v.length}))}))
 }
}else if(process.argv.includes('--export')){
 let id=0
 for(const [i,city] of cities.entries()){
  const [x,y]=plane(city.center)
  const s=[.48,1.25,2.1,3.8,8.2][i%5]
  const pose=camera(x,y,s,i*.41)
  const e=await load(pose)
  await item(city.name,e,pose,++id)
  await item(city.name+' rotation',e,camera(x,y,s,1+i*.36),id,true)
 }
 for(const [x,y] of [[-1600,-1635],[-4950,-6480],[1399.5,917],[0,0],[2860,3620]]){
  const pos=camera(x,y,1,0,320,428)
  const e=await load(pos)
  await item('Raccord '+x+','+y,e,pos,++id)
  await item('Raccord tourné '+x+','+y,e,camera(x,y,1,.5333,320,428),id,true)
 }
 // An explicitly missing finest-grid cell must fall back to a coarser one.
 const holes=Object.assign(Object.create(Paysage.prototype),{heights:[
  {x:-4,y:-4,width:9,height:9,step:1,data:new Int16Array(81).fill(100)},
  {x:-4,y:-4,width:5,height:5,step:2,data:new Int16Array(25).fill(300)}
 ]})
 holes.heights[0].data[40]=-1
 // Last bit of the second priority word. Missing fine data must not
 // hide the real value published by the 64th, lower-resolution tile.
 holes.heights.splice(1,0,...Array.from({length:62},()=>({
  ...holes.heights[0],data:new Int16Array(81).fill(-1)
 })))
 assert.equal(holes.get(0,0),30)
 await item('Trou LiDAR',holes,camera(0,0,4,.02),++id)
 for(const [name,x,y] of [['IceParc',418,-1046],['Ralliement',211,-110],['Périphérie',7910,6174]]){
  const p=camera(x,y,1.2,.381,720,1257)
  const e=await load(p)
  await item(name,e,p,++id,false,true)
 }
}else{
 console.log('Relief de référence, erreurs de communication et repli en cas de donnée altérée vérifiés.')
}
