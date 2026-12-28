// Exécuter avec Node 22.12+ depuis le dépôt. La passe de référence emploie
// les fonctions du repli réel, à partir des mêmes maillages et contours.
import assert from 'node:assert/strict'
import {readFileSync as file,readdirSync as ls,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {readMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {indexMns} from '../app/src/main/assets/atlas/controle-mns.js'
import {decouper,versants} from '../app/src/main/assets/atlas/versants.js'
import {preparerFinition,decoupeRapide,profilRapide,lisserRapide,lumiereRapide} from '../app/src/main/assets/atlas/finition.js'
import {calculProfil,lisserReference,profil,soften,orientation} from '../app/src/main/assets/atlas/profil.js'
import {roofLight} from '../app/src/main/assets/atlas/paysage.js'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
const root='app/src/main/assets/atlas/'
const load=f=>{
 const b=gunzipSync(file(root+f))
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const sample={v:new Int32Array([0,0,10,40,0,20,40,40,15]),q:new Uint16Array([0,1,2])}
assert.equal(lisserRapide(sample),null)
assert.ok(await preparerFinition(file(root+'finition.wasm')))
assert.deepEqual(lisserRapide(sample),lisserReference(sample))
assert.equal(lisserRapide({...sample,q:new Uint16Array([0,1,3])}),null)
assert.equal(lisserRapide({...sample,v:new Int32Array(8193*3)}),null)
const update=indexMns(load('hauteurs-mns.bin'))
const centre=new Map()
// Le centre et les zones fines du MNS ont des découpages différents
// des tuiles d'emprises. Toujours les raccorder par identifiant IGN.
for(const category of ['toits/c','mns/z'])for(const path of ls(root+'data/'+category).filter(x=>x.endsWith('.bin'))){
 for(const [id,m] of readMeshes(load('data/'+category+'/'+path),update))centre.set(id,m)
}
const stats={decoupes:0,trianglesProduits:0,faitages:0,tuiles:0,toitures:0,triangles:0,profils:0,formes:{},lissages:0,normales:0,replis:0}
const speed=[],large=[]
// Même une toiture à la limite du paquet doit pouvoir être ajustée sans
// étendre la mémoire. 10 922 triangles, dont certains dégénérés.
{
 const v=new Int32Array(8192*3),q=new Uint16Array(32766)
 v.set([0,0,45,100,0,48,0,100,45,100,100,48])
 const m={v,q,floor:1,peak:8.7},f={p:{h:4},shape:{a:1,b:0,l:0,r:10,t:0,d:10}}
 q.set([0,1,2,1,2,3],q.length-6)
 const z=profilRapide(f,m)
 assert.ok(z)
 assert.deepEqual(z,calculProfil(f,m,null))
}

function compareCut(f,fit,m){
 const ref=decouper(f.lines[0],f.shape,fit)
 const result=decoupeRapide(f.lines[0],f.shape,fit)
 assert.deepEqual(result,ref,'Versants '+f.id)
 if(m)assert.deepEqual(versants(f,m),ref,'Maillage '+f.id)
 if(result){
  stats.decoupes++
  stats.trianglesProduits+=result.q.length/3
  stats.faitages+=result.ridges.length
 }
}
for(const kind of ['u','v','hip'])for(const sign of [-1,1]){
 const lines=[[{x:0,y:0},{x:12,y:0},{x:12,y:7},{x:0,y:7},{x:0,y:0}]]
 if(sign<0)lines[0].reverse()
 const f={lines,p:{h:4}}
 f.shape=orientation(f)
 compareCut(f,{kind,slope:.64,eave:4})
}
assert.equal(stats.decoupes,6)
stats.decoupes=stats.trianglesProduits=stats.faitages=0
const cutsOnly=process.argv.includes('--decoupes')
function cut(f,m,fit){
 if(fit&&fit.kind!=='flat'&&fit.error<=.24&&fit.rise>=.85&&fit.slope>=.16)compareCut(f,fit,m)
}

function equalFit(a,b,id){
 if(a===b)return
 if(a&&b&&a.kind===b.kind&&Object.is(a.slope,b.slope)&&Object.is(a.eave,b.eave)&&
   Object.is(a.rise,b.rise)&&Object.is(a.error,b.error))return
 assert.deepEqual(a,b,'Profil '+id)
}
function equal(a,b,id){
 if(Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength)))
   assert.deepEqual(a,b,'Sommet différent pour '+id)
}
function test(f,m){
 const {v,q}=m
 stats.toitures++
 stats.triangles+=q.length/3
 f.shape=orientation(f)
 if(cutsOnly){cut(f,m,profil(f,m));return}
 if(!m.terrasse){
  if(f.lines.length===1){
   const ref=calculProfil(f,m,null)
   let called=false
   const test=calculProfil(f,m,(f,m)=>{
    called=true
    if(m.q.length>19660)large.push([f.id,m.q.length])
    const result=profilRapide(f,m)
    if(result===undefined)stats.replis++
    else stats.profils++
    return result
   })
   equalFit(test,ref,f.id)
   const kind=test?.kind||'irrégulier'
   stats.formes[kind]=(stats.formes[kind]||0)+1
   if(called&&speed.length<800&&q.length>48)speed.push([f,m])
   if(f.id%100===0)equalFit(profil(f,m),ref,f.id)
   cut(f,m,ref)
  }
  const ref=lisserReference(m)
  const fast=lisserRapide(m)
  if(fast){stats.lissages++;equal(fast,ref,f.id)}
  else stats.replis++
  if(f.id%100===0)equal(soften(m),ref,f.id)
 }
 const a=new Float32Array(v.length),s=3.25
 for(let k=0;k<v.length;k+=3){
  a[k]=((v[k]-v[0])*2.6-(v[k+1]-v[1])*1.95)*.1+211
  a[k+1]=((v[k]-v[0])*1.95+(v[k+1]-v[1])*2.6)*.1+318
  a[k+2]=v[k+2]*.1-m.floor
 }
 const light=lumiereRapide(a,q,s)
 if(light){stats.normales++;equal(light,roofLight(a,q,s),f.id)}
 else stats.replis++
}
for(const name of ls(root+'data/bati',{recursive:true}).sort().filter(x=>x.endsWith('.bin'))){
 const [x,y]=name.slice(0,-4).split('/').map(Number)
 const layer=mvt(new Uint8Array(load('data/bati/'+name))).batiments
 const path='data/mns/'+name
 const regional=existsSync(root+path)?readMeshes(load(path),update):new Map()
 for(const f of tileFeatures(layer,14,x,y)){
  const mesh=regional.get(f.id)||centre.get(f.id)
  if(mesh)test(f,mesh)
 }
 if(++stats.tuiles%50===0)console.log(stats.tuiles,stats.toitures)
}
console.log(stats)
assert.equal(stats.toitures,157628)
assert(stats.decoupes>1000&&stats.faitages>stats.decoupes)
if(cutsOnly)process.exit(0)
assert(stats.profils>50000 && stats.lissages>150000 && stats.normales>150000)
assert.equal(stats.replis,0)
assert.ok(large.length)
console.log('Profils au-delà de l’ancienne limite (bâtiment, indices)',large)
assert.deepEqual(Object.keys(stats.formes).sort(),['flat','hip','irrégulier','u','v'])
const times=[[],[]]
for(let i=-5;i<13;i++)for(let r=0;r<2;r++){
 const cpp=(i+r)&1
 const t=performance.now()
 for(const [f,m] of speed){
  calculProfil(f,m,cpp?profilRapide:null)
  if(cpp){lisserRapide(m);lumiereRapide(m.v,m.q,5)}
  else{lisserReference(m);roofLight(m.v,m.q,5)}
 }
 if(i>=0)times[cpp].push(performance.now()-t)
}
console.log('Lot hors cache, copies incluses',speed.length,'médianes JS et Wasm (ms)',times.map(a=>a.sort((x,y)=>x-y)[6]))
