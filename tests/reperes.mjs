import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
import {modules,batiments,abords} from '../app/src/main/assets/atlas/volumes-reperes.js'
import {reliefsBlender,arbreBlender,espacesBlender,amarrageBlender,abriBlender,histoireBlender} from '../app/src/main/assets/atlas/reperes-blender.js'
import {toitPole} from '../app/src/main/assets/atlas/poles.js'

const source=JSON.parse(file('outils/reperes/releves.json'))
assert.deepEqual({houses:batiments,grounds:abords},source)
const ids=Object.keys(batiments)
assert.equal(ids.length,282)
const extras=JSON.parse(file('outils/reperes/nouveaux.json'))
assert.equal(extras.length,40)
for(const bid of extras){
 assert(toitPole(bid)>0)
 assert(batiments[bid].entree)
}
const used=new Set()
for(const [name,[v,t]] of Object.entries(modules)){
 assert(v.every(Number.isSafeInteger)&&v.length%3===0)
 assert(t.length%4===0)
 for(let i=0;i<t.length;i+=4){
  const [a,b,c,k]=t.slice(i,i+4)
  assert([a,b,c].every(x=>Number.isSafeInteger(x)&&x>=0&&x<v.length/3))
  assert(k>0&&k<=0xffffff)
  const u=[0,1,2].map(j=>v[b*3+j]-v[a*3+j])
  const w=[0,1,2].map(j=>v[c*3+j]-v[a*3+j])
  assert(u.some((x,j)=>x*w[(j+1)%3]!==w[j]*u[(j+1)%3]),name)
 }
}

class Capture extends Formes{
 constructor(aerial,s){
  super()
  this.aerial=aerial
  this.m={s,model:{get:()=>this.alt}}
  this.page={piece:()=>[0,0,1,1]}
  this.ca=1;this.sa=0
  this.origin=6
  this.alt=31
  this.n=0
  this.area=0
 }
 close(){return true}
 inView(){return true}
 level(){return this.alt-this.origin}
 box(...args){
  // L’optimisation de Formes.box retire la sous-face de l’enseigne en survol.
  const area=this.area
  super.box(...args)
  this.area=area
 }
 tri(a,b,c,k){
  for(const p of [a,b,c])assert(p.length===3&&p.every(Number.isFinite))
  this.n++
  this.area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))
 }
}
let count=0
for(const b of Object.values(batiments)){
 for(const [k,x,y,w,d,h,z,a,u,v] of b.marks){
  assert(modules[k]&&[x,y,w,d,h,z,a,u,v].every(Number.isFinite))
  assert(Math.min(w,d,h)>0&&z>b.alt)
  used.add(k);count++
 }
}
for(const [k] of abords)used.add(k)
for(const k of ['bitte','halte','corniche','membrane','acrotere','etage','portique','abri','fastigie','rond','etale'])used.add(k)
assert.equal(count,5400)
assert.deepEqual([...used].sort(),Object.keys(modules).sort())
const totals=[]
for(const [aerial,s] of [[false,8],[true,22],[true,1.3]]){
 const z=new Capture(aerial,s)
 for(const id of ids){
  const b=batiments[id],f={id:+id,p:{},X:0,Y:0}
  z.alt=b.alt||31
  const g=z.level()
  const e={A:[0,0,g+8],B:[8,0,g+8.6],len:8,u:1,v:0}
  reliefsBlender(z,f,[e],true,g+8,g)
  const before=z.n
  reliefsBlender(z,f,[],false,g+8,g)
  if(!b.entree)assert.equal(z.n,before,'Détail flottant sans MNS')
 }
 espacesBlender(z)
 z.F={bati:[{id:44934969},{id:44958789},{id:1}]}
 z.codes=new Map()
 histoireBlender(z)
 assert.deepEqual(z.F.bati,[{id:1}])
 amarrageBlender(z,1,1,0,1.3)
 abriBlender(z,1,1,0,6,2,1.3)
 for(const r of [2,3,6])arbreBlender(z,1,2,0,10,r,1)
 totals.push(z)
}
assert(totals[0].area>0&&totals[2].n<totals[1].n*.55)
assert(Math.abs(totals[0].area-totals[1].area)<.001)
console.log({batiments:ids.length,modules:used.size,details:count,triangles:totals.map(z=>z.n)})
