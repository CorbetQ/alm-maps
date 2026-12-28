// Les deux passes utilisent les mêmes mètres et les mêmes codes de sélection.
import assert from 'node:assert/strict'
import {glace,idsGlace} from '../app/src/main/assets/atlas/atelier-glace.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
const [id,...residence]=idsGlace
assert.deepEqual(idsGlace,[17961197,21066817,21320591,44299079,21320685,21320686])
function mesure(x,y,aerial,s,selected=0,buildings=true,trees=true){
 const zone={x,y,R:160,range:260,aerial,m:{s,selected,layers:{buildings,trees}},code:777,
  codes:new Map(idsGlace.map((n,k)=>[n,k+1])),level:()=>3.5,
  inView:(a,b,r)=>Math.hypot(a-x,b-y)<160+r,close:(a,b,r)=>Math.hypot(a-x,b-y)<r,ca:.8,sa:.6}
 const vue=Object.assign(new Formes(),zone),max=new Map(),types=new Set(),faces=new Set()
 let n=0,err=0,arbres=0
 vue.tri=(a,b,c,k)=>{
  n++
  if(aerial)assert(vue.code>=0&&vue.code<7)
  if(aerial&&vue.code===0&&Math.max(a[2],b[2],c[2])>8)arbres++
  const [u,v,w]=a.map((e,i)=>e-b[i]),[p,q,r]=a.map((e,i)=>e-c[i])
  if(Math.hypot(v*r-w*q,w*p-u*r,u*q-v*p)<.00001)err++
  assert(typeof k==='number'?Number.isFinite(k):k.every(Number.isFinite))
  faces.add(typeof k==='number'?k:k.join())
  if(vue.code)types.add(vue.code)
  for(const [X,Y,Z]of [a,b,c]){
   assert(Number.isFinite(X+Y+Z)&&Math.abs(X-x)<230&&Math.abs(Y-y)<230)
   assert(Z>=0&&Z<31)
   if(vue.code)max.set(vue.code,Math.max(max.get(vue.code)||-100,Z-3.5))
  }
 }
 const faits=glace(vue)
 assert.equal(vue.code,777)
 if(aerial)assert.deepEqual([...types],faits.map(i=>vue.codes.get(i)))
 return {faits,n,arbres,max:[...max.values()],err,couleurs:faces.size}
}
for(const [x,y,ids] of [[460,-1124,[id]],[2660,-1915,residence]]){
 const air=mesure(x,y,true,5),rue=mesure(x,y,false,5),loin=mesure(x,y,true,.65)
 for(const m of [air,rue,loin]){
  assert.deepEqual(m.faits,ids)
  assert(m.couleurs>20&&m.n>350&&m.n<85000)
  assert(m.err===0,'Faces dégénérées '+m.err)
 }
 assert(loin.n<air.n)
 assert(Math.abs(Math.max(...air.max)-(x===460?18.60:25.13))<.32)
 if(ids.length===5){
  assert.equal(air.max.length,5)
  assert(air.arbres>1500)
  const sansArbres=mesure(x,y,true,5,0,true,false)
  assert.equal(sansArbres.arbres,0)
  assert(sansArbres.n<air.n)
  assert.deepEqual(sansArbres.max,air.max)
 }
 assert.deepEqual(mesure(x,y,true,3,ids[0]).faits,ids.slice(1))
 assert.equal(mesure(x,y,false,3,0,false).n,0)
 console.log(x,y,'triangles lointain / proche / promenade',loin.n,air.n,rue.n,'hauteurs',air.max)
}
assert.equal(mesure(0,0,false,3).n,0)
assert.equal(mesure(0,0,true,3).n,0)
