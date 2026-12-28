// Grille de hauteur du bâti. Les mesures de la boucle englobent les copies,
// la projection, les normales, la rastérisation et la fusion dans la scène.
import assert from 'node:assert/strict'
import {readFileSync as file,readdirSync as ls} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {readMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {indexMns} from '../app/src/main/assets/atlas/controle-mns.js'
import {preparerFinition,batiRapide} from '../app/src/main/assets/atlas/finition.js'
import {renduBati} from '../app/src/main/assets/atlas/paysage.js'
import {soften} from '../app/src/main/assets/atlas/profil.js'
const root='app/src/main/assets/atlas/'
const load=f=>{
 const b=gunzipSync(file(root+f))
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const update=indexMns(load('hauteurs-mns.bin'))
const read=path=>[...readMeshes(load('data/'+path),update)].map(([id,m])=>({id,m}))
const summary={maillages:0,triangles:0,comparaisons:0,cpp:0,replis:0,cellules:0}
function setup(items,W,T,s,angle,cut=0){
 const sca=Math.cos(angle)*s,ssa=Math.sin(angle)*s
 let x=0,y=0
 for(const {m} of items){x+=m.v[0];y+=m.v[1]}
 x*=.1/items.length;y*=.1/items.length
 const sx=W*.5-x*sca+y*ssa,sy=T*.5-x*ssa-y*sca
 return {W,T,s,sca,ssa,sx,sy,cut,Z:new Float32Array(W*T),id:new Uint32Array(W*T),shade:new Uint8Array(W*T)}
}
function draw(items,view,native,smooth){
 const paint=renduBati(view,native)
 let count=0
 for(let i=0;i<items.length;i++){
  const {m,id,heights}=items[i]
  const hall=id===20718164||id===20718450
  if(paint(m,heights||null,-m.floor,0,i+1,smooth&&!hall,hall))count++
 }
 return count
}
function compare(items,view,smooth,iterations=0){
 const copy=()=>({...view,Z:view.Z.slice(),id:view.id.slice(),shade:view.shade.slice()})
 const a=copy(),b=copy()
 draw(items,a,false,smooth)
 const cpp=draw(items,b,true,smooth)
 for(const name of ['Z','id','shade']){
  const u=Buffer.from(a[name].buffer),v=Buffer.from(b[name].buffer)
  if(Buffer.compare(u,v)){
   const k=u.findIndex((value,i)=>value!==v[i])
   throw Error('Écart '+name+' octet '+k+', premier bâtiment '+items[0].id)
  }
 }
 summary.comparaisons+=items.length
 summary.cpp+=cpp
 summary.replis+=items.length-cpp
 for(const code of b.id)if(code)summary.cellules++
 if(!iterations)return
 const times=[[],[]]
 for(let i=-5;i<iterations;i++)for(let r=0;r<2;r++){
  const mode=(i+r)&1,ctx=mode?b:a
  ctx.Z.set(view.Z);ctx.id.set(view.id);ctx.shade.set(view.shade)
  const t=performance.now()
  draw(items,ctx,!!mode,smooth)
  if(i>=0)times[mode].push(performance.now()-t)
 }
 const median=times.map(a=>a.sort((x,y)=>x-y)[iterations>>1])
 console.log({maillages:items.length,cpp,s:view.s,smooth,ms_js_cpp:median})
}
assert.ok(await preparerFinition(file(root+'finition.wasm')))
// Une première face couvre plus de 57 344 cellules. Une erreur située
// derrière cette face doit encore faire refuser TOUT le dessin.
const huge={v:new Float64Array([0,0,45,7000,0,90,0,7000,15]),q:new Uint16Array([0,1,2]),floor:0}
const scene=setup([{m:huge}],640,640,1,0)
const broken={...huge,q:new Uint16Array([0,1,2,0,1,3])}
assert.equal(batiRapide(scene,broken,null,0,0,1,false,false),false)
assert.ok(!scene.id.some(Boolean)&&!scene.Z.some(Boolean)&&!scene.shade.some(Boolean))
assert.ok(batiRapide(scene,huge,null,0,0,1,true,false))
assert.ok(scene.id.reduce((s,n)=>s+n,0)>57344)
scene.id.fill(0);scene.Z.fill(0);scene.shade.fill(0)
compare([{m:huge}],scene,true)
// L'interruption peut survenir au milieu d'une face ou d'une ligne, avec
// des sommets corrigés et deux faces à des altitudes très proches.
const overlap={floor:0,v:new Float64Array([-4000,-4000,45,4000,-4000,90,-4000,4000,15,4000,4000,20]),
 q:new Uint16Array([0,1,2,1,3,2,2,1,0])}
const tilted=setup([{m:overlap}],863,738,.87,.342)
tilted.sx=426.75;tilted.sy=389.17
const big=[{m:overlap,heights:new Float32Array([45.1,89.823,15,20])},{m:overlap}]
compare(big,tilted,true)
compare(big,tilted,false)
assert.equal(summary.replis,0)
const small={...huge,v:huge.v.map(x=>x*.013)}
const halls=setup([{m:small}],96,130,1.8,.73,82)
halls.Z.fill(200)
compare([{m:small,id:20718164},{m:small,id:20718450}],halls,false)
for(const name of ['toits/c/3_3.bin','mns/8166/5729.bin']){
 const items=read(name)
 for(const item of items)if(item.id%3===0)item.heights=soften(item.m)
 for(const s of [.45,1.65,5.3]){
  const view=setup(items,640,920,s,.43)
  compare(items,view,s>.8,13)
 }
}
if(!process.argv.includes('--bench')){
 for(const cat of ['mns','toits']){
  const all=ls(root+'data/'+cat,{recursive:true}).sort().filter(x=>x.endsWith('.bin'))
  for(let i=0;i<all.length;i++){
   const items=read(cat+'/'+all[i])
   if(!items.length)continue
   for(const {m} of items){summary.maillages++;summary.triangles+=m.q.length/3}
   const view=setup(items,380,420,cat==='mns'&&!all[i].startsWith('z/')?.15:.85,i*.29)
   compare(items,view,i%2===0)
  }
  console.log(cat,summary)
 }
 assert.equal(summary.maillages,157628)
 assert.equal(summary.triangles,6052383)
 assert(summary.cpp>157000&&summary.cellules>0)
}
