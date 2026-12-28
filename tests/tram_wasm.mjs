// Exercice hors ligne du point d'entrée de reseau.js. L'instanciation WASM
// termine volontairement après le GTFS, avant le premier calcul.
import assert from 'node:assert/strict'
import {readFileSync as lire} from 'node:fs'
import {loadTram} from '../app/src/main/assets/atlas/tram/simulation.js'
import {positionner} from '../app/src/main/assets/atlas/tram/positions.js'
const racine=new URL('../app/src/main/assets/atlas/tram/',import.meta.url)
const data=JSON.parse(lire(new URL('circulations.json',racine)))
const js=await loadTram(data,false)
const attente=globalThis.fetch
const recus=[]
globalThis.fetch=async url=>{
  if(url.href===new URL('tram.wasm',racine).href){
    await new Promise(resolve=>setTimeout(resolve,30))
    recus.push('module')
  }else{
    assert(url.href.startsWith(racine.href+'circulations.'))
    recus.push('service')
  }
  return new Response(lire(url))
}
const cpp=await loadTram()
globalThis.fetch=attente
assert.equal(recus[0],'service')
assert.equal(recus.at(-1),'module')
assert.equal(cpp.calcul.moteur,'C++ / WebAssembly')
assert.equal(cpp.calcul.voies,data.paths.length)
assert.equal(cpp.calcul.reperes,0)
assert.equal(cpp.state(js.defaultDate,36000).length,37)
assert.equal(cpp.calcul.reperes,37)
assert(cpp.calcul.profils>0)
const bad=await loadTram(data,new Uint8Array(4))
assert.equal(bad.calcul.moteur,'JavaScript')

let etats=0,poses=0,releves=0
function verifier(d,t){
  const a=js.state(d,t),b=cpp.state(d,t)
  assert.equal(a.length,b.length)
  const choisi=Math.floor(etats/37)%37
  for(let i=0;i<a.length;i++){
    const u=a[i],v=b[i]
    // Tous les champs visibles, y compris vitesse, accélération,
    // régulation, horaires et angle. Les références privées sont distinctes.
    for(const k of Object.keys(u))assert.equal(v[k],u[k],d+' '+t+' '+u.id+' '+k)
    etats++
    if(i===choisi||i===0)for(const delta of [-15,0,15]){
      assert.deepEqual(cpp.sample(v,delta),js.sample(u,delta))
      poses++
    }
  }
}
for(const date of js.dates){
  for(const t of [0,10799.99,10800,30600.375,63309.25,86399])verifier(date,t)
}
for(let t=.25;t<86400;t+=37)verifier(js.defaultDate,t)
for(const line of js.lines){
  for(const path of line.paths)for(let k=0;k<path.length;k+=29){
    const [x,y]=path[k]
    for(const bearing of [null,35,245]){
      const row={line:line.id,id:'1001',bearing,timestamp:123}
      const project=()=>[x+1.5,y-1]
      const a=positionner(row,js,project),b=positionner(row,cpp,project)
      for(const field of Object.keys(a))if(field!=='sample')assert.equal(b[field],a[field])
      for(const offset of [-16,0,16])assert.deepEqual(a.sample(offset),b.sample(offset))
      releves++
    }
  }
}
assert.equal(cpp.calcul.replis,0)
assert(cpp.calcul.articulations>0 && cpp.calcul.projections>=releves)
console.log({etats,poses,releves,...cpp.calcul})
