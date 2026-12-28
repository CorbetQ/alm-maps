import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {join} from 'node:path'
import {Paysage} from '../app/src/main/assets/atlas/paysage.js'
const root=process.argv[2]||'app/src/main/assets/atlas/deniveles'
const meta=JSON.parse(file(join(root,'grilles.json')))
const grids=['centre','angers','metro'].map(n=>({...meta[n],source:'deniveles/'+n}))
globalThis.fetch=async path=>new Response(file(join(root,path.split('/').pop())))
let count=0,max=0
for(const [index,g] of grids.slice(0,2).entries()){
 const x1=g.x+(g.width-1)*g.step,y1=g.y+(g.height-1)*g.step
 for(const [x,y,dx,dy,n] of [[g.x,g.y,1,0,x1-g.x],[g.x,g.y,0,1,y1-g.y],[x1,g.y,0,1,y1-g.y],[g.x,y1,1,0,x1-g.x]]){
  const promises=[]
  const o=Object.assign(Object.create(Paysage.prototype),{
   grids,map:{layers:{relief:true},pitch:.83,s:2},started:true,
   heightCache:new Map(),requested:new Set(),
   load(key,fn){promises.push(fn())}
  })
  o.terrain([x-1,y-1,x+dx*n+1,y+dy*n+1])
  await Promise.all(promises)
  const coarse=Object.create(Paysage.prototype)
  coarse.heights=o.heights.filter(h=>h.step===grids[index+1].step)
  assert(coarse.heights.length&&o.heights.some(h=>h.step===g.step&&h.seam))
  for(let i=0;i<=n;i++){
   const X=x+i*dx,Y=y+i*dy,h=o.get(X,Y),ref=coarse.get(X,Y)
   assert(h>=10&&ref>=10)
   max=Math.max(max,Math.abs(h-ref))
   count++
  }
 }
}
assert.equal(count,50768)
assert(max<1e-8)
console.log(count,'points périphériques, écart maximal après raccord',max,'m')
