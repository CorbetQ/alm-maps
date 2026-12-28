import assert from 'node:assert/strict'
import {vueGuide,panneau,cible} from '../app/src/main/assets/atlas/guidage.js'
const pt=[221,-410]
const map={w:405,h:680,cp:.67,sp:.74,pitch:.83,s:2.1,X:0,Y:0,angle:0,rendered3D:true,
 trackScreen:(x,y,z=0)=>[x,y-.74*z]}
for(const mode of ['CAR','BIKE','WALK']){
 let last=Infinity
 for(const d of [0,5,12,25,40,65,87,135,210,245,600,7000]){
  for(const bearing of [0,1,31,90,119,180,270,330,359]){
   const g=vueGuide(map,pt,bearing,[mode,d])
   assert(g.move&&g.scale>0&&g.scale<=last)
   last=g.scale
   // À l'écran la position est centrée horizontalement, un peu sous le centre.
   const dx=pt[0]-g.x,dy=pt[1]-g.y
   assert(Math.abs(dx*Math.cos(g.angle)-dy*Math.sin(g.angle))<1e-6)
   assert((dx*Math.sin(g.angle)+dy*Math.cos(g.angle))>0)
   assert(Math.hypot(dx,dy)<=75.001)
   const stable=vueGuide({...map,X:g.x,Y:g.y,angle:g.angle,s:g.scale},pt,bearing,[mode,d])
   assert.equal(stable.move,false)
  }
 }
}
const markers=[]
const c=new Proxy({measureText:s=>({width:s.length*7}),fillText:s=>markers.push(s),arc:(x,y,r)=>markers.push(r)},
 {get:(a,k)=>a[k]??(()=>{})})
const line=[[200,620],[202,222],[300,185]]
panneau(c,map,line,['CAR',125,1,'Sortie 15','slight_right',false,true])
assert.deepEqual(markers,['↗  Sortie 15'])
panneau(c,map,line,null)
panneau(c,map,line,['CAR',225,1,'Sortie 15','slight_right',false,true])
panneau(c,map,line,['CAR',25,2,'Arrivée','',true,true])
panneau(c,{...map,pitch:0},line,['CAR',60,1,'Sortie 15','slight_right',false,true])
assert.equal(markers.length,1)
cible(c,map,line.at(-1))
assert.equal(markers.at(-1),24)
console.log('324 combinaisons de zoom et cap, immobilité, sortie, panneau et destination vérifiées.')
