import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ouvrirGeometrie,transitionNative,gesteNatif} from '../app/src/main/assets/atlas/geometrie.js'
assert(await ouvrirGeometrie(readFileSync('app/src/main/assets/atlas/geometrie.wasm')))
const m={w:411,h:818,minScale:.01}
let seed=307,erreur=0
function rng(){seed=1664525*seed+1013904223>>>0;return seed/2**32}
function egal(x,y){erreur=Math.max(erreur,Math.abs(x-y));assert(Math.abs(x-y)<1e-8)}
function proj(x,y){
 let dx=(x-m.w/2)/m.s,dy=(y-m.h/2)/Math.cos(m.pitch)/m.s
 const c=Math.cos(m.angle),s=Math.sin(m.angle)
 return [m.X+dx*c+dy*s,m.Y-dx*s+dy*c]
}
for(let i=0;i<10000;i++){
 const a=rng()*6-3,p=rng(),s=.02+30*rng()
 const x=rng()*30000-15000,y=rng()*30000-15000
 Object.assign(m,{X:x,Y:y,angle:a,pitch:p,s})
 const [u,v,U,V]=Array.from({length:4},()=>rng()*400)
 const avant=proj(u,v)
 assert(gesteNatif(m,i%2,u,v,U,V,2*rng()+.1,3*rng()))
 const apres=proj(U,V)
 egal(avant[0],apres[0]);egal(avant[1],apres[1])
 const f=i%3?rng():1,t=f*f*(3-2*f),c=-a,z=s*.75
 assert(transitionNative(m,x,y,s,a,p,300,155,z,c,0,.4,f,i&1))
 egal(m.X,x+(300-x)*t);egal(m.Y,y+(155-y)*t)
 egal(m.angle,f===1?c:a+Math.atan2(Math.sin(c-a),Math.cos(c-a))*t)
 egal(m.s,i&1?(t<.5?s*(.4/s)**(t*2):.4*(z/.4)**(t*2-1)):s*(z/s)**t)
 egal(m.pitch,p-p*t)
 if(f===1)assert.equal(m.pitch,0)
}
assert(!gesteNatif(m,9,0,0,0,0))
assert(!gesteNatif(m,0,0,0,0,0,NaN))
console.log(JSON.stringify({gestes:10000,transitions:10000,erreurMax:erreur}))
await import('./fluidite.mjs')
