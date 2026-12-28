// Exécuter avec node tests/sports.mjs. Aucun accès réseau.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {aires,gradins,salles} from '../app/src/main/assets/atlas/sites-sportifs.js'
import {terrains,sports3D} from '../app/src/main/assets/atlas/sports.js'
import {proches,sportActif} from '../app/src/main/assets/atlas/sports-sol.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
const finite=(...p)=>assert(p.every(Number.isFinite),'Coordonnée non finie '+p)
assert(aires.length>=1275)
assert.equal(new Set(aires.map(t=>t[0])).size,aires.length)
for(const [id,k,x,y,a,L,W,l,w,n,,,ring]of aires){
 finite(x,y,a,L,W,l,w,n,...ring)
 assert(id&&k&&L>0&&W>0&&l>0&&w>0&&n>=0&&ring.length%2===0,id)
 assert(l<=L+.01&&w<=W+.01)
 const seen=[]
 proches({X:x,Y:y},4,row=>seen.push(row[0]))
 assert.equal(seen.filter(other=>other===id).length,1,id)
}
assert(gradins.length>=9&&salles.length>=140)
assert.equal(new Set(gradins.concat(salles).map(a=>a[0])).size,gradins.length+salles.length)
assert.deepEqual(aires.find(r=>r[0]==='w31053176').slice(7,9),[105,68])
assert.deepEqual(aires.find(r=>r[0]==='w432809691').slice(7,10),[49.75,20.89,8])
assert.equal(aires.find(r=>r[0].endsWith('874222'))[9],8)
const rows=readFileSync(new URL('../docs/sports/communes.csv',import.meta.url),'utf8').trim().split('\n').slice(1).map(r=>r.split(','))
assert.equal(new Set(rows.map(r=>r[0])).size,29)
assert.equal(rows.reduce((n,r)=>n+Number(r[3]),0),aires.length)
assert(rows.every(r=>Number(r[3])>=1&&r[3]===r[4]))
globalThis.Path2D=class {moveTo=finite;lineTo=finite;closePath(){}}
let saves=0,painted=0
const noop=()=>{},c={save(){saves++},restore(){assert(--saves>=0)},translate:finite,rotate:finite,beginPath:noop,
 arc:finite,lineTo:finite,moveTo:finite,fillRect:finite,strokeRect:finite,fill(){painted++},stroke:noop,clip:noop,
 closePath:noop,setLineDash(values){finite(...values)},scale:finite}
const m={X:0,Y:0,w:48000,h:48000,s:1,cp:1,layers:{furniture:true,buildings:true}}
terrains(c,m)
assert.equal(saves,0)
assert(painted>800)
const n=painted
for(const key of ['photo','groundPhoto','recorded','heights']){
 const masked={...m,layers:{...m.layers,[key]:true}}
 assert(!sportActif(masked,'w31053176'))
 terrains(c,masked)
 assert.equal(painted,n)
}
class Scene extends Formes{
 constructor(x,y,aerial){
  super()
  this.m={...m,X:x,Y:y,s:5}
  this.ca=1;this.sa=0;this.range=126
  this.F={bati:[19576128,44284109,44282390,44284210,44284433,44640694,999].map(id=>({id}))}
  this.codes=new Map();this.triangles=0
  this.aerial=aerial
 }
 level(x,y){return .004*x-.012*y}
 z(x,y){return this.level(x,y)}
 close(x,y,r){return Math.hypot(this.m.X-x,this.m.Y-y)<r}
 inView(x,y,r){return this.close(x,y,126+r)}
 tri(a,b,c){finite(...a,...b,...c);this.triangles++}
 pane(a,b,c,d){finite(...a,...b,...c,...d)}
}
for(const aerial of [false,true]){
 for(const [x,y,id]of [[1822,1068,19576128],[4261,2573,44640694],[-985,-2651],[-2160,70]]){
  const z=new Scene(x,y,aerial)
  sports3D(z)
  assert(z.triangles>90&&z.triangles<80000,'Charge incorrecte '+z.triangles)
  if(id)assert(!z.F.bati.some(r=>r.id===id))
  assert(z.F.bati.some(r=>r.id===999))
  if(id){
   const keep=new Scene(x,y,aerial)
   keep.m.selected=id
   sports3D(keep)
   assert(keep.F.bati.some(r=>r.id===id))
  }
 }
}
console.log(aires.length,'objets sportifs sur',rows.length,'communes, deux niveaux de rendu et vues de référence vérifiés.')
