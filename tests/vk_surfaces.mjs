// Contrôle de l’interpolation directe et du remplissage de toit sur chacune
// des dalles MNS auxiliaires. Les emprises de contrôle couvrent leurs bords.
import {readFileSync as file} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {preparerFinition,sondeRapide,lisserRapide} from '../app/src/main/assets/atlas/finition.js'
import {remplirEmprise} from '../app/src/main/assets/atlas/paysage.js'
import {orientation} from '../app/src/main/assets/atlas/profil.js'
const root='app/src/main/assets/atlas/'
const tiles=Object.entries(JSON.parse(file(root+'data/surfaces/index.json')))
assert.equal(tiles.length,61)
function grid(g,x,y){
 const u=(x-g.x)/g.step,v=(y-g.y)/g.step
 if(!g.data||u<0||v<0||u>=g.width-1||v>=g.height-1)return NaN
 const i=u|0,j=v|0,a=u-i,b=v-j,o=j*g.width+i,p=o+g.width,h=g.data
 if(h[o]<0||h[o+1]<0||h[p]<0||h[p+1]<0)return NaN
 return .1*((h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[p]*(1-a)+h[p+1]*a)*b)
}
const stats={dalles:0,sondes:0,sansMesure:0,dessins:0,mesures:0,emprisesSansMesure:0,cellules:0}
function point(g,x,y){
 const z=grid(g,x,y)
 assert(Object.is(sondeRapide(g,x,y),z))
 stats.sondes++
 if(Number.isNaN(z))stats.sansMesure++
}
function view(g,W,T,s,angle){
 const ca=Math.cos(angle),sa=Math.sin(angle),sca=ca*s,ssa=sa*s
 const x=g.x+g.step*(g.width-1)/2,y=g.y+g.step*(g.height-1)/2
 return {W,T,ca,sa,sca,ssa,da:ca/s,db:sa/s,
  sx:W*.5-x*sca+y*ssa+.31,sy:T*.5-x*ssa-y*sca+.72,
  Z:new Float32Array(W*T).fill(-20),id:new Uint32Array(W*T),shade:new Uint8Array(W*T)}
}
function draw(g,angle,ground,height,hip,s=1.23,runs=0){
 const W=Math.ceil(278*s),T=W+17
 const a=view(g,W,T,s,angle),b=view(g,W,T,s,angle)
 const x=g.x-2,y=g.y-2,r=x+(g.width+3)*g.step,d=y+(g.height+3)*g.step
 const f={p:{h:height},lines:[[{x,y},{x:r,y},{x:r,y:d},{x,y:d},{x,y}]],peak:null,method:'surface'}
 f.shape=orientation(f)
 const h={...f}
 const render=(scene,item,native)=>remplirEmprise(scene,item,null,hip,21,5,g,ground,-ground,native)
 assert.equal(render(a,f,false),false)
 assert.equal(render(b,h,true),true)
 assert.equal(h.peak,f.peak);assert.equal(h.method,f.method)
 for(const key of ['Z','id','shade'])assert.equal(Buffer.compare(Buffer.from(a[key].buffer),Buffer.from(b[key].buffer)),0,key)
 stats.dessins++
 if(f.method==='surface')stats.mesures++
 else stats.emprisesSansMesure++
 for(const val of b.id)if(val)stats.cellules++
 if(!runs)return
 const ms=[[],[]]
 for(let i=-5;i<runs;i++)for(let j=0;j<2;j++){
  const mode=(i+j)&1,v=mode?b:a
  v.Z.fill(-20);v.id.fill(0);v.shade.fill(0)
  const t=performance.now()
  render(v,mode?h:f,!!mode)
  if(i>=0)ms[mode].push(performance.now()-t)
 }
 console.log('Sols auxiliaires',W,T,'médianes JS et Wasm (ms)',ms.map(m=>m.sort((a,b)=>a-b)[runs>>1]))
}
assert.ok(await preparerFinition(file(root+'finition.wasm')))
const gridData=new Int16Array([0,1,2,3,-1,5,6,7,8])
const missing={x:-1,y:-1,width:3,height:3,step:.5,data:gridData}
for(const x of [-1.1,-1,-.9,-.5,-.05,0])point(missing,x,-.34)
assert.equal(sondeRapide({...missing,width:5},-1,-1),undefined)
for(const [id,g] of tiles){
 const bytes=gunzipSync(file(root+'data/surfaces/'+id+'.bin'))
 g.data=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
 stats.dalles++
 for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){
  point(g,g.x+(i+.231)*g.step,g.y+(j+.667)*g.step)
 }
 const floor=Math.min(...g.data.filter(x=>x>=0))*.1
 const angle=.13*stats.dalles
 // Un autre maillage peut partager temporairement l'espace de la dalle.
 lisserRapide({v:new Int32Array(4500),q:new Uint16Array([0,1,2])})
 draw(g,angle,floor,10,true)
 draw(g,angle,1e4,10,false,.45)
 if(id==='aquavita')for(const s of [.45,1.3,2.7])draw(g,.12,floor,10,true,s,13)
}
console.log(stats)
assert(stats.mesures>0&&stats.emprisesSansMesure>=61)
