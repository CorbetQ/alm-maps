import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {profilPlan,profilUtile,preparerOuvrages,masqueAcces,marquesPont,routier,rive} from '../app/src/main/assets/atlas/raccords-ouvrages.js'
import {encadrement,famille,gabarit} from '../app/src/main/assets/atlas/galeries.js'
import {travees} from '../app/src/main/assets/atlas/travees.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
const rows=JSON.parse(gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/ouvrages.bin',import.meta.url))))
preparerOuvrages(rows)
const faces=[],mailles=[],bouches=[],acces=rows.filter(routier)
const ponts=rows.filter(r=>r.kind==='bridge')
function quad(a,b,c,d,k){
 for(const p of [a,b,c,d])assert.ok(p.every(Number.isFinite))
 faces.push(k)
}
const masques=[]
let path=[]
const c={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},closePath(){},fill(){masques.push(path)}}
masqueAcces(c,rows,4)
const exclues=acces.filter(r=>r.doublon),partages=acces.filter(r=>r.jointAcces)
console.log('Accès routiers',acces.length,'doublons',exclues.length,'demi-raccords',partages.length,'masques',masques.length,'retraits',acces.filter(r=>r.retrait!=null).length)
assert.equal(acces.length,575)
assert.equal(exclues.length,2)
assert.equal(partages.length,8)
assert.equal(masques.length,573)
for(const r of partages){
 const second=partages.find(t=>t!==r&&r.to===t.to)
 assert.ok(second)
 for(const d of [-1,0,1]){
  const p=profilUtile(r).at(-1),q=profilUtile(second).at(-1)
  assert.deepEqual(rive(p,p.w*d),rive(q,-q.w*d))
 }
}
for(const r of [...acces,...ponts]){
 const line=profilUtile(r)
 if(r.doublon){assert.equal(line.length,0);continue}
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i]
  for(const s of [.92,3.8,14])marquesPont(r,a,b,s,quad)
 }
 if(routier(r)){
  const [path]=masques.splice(0,1)
  assert.equal(path.length,line.length*2)
  for(const [x,y] of path)assert.ok(Number.isFinite(x+y))
 }
}
assert.equal(masques.length,0)
const tubes=rows.filter(r=>r.kind==='tunnel'||r.kind==='covered')
for(const r of tubes){
 const line=profilPlan(r)
 for(const [i,d,on]of [[0,-1,r.start],[line.length-1,1,r.end]]){
  if(!on)continue
  const p=line[i],L=line.at(-1).l
  if(r.kind==='tunnel'){
   bouches.push([r.id,d])
   encadrement(r,p,d,'survol',quad);encadrement(r,p,d,'rue',quad)
   const z=new Formes()
   Object.assign(z,{x:p.x,y:p.y,origin:p.z,R:115,level:()=>6,grade:()=>0,m:{layers:{}},F:{highways:{model:[r]},water:[]},close:(a,b,w)=>Math.hypot(a-p.x,b-p.y)<w,
    tri(a,b,c,k,t,A,B,C){for(const pt of [a,b,c,...(t?[A,B,C]:[])])assert.ok(pt.every(Number.isFinite))}})
   travees(z)
   const P=line[i?i-1:1],x=.5*(p.x+P.x),y=.5*(p.y+P.y)
   const bas=z.crossing(x,y,0),haut=z.crossing(x,y,6)
   assert.ok(bas.under&&!haut.under&&haut.h-bas.h>=gabarit(r,p),r.id)
   assert.ok(z.terrain(x,y)<bas.h)
  }
  mailles.push({id:r.id,d,famille:famille(r),h:gabarit(r,p),L})
 }
}
assert.equal(bouches.length,56)
assert.equal(mailles.length,64)
const rapport=[]
for(const r of ponts){
 const line=profilPlan(r)
 for(const [i,d]of [[0,-1],[line.length-1,1]]){
  const p=line[i],b=rows.find(q=>q.kind==='apron'&&q.id===r.id&&!!q.back===(d<0))
  const joint=i?r.jointEnd:r.jointStart
  assert.ok(b||joint)
  let ecart
  if(b){
   const q=profilPlan(b)[0]
   ecart=Math.max(...[-1,0,1].map(t=>{
    const a=rive(p,p.w*t),y=rive(q,d*q.w*t)
    return Math.hypot(...a.map((v,j)=>v-y[j]))
   }))
   assert.ok(ecart<.00005)
  }
  rapport.push({id:r.id,d,joint:!!joint,ecart,L:line.at(-1).l,b:b&&{to:b.to,longueur:profilUtile(b).at(-1)?.l||0,doublon:!!b.doublon,mi:!!b.jointAcces,retrait:b.retrait}})
 }
}
assert.equal(rapport.length,1698)
console.log('Têtes vérifiées',rapport.length,'portails',bouches.length,'auvents',mailles.length-bouches.length,'faces et bandes',faces.length)
if(process.env.AUDIT_OUVRAGES)writeFileSync(process.env.AUDIT_OUVRAGES,JSON.stringify([...rapport,...mailles]))

// Balayer les deux parois de tous les tronçons, raccords internes inclus.
// Tester les triangles réellement interpolés de la grille de promenade,
// pas seulement les cotes ponctuelles données par la fonction de terrain.
// Le pas large de 115/104 m est le cas défavorable hors zone rapprochée.
let points=0,hs=0,worst=0
for(const r of rows.filter(r=>r.kind==='tunnel')){
 const line=profilPlan(r)
 for(const i of [0,line.length-1]){
  const X=line[i].x,Y=line[i].y
  const z=new Formes()
  Object.assign(z,{x:X,y:Y,origin:line[i].z,R:115,level:()=>12,grade:()=>0,m:{layers:{}},F:{highways:{model:[r]},water:[]},close:(a,b,w)=>Math.hypot(a-X,b-Y)<w,tri(){}})
  travees(z)
  const K=z.R/104
  for(let j=1;j<line.length;j++){
    const a=line[j-1],b=line[j]
    if(Math.hypot(b.x-X,b.y-Y)>100)continue
    for(const d of [-1,1])for(let f=.05;f<=.99;f+=.055){
      const U=rive(a,(a.w-.03)*d),V=rive(b,(b.w-.03)*d)
      const x=U[0]+(V[0]-U[0])*f,y=U[1]+(V[1]-U[1])*f,zz=U[2]+(V[2]-U[2])*f-z.origin
      const x0=X+Math.floor((x-X)/K)*K,y0=Y+Math.floor((y-Y)/K)*K
      const l=(x-x0)/K,h=(y-y0)/K,t=z.terrain
      const terrain=(1-Math.max(l,h))*t(x0,y0)+Math.min(l,h)*t(x0+K,y0+K)+(l>h?(l-h)*t(x0+K,y0):(h-l)*t(x0,y0+K))
      points++;if(terrain>zz){hs++;worst=Math.max(worst,terrain-zz)}
    }
  }
 }
}
assert.equal(points,17748)
assert.equal(hs,0)
console.log('Échantillons de chaussée au pied du parement',points,'dépassements du terrain',hs,'hauteur maximale',worst)
