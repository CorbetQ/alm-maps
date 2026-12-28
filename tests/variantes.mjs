import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Atlas} from '../app/src/main/assets/atlas/atlas.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'
import {architecture} from '../app/src/main/assets/atlas/atelier.js'
import {variantes,variantesPlan} from '../app/src/main/assets/atlas/variantes.js'
import {modeles} from '../app/src/main/assets/atlas/variantes-blender.js'

assert.equal(modeles.length,67)
assert.equal(modeles.filter(o=>o.osm).length,26)
assert.equal(new Set(modeles.map(o=>o.id)).size,67)
const base=new URL('../app/src/main/assets/atlas/',import.meta.url)
globalThis.fetch=async url=>new Response(readFileSync(new URL(url,base)))
globalThis.Path2D=class{
 moveTo(x,y){assert(Number.isFinite(x+y))}
 lineTo(x,y){this.moveTo(x,y)}
 closePath(){}
}
let fills=0
const c={fill(){fills++},stroke(){},save(){},restore(){}}
const atlas=Object.assign(Object.create(Atlas.prototype),{
 c,layers:{buildings:true,roofs:true},tiles:new Map(),missing:new Set(),
 w:512,h:700,cp:1,ca:1,sa:0,s:5,pitch:0,tileVersion:0,redraw(){},
 bati:new Set(JSON.parse(readFileSync(new URL('data/bati/index.json',base))))
})
let total=0,lod=0
for(const o of modeles){
 const {id,x,y,key}=o
 Object.assign(atlas,{X:x,Y:y,selected:id})
 let F={}
 const rect=[x-24,y-24,x+24,y+24]
 for(let j=0;j<20;j++){
  F={}
  if(!atlas.gather(14,true,rect,F))break
  await new Promise(resolve=>setTimeout(resolve,30))
 }
 const found=F.bati.filter(f=>f.id===id)
 assert.equal(found.length,1,key+' absent ou en double')
 const f=found[0],b=f.b
 assert.equal(f.p.osm,o.osm)
 assert(b[0]<=x&&x<=b[2]&&b[1]<=y&&y<=b[3],key)
 assert(o.peak>o.z&&o.peak-o.z>=f.p.h-.02,key)
 const before=fills
 variantesPlan(atlas,[f])
 assert(fills>before,key)
 let normal=0
 for(const [aerial,s] of [[false,4],[true,3],[true,.48]]){
  let high=0,min=Infinity,n=0,sol=0
  const z=Object.assign(new Formes(),{m:{s,layers:atlas.layers,selected:id},x,y,code:0,
   ca:.83,sa:.55,aerial,range:100,R:115,codes:new Map([[id,127]]),F:{bati:[f,{id:333}]},
   level:()=>1,inView:(u,v,r)=>Math.hypot(u-x,v-y)<r,close:(u,v,r)=>Math.hypot(u-x,v-y)<r,
   footprint(){sol++},
   tri(a,b,c,k){
    if(aerial)assert.equal(this.code,127)
    for(const [u,v,w]of [a,b,c]){
     assert([u,v,w,k].every(Number.isFinite),key)
     assert(u>=f.b[0]-9&&u<=f.b[2]+9&&v>=f.b[1]-9&&v<=f.b[3]+9,key)
     high=Math.max(high,w-1);min=Math.min(min,w-1)
    }
    n++
   }
  })
  architecture(z)
  assert.deepEqual(z.F.bati,[{id:333}])
  assert.equal(z.code,0)
  assert.equal(sol,aerial?0:1)
  assert(n>0&&min<0&&high>f.p.h-.55,key+' '+s+' '+[n,min,high,f.p.h])
  if(!aerial){normal=n;total+=n}
  if(s===3)assert.equal(normal,n)
  if(s<1){assert(n<=normal);lod+=n}
  z.F.bati=[f];z.m.layers={buildings:false}
  assert.deepEqual(variantes(z),[])
  z.m.layers={buildings:true,roofs:false}
  assert.deepEqual(variantes(z),[])
 }
}
assert(lod<total)
assert.equal(atlas.missing.size,0)
console.log('67 variantes uniques, plan, sélection et promenade vérifiés.',total,'triangles proches et',lod,'éloignés.')
