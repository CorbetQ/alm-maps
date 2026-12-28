// Relecture du paquet exact avec le raster JavaScript de production.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {projeterSurvol} from '../app/src/main/assets/atlas/survol-raster.js'
import {paquetSurvol,lireSurvol} from '../app/src/main/assets/atlas/paquet-survol.js'

const dir=process.argv[2],runs=Number(process.argv[3]||8)
mkdirSync(dir,{recursive:true})
// Test synthétique reproductible même sans Chromium. Largeur, masque et
// hauteur non multiples des tuiles GPU. L'étiquette du verre ne remplace
// jamais celle de la surface derrière, même à la nuit tombée.
const W=43,H=37,n=W*H
const list=[{W:2,H:2,data:new Uint8Array([33,85,155,255,255,139,112,0,180,210,204,120,67,103,170,255])}]
const tri=(x,y,d,code,rgb,t)=>[x,y,d,x+31,y,d,x,y+29,d,rgb,code,t,0,0,1,0,0,1]
const v=new Float32Array([
 ...tri(-6,-3,15,-1,0x236747,0),
 ...tri(1,1,12,4,0x934567,0),
 ...tri(5,2,18,7,0xffffff,1),
 ...tri(8,3,18.1,-1,0x684290,-.43),
 ...tri(15,9,16,8,0x569875,0),
 ...tri(21,11,17,0,0x128398,0)
])
for(const bit of [false,true]){
 const mask=bit?new Uint8Array(Math.ceil(n/8)):null
 if(mask)mask[0]=255
 const sample=[{v,list},W,H,new Uint32Array(n).fill(0xff889911),new Uint32Array(n).fill(19),new Float32Array(n),bit?1:0,mask]
 const bytes=paquetSurvol(...sample)
 writeFileSync(join(dir,(bit?'vitrine':'verre')+'.model'),bytes)
 assert.throws(()=>lireSurvol(bytes,sample[3],sample[4],sample[5],mask),RangeError)
 assert.throws(()=>paquetSurvol({...sample[0],v:v.subarray(1)},...sample.slice(1)),RangeError)
}

// Aucun groupe ne doit être soumis quand les maillages sont vides
// ou que tous les triangles ont été éliminés par la fenêtre de projection.
for(const [file,mesh] of [['vide',[]],['hors-champ',tri(-55,-44,7,3,0x68a886,0)]]){
 const mask=new Uint8Array(Math.ceil(n/8)).fill(123)
 const sample=[{v:new Float32Array(mesh),list:[]},W,H,new Uint32Array(n).fill(0xff889911),
  new Uint32Array(n).fill(19),new Float32Array(n).fill(2.75),0,mask]
 writeFileSync(join(dir,file+'.model'),paquetSurvol(...sample))
}

for(const file of readdirSync(dir).filter(x=>x.endsWith('.model')).sort()){
 const src=readFileSync(join(dir,file))
 const b=src.buffer,off=src.byteOffset
 const [magic,W,H,N,T,flag,,words]=new Uint32Array(b,off,8)
 assert.equal(magic,0x31564c41);assert.equal(words*4,src.byteLength)
 const night=new Float32Array(b,off+24,1)[0]
 const n=W*H,count=n*3+(flag?Math.ceil(n/32):0)
 const v=new Float32Array(b,off+4*(8+count),N*18)
 const list=Array.from({length:T},(_,i)=>{
  const [W,H,start]=new Uint32Array(b,off+4*(8+count+N*18+i*3),3)
  return {W,H,data:new Uint8Array(b,off+start*4,W*H*4)}
 })
 const detail={v,list},pix=new Uint32Array(n),pick=new Uint32Array(n),front=new Float32Array(n)
 const mask=flag?new Uint8Array(Math.ceil(n/8)):null
 const raw=src.subarray(32,32+count*4)
 lireSurvol(raw,pix,pick,front,mask)
 const args=[detail,W,H,pix,pick,front,night,mask]
 assert.equal(Buffer.compare(src,paquetSurvol(...args)),0)
 const times=[]
 for(let i=-3;i<runs;i++){
  lireSurvol(raw,pix,pick,front,mask)
  const t=performance.now()
  projeterSurvol(...args)
  if(i>=0)times.push(performance.now()-t)
 }
 const dst=join(dir,file.slice(0,-6))
 writeFileSync(dst+'.result',paquetSurvol(...args).subarray(32,32+count*4))
 writeFileSync(dst+'.json',JSON.stringify({name:file.slice(0,-6),W,H,triangles:N,textures:T,night,js:times,node:process.version}))
}
