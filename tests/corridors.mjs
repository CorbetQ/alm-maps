import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {construireReseau, sections, corridors} from '../app/src/main/assets/atlas/corridors.js'
import {pertuis} from '../app/src/main/assets/atlas/pertuis.js'
const routes=JSON.parse(gunzipSync(readFileSync('app/src/main/assets/atlas/data/ouvrages.bin')))
const liste=construireReseau(routes)
const sommets=new Map()
let longueur=0,transitions=0,branches=0,joints=0,nb=0
for(const r of liste){
 const pts=sections(r)
 assert.ok(pts?.length>1)
 assert.equal(pts[0].t,0)
 longueur+=pts.at(-1).t
 for(const s of pts){
  assert.ok(Number.isFinite(s.x+s.y+s.nx+s.ny+s.w+s.t))
  assert.ok(Math.abs(Math.hypot(s.nx,s.ny)-1)<1e-6&&s.w>0)
  nb++
 }
 for(const s of [pts[0],pts.at(-1)]){
  if(s.w!==r.w)transitions++
  if(s.branche)branches++
  if(!s.voisin)continue
  const k=[s.x,s.y,Math.min(s.voisin,r.id),Math.max(s.voisin,r.id)].join(',')
  if(sommets.has(k)){
   const a=sommets.get(k)
   for(const signe of [1,-1]){
    const f=(a.nx*s.nx+a.ny*s.ny<0?-1:1)*signe
    assert.ok(Math.hypot(a.nx*a.w*signe-s.nx*s.w*f,a.ny*a.w*signe-s.ny*s.w*f)<1e-5)
   }
   joints++
  }
  sommets.set(k,s)
 }
}
globalThis.Path2D=class{lineTo(...p){assert(p.every(Number.isFinite))}moveTo(...p){this.lineTo(...p)}bezierCurveTo(...p){this.lineTo(...p)}closePath(){}}
const c=new Proxy({},{get:()=>()=>{}})
corridors(c,3,liste.map(r=>({r})))
pertuis(c,3)
console.log({axes:liste.length,km:longueur/1000,sections:nb,joints,transitions,branches})
assert.ok(liste.length>620&&joints>200&&transitions>30&&branches>20)
