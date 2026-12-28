// Vérification des emprises BD TOPO avec cours intérieures et bâtiments
// disjoints. Les orientations sont celles du moteur. Les formes sont alternées
// pour exercer les quatre familles et la couverture par défaut.
import {readFileSync as file,readdirSync as ls} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {preparerFinition} from '../app/src/main/assets/atlas/finition.js'
import {remplirEmprise} from '../app/src/main/assets/atlas/paysage.js'
import {orientation} from '../app/src/main/assets/atlas/profil.js'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
const root='app/src/main/assets/atlas/'
assert(await preparerFinition(file(root+'finition.wasm')))
const stats={tuiles:0,emprises:0,cpp:0,cellules:0}
function test(name,s,angle,runs){
 const [x,y]=name.slice(0,-4).split('/').map(Number)
 const layer=mvt(gunzipSync(file(root+'data/bati/'+name))).batiments
 const items=tileFeatures(layer,14,x,y)
 const W=640,T=690,ca=Math.cos(angle),sa=Math.sin(angle),sca=s*ca,ssa=s*sa
 let xx=0,yy=0
 for(const f of items){
  f.shape=orientation(f);xx+=f.X;yy+=f.Y
  const kind=['u','v','hip','flat',null][f.id%5]
  f.fit=kind?{kind,slope:.7}:null
  f.hip=kind?kind!=='flat':!f.shape.flat
 }
 xx/=items.length;yy/=items.length
 const sx=W*.5-xx*sca+yy*ssa,sy=T*.5-xx*ssa-yy*sca
 function scene(){
  return {W,T,sca,ssa,sx,sy,ca,sa,da:ca/s,db:sa/s,
          Z:new Float32Array(W*T),id:new Uint32Array(W*T),shade:new Uint8Array(W*T)}
 }
 const a=scene(),b=scene()
 function draw(view,native){
  let count=0
  for(const f of items)if(remplirEmprise(view,f,f.fit,f.hip,f.id,f.p.h,null,0,0,native))count++
  return count
 }
 draw(a,false)
 const cpp=draw(b,true)
 for(const key of ['Z','id','shade'])assert.equal(Buffer.compare(Buffer.from(a[key].buffer),Buffer.from(b[key].buffer)),0,name+' '+key)
 if(!runs){
  stats.tuiles++;stats.emprises+=items.length;stats.cpp+=cpp
  for(const code of b.id)if(code)stats.cellules++
  return
 }
 const times=[[],[]]
 for(let i=-5;i<runs;i++)for(let j=0;j<2;j++){
  const mode=(i+j)&1,v=mode?b:a
  v.Z.fill(0);v.id.fill(0);v.shade.fill(0)
  const t=performance.now()
  draw(v,!!mode)
  if(i>=0)times[mode].push(performance.now()-t)
 }
 console.log(name,items.length,cpp,s,'JS et Wasm (ms)',times.map(v=>v.sort((a,b)=>a-b)[runs>>1]))
}
// Lot exactement plein puis dépassements au milieu d'une ligne, avec
// reprises dans les intervalles disjoints de la cour intérieure.
function large(W,T,cour){
 const scene=()=>({W,T,sca:1,ssa:0,sx:0,sy:0,ca:1,sa:0,da:1,db:0,
   Z:new Float32Array(W*T),id:new Uint32Array(W*T),shade:new Uint8Array(W*T)})
 const ring=(x,y,w,h)=>[{x,y},{x:w,y},{x:w,y:h},{x,y:h},{x,y}]
 const lines=[ring(0,0,W-1,T)]
 if(cour)lines.push(ring(39,73,W-75,T-154))
 const f={lines,p:{h:3}}
 f.shape=orientation(f)
 const a=scene(),b=scene(),fit={kind:'hip',slope:.61}
 for(const [view,native] of [[a,false],[b,true]]){
  assert.equal(remplirEmprise(view,f,fit,true,1,3.8,null,0,0,native),native)
 }
 for(const key of ['Z','id','shade'])assert.equal(Buffer.compare(Buffer.from(a[key].buffer),Buffer.from(b[key].buffer)),0,key)
 assert(b.id.reduce((s,n)=>s+n,0)>=57344)
}
large(256,224,false)
large(257,225,false)
large(743,789,true)
for(const s of [.45,1.65,5.3])test('8166/5729.bin',s,.43,13)
for(const name of ls(root+'data/bati',{recursive:true}).sort().filter(x=>x.endsWith('.bin'))){
 test(name,.24,stats.tuiles*.3)
}
console.log(stats)
assert(stats.emprises===165383&&stats.cpp>165000&&stats.cellules>0)
