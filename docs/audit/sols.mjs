import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=process.env.DIST||'app/src/main/assets/atlas'
const {floorKind}=await import(pathToFileURL(resolve(root,'parvis.js')))
const dir=resolve(root,'data/sols')
let count={},index=JSON.parse(fs.readFileSync(resolve(dir,'index.json')))
const seen=new Set(),ends=new Set(),cross=[]
const num=(k,n=1)=>count[k]=(count[k]||0)+n
const pc=p=>Math.round(p[0]*100)+':'+Math.round(p[1]*100)
for(const name of index.cells){
 const rows=JSON.parse(gunzipSync(fs.readFileSync(resolve(dir,name+'.bin'))))
 for(const v of rows){
  if(seen.has(v.uid))continue
  seen.add(v.uid)
  if(v.poly||v.underground||v.d<0||v.tunnel||v.bridge)continue
  const k=v.kind
  if(k==='apronWalk')num(k)
  if(k==='plaza'){
   num(k);if(v.type==='planter')num(v.bed||'other')
  }
  if(k==='island'){
   num(k);num(v.contours?'contour':'linear')
   for(const p of [v.xy[0],v.xy.at(-1)])ends.add(pc(p))
  }
  if(k==='crossing'){
   for(const [suffix,pt]of [['Start',v.xy[0]],['End',v.xy.at(-1)]])if(v['tactile'+suffix]===true)cross.push([pc(pt),v.w||2.8])
  }
  if(k==='road'&&v.motor&&v.surface&&v.surface!=='asphalt'&&v.surface!=='paved'){
   const mat=floorKind(v.surface)
   if(mat==='mineral')continue
   const l=v.xy.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-v.xy[i][0],p[1]-v.xy[i][1]),0)
   num('routes');num('route-'+mat);num('total-m',l);num('axe-'+mat+'-m',l)
  }
  if(['footway','path','pedestrian','cycle','track'].includes(k))num('paths')
 }
}
for(const [pt] of cross)if(ends.has(pt))num('tactiles-refuge')
assert.equal(count.apronWalk,13644);assert.equal(count.plaza,921)
console.log(JSON.stringify({cells:index.cells.length,tactile:cross.length,...count},null,2))
