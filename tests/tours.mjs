import {strict as assert} from 'node:assert'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
import {idsTours,tours} from '../app/src/main/assets/atlas/atelier-tours.js'

assert.deepEqual(idsTours,[19824755,21066878])
const sites=[[129.76,-759.43],[540,-1034]]
const rot=.54
function scene(i,scale,aerial=true,selected=null){
 const [x,y]=sites[i],points=[]
 const z=Object.assign(new Formes(),{
  aerial,ca:Math.cos(rot),sa:Math.sin(rot),R:134,code:17,
  codes:new Map([[idsTours[0],93],[idsTours[1],94]]),m:{s:scale,selected},
  level:()=>-.82,
  inView:(X,Y,r)=>Math.hypot(X-x,Y-y)<r,
  close:(X,Y,r)=>Math.hypot(X-x,Y-y)<r,
  tri(a,b,c,k){
   assert.ok([...a,...b,...c,k].flat().every(Number.isFinite))
   if(aerial)assert.equal(this.code,93+i)
   points.push([a,b,c])
  }
 })
 const drawn=tours(z)
 assert.equal(z.code,17)
 assert.deepEqual(drawn,aerial&&selected===idsTours[i]?[]:[idsTours[i]])
 return points
}
function ceiling(points,i,u,v){
 const X=sites[i][0]+Math.cos(rot)*u-Math.sin(rot)*v
 const Y=sites[i][1]+Math.sin(rot)*u+Math.cos(rot)*v
 let max=-Infinity
 for(const [a,b,c] of points){
  const x=b[0]-a[0],y=b[1]-a[1],w=c[0]-a[0],d=c[1]-a[1],den=x*d-y*w
  if(Math.abs(den)<1e-8)continue
  const p=((X-a[0])*d-(Y-a[1])*w)/den,q=((Y-a[1])*x-(X-a[0])*y)/den
  if(p>=0&&q>=0&&p+q<=1)max=Math.max(max,a[2]+p*(b[2]-a[2])+q*(c[2]-a[2])+.82)
 }
 return max
}
for(const i of [0,1]){
 const counts=[]
 for(const s of [.48,1.3,3.8,7.2,0]){
  const points=scene(i,s,s!==0)
  counts.push(points.length)
  assert.ok(points.length>1500&&points.length<65000)
  const h=(u,v)=>ceiling(points,i,u,v)
  if(i===0){
   assert.ok(h(-4,-14)>=35&&h(-4,-14)<39)
   assert.ok(h(18,-19.5)>14&&h(18,-19.5)<16)
   assert.ok(h(3,23)>19&&h(3,23)<22)
  }else{
   assert.ok(h(-9,41)>34&&h(-9,41)<39)
   assert.ok(h(21,-47)>26&&h(21,-47)<30)
   assert.ok(h(-18,-16)>20&&h(-18,-16)<23)
   assert.ok(h(-29,-54)>7&&h(-29,-54)<8)
   assert.ok(h(4,-4)<0&&h(12,26)<0,'Deux ouvertures traversantes')
  }
 }
 assert.equal(scene(i,6,true,idsTours[i]).length,0)
 assert.ok(counts[0]<counts[2]&&counts[2]<counts[3])
 console.log(idsTours[i],counts)
}
