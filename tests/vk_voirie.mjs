// Les coordonnées réellement données à Path2D doivent être identiques avant
// et après le portage, y compris les interruptions de trait en limite de tuile.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {preparerVoirie,axeNatif,contourNatif} from '../app/src/main/assets/atlas/voirie-native.js'
import {contourClassique,contour} from '../app/src/main/assets/atlas/chaussees.js'
import {ajouterRaccords} from '../app/src/main/assets/atlas/raccords-chaussee.js'
class Liste {
 a=[]
 moveTo(x,y){this.a.push(1,x,y)}
 lineTo(x,y){this.a.push(2,x,y)}
 quadraticCurveTo(x,y,u,v){this.a.push(3,x,y,u,v)}
 closePath(){this.a.push(4)}
}
globalThis.Path2D=Liste
const {axeClassique,linework}=await import('../app/src/main/assets/atlas/voirie.js')
const read=file=>readFileSync(new URL('../app/src/main/assets/atlas/'+file,import.meta.url))
const fixture={xy:[[0,0],[4,2],[5,4],[12,3],[16,5],[0,0]],cell:[0,0,16,16],junctions:[2]}
const initial=new Liste()
contour(initial,fixture,fixture.xy,true)
const initialAxe=linework(fixture).path.a
assert.equal(await preparerVoirie(new Uint8Array(4)),false)
assert.equal(await preparerVoirie(read('voirie.wasm')),true)
const suivant=new Liste()
contour(suivant,fixture,fixture.xy,true)
assert.deepEqual(initial.a,suivant.a)
assert.deepEqual(initialAxe,linework({...fixture}).path.a)
assert.equal(axeNatif(new Liste(),{...fixture,rail:'tram'}),false)
assert.equal(axeNatif(new Liste(),{...fixture,kind:'bridge'}),false)
assert.equal(axeNatif(new Liste(),{xy:Array(8193).fill([0,1])}),false)
let axes=0,anneaux=0,sommets=0,commandes=0,horsLimite=0
const cas=[]
function comparer(ref,calc,id){
 const a=ref.a,b=calc.a
 assert.equal(a.length,b.length,id)
 for(let i=0;i<a.length;i++){
  if(a[i]!==b[i])assert.fail(id+' commande '+i+' '+a[i]+' ≠ '+b[i])
 }
 commandes+=a.length
}
function asphalte(r){
 for(const ring of [r.xy,...r.holes||[]]){
  const n=ring.length-(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?1:0)
  if(n<3||n>8192){horsLimite++;continue}
  for(const bord of [false,true]){
   const ref=new Liste(),calc=new Liste()
   contourClassique(ref,r,ring,bord,n)
   assert(contourNatif(calc,r,ring,bord,n))
   comparer(ref,calc,r.id)
  }
  if(!r.raccord&&n>=12&&cas.length<510)cas.push([r,ring,n])
  anneaux++;sommets+=n
 }
}
function route(r){
 const calc=new Liste()
 if(!axeNatif(calc,r))return
 const ref=new Liste()
 axeClassique(ref,r)
 comparer(ref,calc,r.id)
 axes++;sommets+=r.xy.length
}
const keys=JSON.parse(read('data/sols/index.json')).cells
const seen=new Set()
for(const key of keys){
 for(const r of JSON.parse(gunzipSync(read('data/sols/'+key+'.bin')))){
  if((!r.motor&&r.kind!=='asphalte')||seen.has(r.uid))continue
  seen.add(r.uid)
  if(r.kind==='asphalte')asphalte(r)
  else if(r.xy)route(r)
 }
}
const ajouts=[]
ajouterRaccords(ajouts,[-40000,-40000,40000,40000])
for(const r of ajouts)asphalte(r)
assert.equal(keys.length,322)
assert(axes>0&&anneaux>0)
console.log({cellules:keys.length,axes,anneaux,sommets,commandes,horsLimite,raccords:ajouts.length})
// Géométrie seule : JS et C++ empruntent les mêmes écritures de contrôle.
const p={
 sum:0,
 lineTo(x,y){this.sum+=x+y},moveTo(x,y){this.sum+=x+y},
 quadraticCurveTo(x,y,u,v){this.sum+=x+y+u+v},closePath(){}
}
const cpu=()=>{const t=process.cpuUsage();return t.user+t.system}
function mesurer(fn){
 p.sum=0
 const t=cpu()
 for(const [r,ring,n] of cas)fn(p,r,ring,true,n)
 return [(cpu()-t)/1000,p.sum]
}
const js=[],cpp=[]
for(let i=0;i<11;i++){
 const a=i%2?mesurer(contourClassique):mesurer(contourNatif)
 const b=i%2?mesurer(contourNatif):mesurer(contourClassique)
 assert.equal(a[1],b[1])
 if(i>1){js.push((i%2?a:b)[0]);cpp.push((i%2?b:a)[0])}
}
const median=l=>l.sort((a,b)=>a-b)[4]
console.log({anneaux:cas.length,sommets:cas.reduce((t,v)=>t+v[2],0),medianeJS:median(js),medianeCpp:median(cpp)})
