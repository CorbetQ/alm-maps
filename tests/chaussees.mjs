import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ajouterRaccords,raccordsPlan} from '../app/src/main/assets/atlas/raccords-chaussee.js'
const routes=[]
ajouterRaccords(routes,[-40000,-40000,40000,40000])
assert.equal(routes.length,2080)
assert.equal(new Set(routes).size,routes.length)
function area(xy){
 assert.ok(xy.length>=3)
 let [a,b]=xy.at(-1),v=0
 for(const [x,y] of xy){
  assert.ok(Number.isFinite(x)&&Number.isFinite(y))
  v+=a*y-x*b;a=x;b=y
 }
 return v/2
}
let total=0
for(const r of routes){
 assert.ok(r.appui&&r.raccord&&area(r.xy)>0)
 assert.ok(r.holes.every(h=>area(h)<0))
 total+=area(r.xy)+r.holes.reduce((n,h)=>n+area(h),0)
 const [x,y,u,v]=r.bounds
 assert.ok(u-x<24&&v-y<24)
 for(const [a,b] of [[x,y],[u,v]]){
  const lot=[]
  ajouterRaccords(lot,[a-.01,b-.01,a+.01,b+.01])
  assert.ok(lot.includes(r))
 }
}
assert.ok(Math.abs(total-17347.46435)<.01)
function test(s,w,options={},extras=[]){
 let curves=0,fills=0
 const c={save(){},restore(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},bezierCurveTo(){curves++},fill(){fills++},createLinearGradient(){return {addColorStop(){}}}}
 const a={r:{},p:[[-12,0],[0,0]],k:4,width:10}
 const b={r:{},p:[[0,0],[18,0]],k:5,width:w,...options}
 raccordsPlan(c,[a,b,...extras],s,{fill:{4:'#789',5:'#89a'}})
 assert.equal(curves,fills*2)
 return fills
}
assert.equal(test(1,4),1)
assert.equal(test(1,10),1)
assert.equal(test(1,10,{k:4}),0)
assert.equal(test(.07,4),0)
for(const cfg of [{r:{rail:true}},{r:{round:true}},{r:{link:true}},{flush:true},{k:7},{p:[[0,0],[0,8]]}])assert.equal(test(1,4,cfg),0)
const file=name=>readFileSync(new URL('../docs/rocade/'+name,import.meta.url))
const rows=b=>b.toString().trim().split(/\r?\n/).slice(1).map(l=>l.split(';'))
const road=rows(gunzipSync(file('chaussees.csv.gz')))
assert.equal(new Set(road.map(x=>x[0])).size,33383)
assert.equal(road.length,33383)
assert.equal(rows(file('communes-chaussee.csv')).length,29)
assert.equal(road.reduce((n,x)=>n+Number(x.at(-2)),0),6590883)
assert.equal(road.reduce((n,x)=>n+Number(x.at(-1)),0),11729)
console.log(routes.length,'raccords,',total.toFixed(2),'m² avec recouvrement,',road.length,'axes')
