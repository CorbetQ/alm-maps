import assert from 'node:assert/strict'
import {passagesMaine,remplaces} from '../app/src/main/assets/atlas/passages-maine.js'
import {measured} from '../app/src/main/assets/atlas/reservations.js'
const covers=measured(passagesMaine)
assert.equal(remplaces.size,passagesMaine.length)
assert.deepEqual([...new Set(passagesMaine.map(q=>q.site))],[7,14,16,17,21])
assert.equal(passagesMaine.flatMap(q=>q.stripes).length,51)
for(const q of passagesMaine){
 const [a,b]=q.xy
 assert(covers((a[0]+b[0])/2,(a[1]+b[1])/2,.1,new Set(['crosswalk'])))
 const [p,r]=q.stripes[0],x=p[1]-r[1],y=r[0]-p[0]
 const ranges=q.stripes.map(stripe=>{
  const t=stripe.map(([i,j])=>i*x+j*y)
  const w=(Math.max(...t)-Math.min(...t))/Math.hypot(x,y)
  assert(w>.30&&w<.50)
  return [Math.min(...t),Math.max(...t)]
 }).sort((a,b)=>a[0]-b[0])
 for(let i=1;i<ranges.length;i++)assert(ranges[i-1][1]<ranges[i][0],String(q.id))
}
console.log('5 cadrages, 8 traversées, 51 bandes mesurées, séparées et réservées')
