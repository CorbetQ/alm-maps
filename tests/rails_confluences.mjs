// Node.js 24. Les modules se testent sans dépendances. Les contrôles du
// réseau complet s'activent quand les cellules locales sont présentes.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {dalles} from '../app/src/main/assets/atlas/tram-dalles.js'
import {sections} from '../app/src/main/assets/atlas/tram-sections.js'
import {implantations} from '../app/src/main/assets/atlas/tram-implantations.js'
import {supportTram} from '../app/src/main/assets/atlas/tram-supports.js'
import {solsTram} from '../app/src/main/assets/atlas/tram-sols.js'
import {courbeRail} from '../app/src/main/assets/atlas/tram-rails.js'
const courbe=[[-4,0],[0,0],[4,1]]
assert.deepEqual(courbeRail(courbe,new Set(['0,0'])),courbe)
const arrondi=courbeRail(courbe,new Set())
assert.equal(arrondi.length,7)
assert.deepEqual(arrondi[0],courbe[0])
assert.deepEqual(arrondi.at(-1),courbe.at(-1))
assert(Math.hypot(...arrondi[3])<=.070001)
import {nouveauxSupports} from '../app/src/main/assets/atlas/tram-releves.js'
assert(nouveauxSupports.length>=21)
assert.equal(new Set(nouveauxSupports.map(o=>o.uid)).size,nouveauxSupports.length)
for(const [i,o] of nouveauxSupports.entries()){
 assert(o.uid<0&&o.kind==='support'&&o.rail==='tram'&&o.estimated===true&&o.equipment===true&&o.source.includes('IGN'))
 assert(o.attach.length>=1&&o.attach.every(([a,b])=>Math.hypot(a-o.xy[0][0],b-o.xy[0][1])>1.3))
 for(const q of nouveauxSupports.slice(0,i))assert(Math.hypot(o.xy[0][0]-q.xy[0][0],o.xy[0][1]-q.xy[0][1])>5)
}
const count=[0,0,0],area=[0,0,0]
const inside=(a,x,y)=>{
 let on=false
 for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
  if((a[i+1]>y)!==(a[j+1]>y)&&x<(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])+a[i])on=!on
 }
 return on
}
const at=(x,y)=>dalles.reduce((k,[v,...rings])=>rings.filter(a=>inside(a,100*x,100*y)).length%2?v:k,-1)
for(const [k,...rings]of dalles){
 assert([0,1,2].includes(k)&&rings.length)
 count[k]++
 for(const [j,a]of rings.entries()){
  assert(a.length>=6&&a.length%2===0&&a.every(Number.isInteger))
  let v=0
  for(let i=0,l=a.length-2;i<a.length;l=i,i+=2)v+=a[l]*a[i+1]-a[i]*a[l+1]
  assert(v!==0)
  area[k]+=(j?-1:1)*Math.abs(v)/20000
 }
}
assert(area[0]>125000&&area[1]>70000&&area[2]>6250&&area[0]>area[1]+area[2])
// Ronceray, boulevard Henri-Arnauld, et deux pelouses distinctes de
// Saint-Jacques. L'intervalle de la traversée doit rester libre du gazon.
for(const [x,y,t]of [[-340.86,-543.18,2],[-481.90,-410.44,1],[-556.1,-320.95,1],[-598.91,-279.30,0],[-763.16,-238.77,-1],[-750,-224.5,1],[-804.48,-283.57,1],[-845.79,-280.33,1]]){
 assert.equal(at(x,y),t,JSON.stringify([x,y]))
}
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}addPath(){}}
let n=0
const noop=()=>{},c={save:noop,restore:noop,setLineDash:noop,clip:noop,stroke:noop,fill:()=>n++}
solsTram({X:-520,Y:-380,c,s:6,layers:{textures:false}},380,[])
assert(n>15)
console.log('Emprises, surfaces en m²',count,area.map(Math.round))
const url=name=>new URL('../app/src/main/assets/atlas/'+name,import.meta.url)
if(!existsSync(url('data/sols/index.json'))){
 console.log('Jeu de cellules absent, vérification des supports sur un exemple.')
 const beams=[]
 supportTram({xy:[[0,0]],h:7,attach:[[2,0,5.8],[-2,0,5.8]]},0,()=>0,(...a)=>beams.push(a),true)
 assert(beams.length>20)
}else{
 const json=name=>JSON.parse(readFileSync(url(name)))
 const {rails,paths}=json('tram/circulations.json'),{step}=json('data/sols/index.json')
 const cells=new Set(),wires=new Map(),posts=new Map(),mode=new Map(sections)
 for(const i of rails)for(const [x,y]of paths[i])for(const a of [-15,15])for(const b of [-15,15])cells.add(Math.floor((x+a)/step)+'_'+Math.floor((y+b)/step))
 for(const cell of cells)for(const o of JSON.parse(gunzipSync(readFileSync(url('data/sols/'+cell+'.bin'))))){
  if(o.rail!=='tram')continue
  if(o.kind==='wire'){assert.equal(mode.get(o.id),'LAC');wires.set(o.id,o)}
  if(o.kind==='support')posts.set(o.uid,o)
 }
 assert.equal(wires.size,sections.filter(a=>a[1]==='LAC').length)
 const lines=Array.from(wires.values()).flatMap(({xy,h})=>xy.slice(1).map(([x,y],i)=>[x,y,xy[i][0]-x,xy[i][1]-y,h]))
 const avant=posts.size
 for(const o of nouveauxSupports){
  assert(!posts.has(o.uid))
  for(const q of posts.values())assert(Math.hypot(q.xy[0][0]-o.xy[0][0],q.xy[0][1]-o.xy[0][1])>1.5)
  posts.set(o.uid,o)
 }
 const spans=new Map(),additions=[]
 for(const o of implantations){
  if(o.kind!=='support')continue
  assert(o.rail==='tram'&&o.attach.length&&o.estimated)
  if(o.uid<=-851000){assert(!posts.has(o.uid));additions.push(o)}
  else assert(posts.has(o.uid),'Mât inconnu '+o.uid)
  if(o.span){
   const key=o.span.join()
   if(!spans.has(key))spans.set(key,[])
   spans.get(key).push(o)
  }
  posts.set(o.uid,o)
 }
 assert(additions.length>=111&&spans.size>=24)
 for(const pair of spans.values()){
  assert.equal(pair.length,2)
  const [a,b]=pair
  assert.notDeepEqual(a.attach,b.attach)
  for(const detail of [false,true])for(const o of pair){
   const ends=[]
   supportTram(o,1,(x,y)=>.01*x-.01*y,(a,b)=>ends.push(b),detail)
   const [x,y]=o.span
   assert(ends.some(([u,v,z])=>u===x&&v===y&&Math.abs(z-(.01*x-.01*y+6.65))<1e-8))
  }
 }
 for(const o of additions)for(const q of posts.values())if(o.uid!==q.uid)
  assert(Math.hypot(q.xy[0][0]-o.xy[0][0],q.xy[0][1]-o.xy[0][1])>1.5)
 let attachments=0,maximum=0
 for(const o of posts.values()){
  const bars=[]
  supportTram(o,0,()=>0,(a,b,r,col)=>{assert([...a,...b,r,col].every(Number.isFinite)&&r>0);bars.push(b)},true)
  for(const [x,y,z]of o.attach){
   assert(bars.some(([a,b,h])=>a===x&&b===y&&Math.abs(h-z)<.02))
   let dist=Infinity
   for(const [a,b,u,v,h]of lines){
    const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
    dist=Math.min(dist,(x-a-u*t)**2+(y-b-v*t)**2+(z-h)**2)
   }
   maximum=Math.max(maximum,Math.sqrt(dist));attachments++
  }
 }
 assert(maximum<.011&&avant>=470&&attachments>=837+nouveauxSupports.length)
 console.log({lignes:wires.size,supports:posts.size,nouveaux:additions.length,transversales:spans.size,attaches:attachments,ecartMaxMetres:maximum})
}

import {riveMaine} from '../app/src/main/assets/atlas/quai.js'
const mur=riveMaine({id:733654337,xy:[[-106.64,-453.52],[-124.85,-425.79],[-148.33,-386.11]]})
assert.equal(mur.length,2)
const [a,b]=[mur[0].xy.at(-1),mur[1].xy[0]]
assert(Math.hypot(a[0]-b[0],a[1]-b[1])>=14.76)

// ALC-147 et 148. Les deux raccords courts sont lissés sur le seul rendu.
{
 const {rails,paths}=JSON.parse(readFileSync(new URL('../app/src/main/assets/atlas/tram/circulations.json',import.meta.url)))
 const fixes=new Set(rails.flatMap(j=>[paths[j][0].join(','),paths[j].at(-1).join(',')]))
 for(const [id,k] of [[99,9],[211,20]]){
  const axe=paths[id],[X,Y]=axe[k],lisse=courbeRail(axe,fixes)
  function deviation(ligne,rayon){
   let angle=0
   for(let i=1;i<ligne.length-1;i++){
    const [x,y]=ligne[i],[a,b]=ligne[i-1],[u,v]=ligne[i+1]
    if(Math.hypot(X-x,Y-y)>rayon)continue
    angle=Math.max(angle,Math.abs(Math.atan2((x-a)*(v-y)-(y-b)*(u-x),(x-a)*(u-x)+(y-b)*(v-y))))
   }
   return angle*180/Math.PI
  }
  assert(deviation(axe,6)>9)
  assert(deviation(lisse,6)<1.75)
 }
 for(const id of rails){
  const axe=paths[id],lisse=courbeRail(axe,fixes)
  assert.deepEqual(lisse[0],axe[0])
  assert.deepEqual(lisse.at(-1),axe.at(-1))
  for(const [x,y] of lisse){
   let d=Infinity
   for(let j=1;j<axe.length;j++){
    const [a,b]=axe[j-1],[u,v]=axe[j],dx=u-a,dy=v-b
    if(dx===0&&dy===0)continue
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
    d=Math.min(d,Math.hypot(x-a-dx*t,y-b-dy*t))
   }
   assert(d<=.070001)
  }
 }
}
