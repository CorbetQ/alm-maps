import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {construireSurvol,projeterSurvol} from '../app/src/main/assets/atlas/survol.js'
import {lots} from '../app/src/main/assets/atlas/disparus-lots.js'
import {disparus,recouvert} from '../app/src/main/assets/atlas/disparus-temps.js'
import {patrimoineTemps,remplace,clairiere} from '../app/src/main/assets/atlas/patrimoine-temps.js'

const lire=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
const source=lire('../outils/chrono/disparus.json')
const communes=lire('../app/src/main/assets/atlas/data/territoire.json').cities
const vues=lire('./disparus_vues.json')
const annees=[1900,1925,1950,1965,1980,2000,2010,0]
const sites=disparus(plane)
assert.equal(source.length,sites.length)
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length)
assert.deepEqual(new Set(source.map(l=>l.code)),new Set(communes.map(v=>v.code)))
assert.deepEqual(new Set(vues.map(v=>v[0])),new Set(source.map(l=>l.code)))
const aire=(a,b)=>a[0]*b[1]-a[1]*b[0]
function enRue(site,an){
 const [x,y]=site.xy,socles=[]
 const z=Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:50,va:new Float32Array(810),m:{layers:{buildings:true,trams:false}},
  F:{bati:[]},code:187,protege:true,level:()=>0,
  footprint:r=>socles.push(r),close:(X,Y)=>Math.hypot(X-x,Y-y)<.01
 })
 patrimoineTemps(z,an,[])
 assert.equal(z.code,187)
 assert.equal(z.protege,true)
 assert.equal(z.n%27,0)
 assert(z.va.subarray(0,z.n).every(Number.isFinite))
 return {socles,tri:z.n/27}
}

for(const [i,s] of sites.entries()){
 const m=lots[i],o=source[i]
 assert.equal('disparu-'+o.ref,s.id)
 const sol=Math.abs(m.murs.reduce((a,b,j)=>a+aire(b,m.murs[(j+1)%m.murs.length]),0))/2
 const toit=m.toit.reduce((a,[,u,v,w])=>a+Math.abs(aire(u,v)+aire(v,w)+aire(w,u))/2,0)
 assert(Math.abs(sol-toit)<sol*.003,s.id+' surface du toit')
 for(const [x,y,h] of m.murs){
  assert(Math.hypot(x,y)<s.r*100&&h>0)
 }
 for(const an of annees){
  const visible=o.debut<=an&&an<=o.dernier
  const {socles,tri}=enRue(s,an)
  assert.equal(socles.length,Number(visible),s.id+' socle en '+an)
  assert.equal(tri>0,visible,s.id+' volume en '+an)
  if(visible)assert(clairiere(...s.xy,an))
  for(const id of o.masque)if(visible)assert(remplace({id},an)&&recouvert(id,an))
  if(an===0)for(const id of o.masque)assert(!recouvert(id,an))
 }
}

for(const [code,centre,an,,a] of vues){
 const j=source.findIndex((o,i)=>o.code===code&&Math.hypot(...sites[i].xy.map((x,k)=>x-plane(centre)[k]))<15&&an>=o.debut&&an<=o.dernier)
 assert(j>=0,code+' cadrage')
 const [X,Y]=plane(centre),s=3.35,w=280,h=240,T=480,cp=.72,sp=Math.sqrt(1-cp*cp)
 const ca=Math.cos(a),sa=Math.sin(a)
 const m={ca,sa,cp,sp,s,w,h,X,Y,exaggeration:1,model:{get(){return 0}},
  layers:{buildings:true,trams:false,relief:true,labels:true,textures:false},
  temps:{detail:()=>false,construire:z=>patrimoineTemps(z,an,[])}}
 const batch=construireSurvol(m,{},[],{save(){},restore(){}},w,h,T,s,
  w*.5-s*(X*ca-Y*sa),T*.5-s*(X*sa+Y*ca),null)
 assert(batch.v.length>0&&batch.v.every(Number.isFinite))
 const pixels=new Uint32Array(w*h),pick=new Uint32Array(w*h),z=new Float32Array(w*h).fill(-100)
 const mask=new Uint8Array(Math.ceil(w*h/8))
 projeterSurvol(batch,w,h,pixels,pick,z,0,mask)
 assert(mask.some(b=>b!==0)&&pixels.some(b=>b!==0),code+' survol')
}
console.log(sites.length+' volumes, '+vues.length+' communes projetées, conditions de visibilité et collisions vérifiées.')
