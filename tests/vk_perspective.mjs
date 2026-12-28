// Sans argument : scène de test autonome. En option : répertoire de captures
// contenant scene.bin et frame00.bin ... produits par vk_webgl.py.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {soft,focal} from '../app/src/main/assets/atlas/projection.js'
import {preparerPerspective,lampesProches,facadesProjetees} from '../app/src/main/assets/atlas/perspective.js'
import {preparerVoirie} from '../app/src/main/assets/atlas/voirie-native.js'
import {paquetImage} from '../app/src/main/assets/atlas/paquet-pieton.js'
const read=file=>readFileSync(new URL('../app/src/main/assets/atlas/'+file,import.meta.url))
const dossier=process.argv[2]
function toile(width,height,data){
 return {width,height,calls:0,getContext(){
  return {getImageData:(x,y,w,h)=>{
   assert.equal(x,0);assert.equal(w,width)
   this.calls++
   return {data:data.subarray(y*w*4,(y+h)*w*4)}
  }}
 }}
}
function capture(){
 const raw=readFileSync(join(dossier,'scene.bin'))
 const h=new Uint32Array(raw.buffer,raw.byteOffset,14)
 let o=56
 function section(n){
  const v=new Float32Array(raw.buffer,raw.byteOffset+o,n/4)
  o+=n
  return v
 }
 const data=section(h[0]),glass=section(h[1])
 const maps=[]
 for(let i=2;i<14;i+=2){
  const n=h[i]*h[i+1]*4
  if(n)maps[(i-2)/2]=toile(h[i],h[i+1],raw.subarray(o,o+n))
  o+=n
 }
 assert.equal(o,raw.length)
 const scene={m:{sky:{}},maps,data,glass,x:0,y:0,wallVersion:0,pavingVersion:0,revision:0}
 const frames=Array.from({length:7},(_,i)=>{
  const raw=readFileSync(join(dossier,'frame'+String(i).padStart(2,'0')+'.bin'))
  const a=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
  scene.innerUV=[a[14],a[15]];scene.placage=[a[16],a[17]];scene.m.sky.night=a[5]
  return {w:a[0],h:a[1],cam:{x:a[2],y:a[3],z:a[4],a:Math.atan2(a[7],a[6]),pitch:Math.atan2(a[9],a[8])},dynamic:a.subarray(46)}
 })
 return {scene,frames}
}
function temoin(){
 const maps=Array.from({length:6},(_,i)=>{
  const w=i===5?1024:128,d=new Uint8ClampedArray(4*w*w)
  for(let k=0;k<d.length;k++)d[k]=(k*71+Math.floor(k/127)+i*33)&255
  return toile(w,w,d)
 })
 const vertices=[],glass=[],dynamic=[]
 for(let j=0;j<320;j++){
  const t=[0,1,2,3,4,5,6,7,9,13,-.32][j%11],o=t<0?glass:j%9===1?dynamic:vertices
  const x=(j%20-10)*.2,y=j%13===0?-.04:-1-j/120,z=1+(Math.floor(j/20)-8)*.16
  for(const [a,b] of [[0,0],[.28,0],[0,.24]])
   o.push(x+a,y-.2*a,z+b,.44,.84,.945,.41+a,.45+b,t)
 }
 const scene={x:0,y:0,m:{sky:{night:.75}},data:Float32Array.from(vertices),glass:Float32Array.from(glass),
  innerUV:[.5,.5],placage:[.03,.12],maps,revision:0,wallVersion:0,pavingVersion:0}
 const frames=Array.from({length:7},(_,i)=>({w:320,h:180,cam:{x:0,y:0,z:1.55,a:i*.03,pitch:i*.04},dynamic:Float32Array.from(dynamic)}))
 return {scene,frames}
}
const {scene,frames}=dossier?capture():temoin()
const ctx={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(){}}
function rendu(natif){
 let rgba
 const moteur=soft({...ctx,putImageData:out=>{rgba=out.data}},natif)
 return {moteur,image({cam,w,h,dynamic}){
  scene.dynamic=dynamic
  const t=process.cpuUsage()
  moteur.draw(scene,cam,w,h,focal(w,h))
  const elapsed=process.cpuUsage(t)
  return {ms:(elapsed.user+elapsed.system)/1000,rgba}
 }}
}
const js=rendu(false),cpp=rendu(true)
assert(await preparerVoirie(read('voirie.wasm')))
assert.equal(await preparerPerspective(new Uint8Array(4)),false)
assert(await preparerPerspective(read('perspective.wasm')))
let pixels=0
function comparer(i){
 const a=js.image(frames[i]),b=cpp.image(frames[i])
 assert(cpp.moteur.wasm)
 assert.equal(a.rgba.length,b.rgba.length)
 let bad=0,first=-1
 for(let k=0;k<a.rgba.length;k++)if(a.rgba[k]!==b.rgba[k]){if(first<0)first=k;bad++}
 assert.equal(bad,0,'pose '+i+' écarts '+bad+' premier octet '+first+' '+a.rgba[first]+' vs '+b.rgba[first])
 pixels+=a.rgba.length/4
 return [a.ms,b.ms]
}
const froid=comparer(0)
console.log({froid})
const lectures=scene.maps.map(m=>m.calls)
const poses=frames.map((_,i)=>comparer(i))
assert.deepEqual(scene.maps.map(m=>m.calls),lectures)
const mediane=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)]
console.log({triangles:scene.data.length/27,poses:poses.length,pixels,medianeCpuMsJs:mediane(poses.map(r=>r[0])),medianeCpuMsCpp:mediane(poses.map(r=>r[1]))})
scene.wallVersion++;scene.revision++
comparer(3)
scene.maps.forEach((m,i)=>assert.equal(m.calls>lectures[i],i===3))
js.moteur.drop();cpp.moteur.drop()
if(!dossier){
 globalThis.Path2D=class{}
 const {facadesClassiques}=await import('../app/src/main/assets/atlas/scene.js')
 const murs=Array.from({length:5137},(_,i)=>{
  const x=i%80-40,y=Math.floor(i/80)-32,h=5+i%20
  return {a:[x,y,1],b:[x+4,y-.5,1],A:[x,y,h],B:[x+4,y-.5,h],len:Math.hypot(4,.5),base:i%2?[512,320]:null}
 })
 scene.lamps=Array.from({length:2048},(_,i)=>[i%20-10,Math.floor(i/20)-40,i])
 for(const {cam,w,h} of frames){
  const f=focal(w,h)
  assert.deepEqual(facadesProjetees(murs,cam,w,h,f),facadesClassiques(murs,cam,w,h,f))
  const ref=paquetImage({...scene,lamps:scene.lamps},cam,w,h,f,0)
  const v=paquetImage({...scene,lampesProches:(c,out)=>lampesProches(scene,c,out)},cam,w,h,f,0)
  assert.deepEqual(v,ref)
 }
 console.log('Façades et lampes identiques, y compris les égalités.')
}
if(!dossier){
 const {Scene,maillageClassique}=await import('../app/src/main/assets/atlas/scene.js')
 const {maillageProche}=await import('../app/src/main/assets/atlas/perspective.js')
 function grille(natif,x,y){
  const scene=Object.assign(Object.create(Scene.prototype),{x,y,m:{X:x,Y:y},n:27,va:new Float32Array(810000)})
  scene.va.fill(42,0,27)
  let appels=0
  const terrain=(u,v)=>{appels++;return Math.sin(u*.32)+Math.cos(v*.37)+Math.floor(.1*v)*.01}
  const args=[scene,terrain,x-115,y-115,230/208,115]
  const debut=process.cpuUsage()
  if(natif)assert(maillageProche(...args))
  else maillageClassique(...args)
  const temps=process.cpuUsage(debut)
  return {donnees:scene.va.subarray(0,scene.n),appels,ms:(temps.user+temps.system)/1000}
 }
 for(const [x,y] of [[418,-1046],[234,-133],[-31.25,609.18]]){
  const ref=grille(false,x,y),test=grille(true,x,y)
  assert.equal(ref.donnees.length,test.donnees.length)
  for(let i=0;i<ref.donnees.length;i++)if(!Object.is(ref.donnees[i],test.donnees[i]))assert.fail('Nombre différent '+i)
  assert(test.appels<ref.appels*.26)
  console.log({x,y,flottants:test.donnees.length,appels:[ref.appels,test.appels],cpuMs:[ref.ms,test.ms]})
 }
}
