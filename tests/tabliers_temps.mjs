// Vérification graphique des traits clairs sur le tablier isolé.
// Comparer trois échelles en conservant la même caméra et les mêmes options.
// Les seuls générateurs de marquage ne tiennent pas compte de la date.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const atlas=fileURLToPath(new URL('../app/src/main/assets/atlas/',import.meta.url))
const {voirieTemps}=await import(atlas+'voirie-temps.js')
const {preparerOuvrages}=await import(atlas+'raccords-ouvrages.js')
const {construireReseau}=await import(atlas+'corridors.js')
const {reseauxTemps}=await import(atlas+'reseaux-temps.js')
const {terrains}=await import(atlas+'terrains-temps.js')
const {plane}=await import(atlas+'atlas.js')
const lire=k=>fs.readFileSync(atlas+'data/'+k)
const liste=k=>JSON.parse(gunzipSync(lire(k)))
const rows=liste('ouvrages.bin')
preparerOuvrages(rows)
construireReseau(rows)
const flat=rows.filter(r=>!['wall','deck','apron','grass'].includes(r.kind))
const model=rows.filter(r=>['bridge','deck','wall','apron','tunnel','covered'].includes(r.kind)||r.z)
const data=new Map()
for(const tuile of JSON.parse(lire('sols/index.json')).cells.sort()){
 for(const r of liste('sols/'+tuile+'.bin'))if(r.motor)data.set(r.uid,r)
}
const all=[...data.values()]
const roads=all.filter(v=>v.kind!=='bridge'&&(!v.underground||v.kind==='tunnel'||v.underground==='building_passage'))
const {roadworks}=await import(atlas+'ouvrages.js')
const tests=[]
for(const an of [1900,1925,1950,1965]){
 const F=voirieTemps({highways:{flat,model},street:{all,roads}},an)
 reseauxTemps(an,plane).filtrer(F);terrains(plane,an).nettoyer(F)
 const bridges=F.highways.model.filter(r=>r.kind==='bridge'&&!r.rail&&r.k>=3)
 for(const r of bridges){
  const {id,xy}=r,[X,Y]=xy[xy.length>>1],ref=r.z?.[xy.length>>1]||30
  const W=192,T=320,H=176
  const simulated=[]
  for(const s of [.56,.67,.9]){
   const m={X,Y,s,sa:0,ca:1,sp:.6,cp:.8,layers:{recorded:true,streets:true}}
   const Z=new Float32Array(W*T)
   const hex=k=>k
   const out=roadworks({works:structuredClone([r]),m,W,H,T,s,sx:W/2-X*s,sy:T/2-Y*s,Z,src:new Uint8ClampedArray(W*T*4),ref,get:()=>ref-5,exag:1,hex})
   const pix=new Uint32Array(W*H)
   out.paint(pix,pix.slice(),new Float32Array(W*H).fill(-1e6))
   let n=0
   for(const v of pix)if(v===0xfff8e6)n++
   simulated.push(n)
  }
  if(simulated[1]>0&&simulated[0]===0&&simulated[2]===0)tests.push({an,id,X,Y,pixels:simulated,n:r.n,nom:r.name||r.ref||''})
 }
 console.log(an,bridges.length,tests.filter(t=>t.an===an).length)
 assert(bridges.length>100,'Échantillon incomplet pour '+an)
}
assert.deepEqual(tests,[],'Marquages visibles uniquement au zoom intermédiaire')
