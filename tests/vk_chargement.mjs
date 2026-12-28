import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {ouvrirGeometrie} from '../app/src/main/assets/atlas/geometrie.js'
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {tileFeatures}=await import('../app/src/main/assets/atlas/atlas.js')
const root=new URL('../app/src/main/assets/atlas/',import.meta.url)
assert(await ouvrirGeometrie(readFileSync(new URL('geometrie.wasm',root))))
const old=()=>null
const times=[]
for(const folder of ['plan','bati']){
 const path=new URL('data/'+folder+'/',root)
 const key=folder==='plan'?'plan':'batiments'
 // Une tuile sur dix, et un quart central de sa largeur et hauteur.
 const tiles=readdirSync(path,{recursive:true}).sort().filter(n=>n.endsWith('.bin')).filter((_,i)=>!(i%10)).map(name=>{
  const ids=name.slice(0,-4).split('/').map(Number)
  const [z,x,y]=folder==='plan'?ids:[14,...ids]
  const data=gunzipSync(readFileSync(new URL(name,path)))
  const list=tileFeatures(mvt(data)[key],z,x,y,old)
  const a=Math.min(...list.map(v=>v.b[0])),b=Math.max(...list.map(v=>v.b[2]))
  const c=Math.min(...list.map(v=>v.b[1])),d=Math.max(...list.map(v=>v.b[3]))
  return {z,x,y,data,l:a+.375*(b-a),r:a+.625*(b-a),t:c+.375*(d-c),u:c+.625*(d-c)}
 })
 function run(ref){
  const debut=performance.now()
  let count=0,visible=0,sum=0
  for(const {z,x,y,data,l,r,t,u} of tiles){
   const list=tileFeatures(mvt(data)[key],z,x,y,ref?old:undefined)
   count+=list.length
   for(const f of list){
    if(f.b[0]>r||f.b[1]>u||f.b[2]<l||f.b[3]<t)continue
    visible++
    for(const ring of f.lines)for(const p of ring)sum+=p.x+p.y
   }
  }
  return {t:performance.now()-debut,count,visible,sum}
 }
 const js=[],cpp=[]
 let count,visible
 for(let i=0;i<12;i++){
  const a=run(i%2),b=run(!(i%2))
  assert.equal(a.count,b.count);assert.equal(a.visible,b.visible);assert.equal(a.sum,b.sum)
  count=a.count;visible=a.visible
  if(i>=2){js.push(i%2?a.t:b.t);cpp.push(i%2?b.t:a.t)}
 }
 const p50=t=>t.slice().sort((a,b)=>a-b)[4]
 times.push({folder,tiles:tiles.length,count,visible,js_ms:p50(js),cpp_ms:p50(cpp),js,cpp})
}
console.log(JSON.stringify(times,null,2))
