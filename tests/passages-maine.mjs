import assert from 'node:assert/strict'
import {passagesMaine,traverseesMaine,separationsMaine,prioritesMaine,remplaces} from '../app/src/main/assets/atlas/passages-maine.js'
import {measured} from '../app/src/main/assets/atlas/reservations.js'
const covers=measured(passagesMaine)
assert.equal(remplaces.size,traverseesMaine.length)
assert.deepEqual([...new Set(passagesMaine.map(q=>q.site))],[7,14,16,17,21,'a21','a34','a37'])
assert.equal(traverseesMaine.flatMap(q=>q.stripes).length,128)
assert.equal(separationsMaine.length,6)
assert.equal(prioritesMaine.flatMap(q=>q.stripes).length,26)
function separate(a,b){
 for(const ring of [a,b])for(let i=0;i<2;i++){
  const [u,v]=ring[i],[x,y]=ring[i+1],project=([p,q])=>(p-u)*(y-v)-(q-v)*(x-u)
  const l=a.map(project),r=b.map(project)
  if(Math.max(...l)<=Math.min(...r)||Math.max(...r)<=Math.min(...l))return true
 }
 return false
}
const seen=[]
for(const q of passagesMaine){
 const [a,b]=q.xy
 assert(covers((a[0]+b[0])/2,(a[1]+b[1])/2,.1,new Set([q.type])))
 for(const stripe of q.stripes){
  const [[x,y],,[u,v],[p,r]]=stripe
  const w=Math.hypot(p-x,r-y)
  assert(w>.15&&w<.50&&Math.hypot(p-u,r-v)>.4)
  if(q.type!=='hatch'){
   for(const [id,previous] of seen)assert(separate(previous,stripe),id+' / '+q.id)
   seen.push([q.id,stripe])
  }
 }
}
console.log('8 cadrages, 19 traversées, 128 bandes et 26 carrés de priorité sans recouvrement, 6 traits de séparation')
