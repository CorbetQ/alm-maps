import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync as unzip} from 'node:zlib'
import {ajusterVersants, readMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {indexMns} from '../app/src/main/assets/atlas/controle-mns.js'
const read=k=>file(new URL('../app/src/main/assets/atlas/'+k,import.meta.url))
const buffer=k=>Uint8Array.from(unzip(read(k))).buffer
const correct=indexMns(buffer('hauteurs-mns.bin'))
const lignes=file(new URL('../versions/controles/Epoques/Reprises/Versants-4.5.csv',import.meta.url),'utf8').trim().split('\n').slice(1)
assert.equal(lignes.length,29)
const attendus=new Map()
for(const l of lignes){
 const [,id,,,train,test,av,ap,n]=l.split(';').map(Number)
 if(n){assert(train>=8&&test>=8&&ap<=av*.90);attendus.set(id,n)}
}
assert.equal(attendus.size,5)
for(const f of JSON.parse(read('data/mns/index.json'))){
 const tile=readMeshes(buffer('data/mns/'+f+'.bin'),correct)
 const control=new Map([...attendus].filter(([id])=>tile.has(id)).map(([id])=>[id,tile.get(id).v.slice()]))
 ajusterVersants(tile)
 for(const [id,original] of control){
  const {v,peak}=tile.get(id)
  const change=v.filter((z,i)=>z!==original[i])
  assert.equal(change.length,attendus.get(id))
  for(let i=0;i<v.length;i++)if(v[i]!==original[i])assert(i%3===2&&Math.abs(v[i]-original[i])<=8)
  assert.equal(peak,Math.max(...v.filter((_,i)=>i%3===2))/10)
  const once=v.slice()
  ajusterVersants(tile)
  assert.deepEqual(v,once)
  attendus.delete(id)
 }
}
assert.equal(attendus.size,0)
console.log('5 versants recalés sur les tuiles régionales et contrôlés sur points réservés')
