// Exporte exclusivement la géométrie des générateurs de la vue piétonne.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {Formes,color} from '../../../app/src/main/assets/atlas/formes.js'
import {tours} from '../../../app/src/main/assets/atlas/atelier-tours.js'
import {glace} from '../../../app/src/main/assets/atlas/atelier-glace.js'
const terrain=name=>readFileSync(new URL('../../../app/src/main/assets/atlas/data/terrain/'+name,import.meta.url))
const grids=JSON.parse(terrain('terrain.json')),cache=new Map()
function level(x,y){
 for(const name of ['centre','angers','metro']){
  const g=grids[name],u=(x-g.x)/g.step,v=(y-g.y)/g.step
  if(u<0||v<0||u>=g.width-1||v>=g.height-1)continue
  const i=Math.floor(u/g.cw),j=Math.floor(v/g.ch),k=name+'-'+(i+g.nx*j)
  const w=Math.min(g.width-i*g.cw,g.cw+1)
  if(!cache.has(k)){
   const raw=gunzipSync(terrain(k+'.bin'))
   const z=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2)
   for(let p=w;p<z.length;p++)z[p]+=z[p-w]
   cache.set(k,z)
  }
  const h=cache.get(k),a=u%1,b=v%1,p=Math.floor(u-i*g.cw)+w*Math.floor(v-j*g.ch),q=p+w
  if(Math.min(h[p],h[p+1],h[q],h[q+1])<0)continue
  return ((h[p]*(1-a)+h[p+1]*a)*(1-b)+(h[q]*(1-a)+h[q+1]*a)*b)*.1
 }
 throw Error('Terrain absent')
}
const sites=[['Arborescence',129.76,-759.43,tours],['Métamorphose',540,-1034,tours],
 ['IceParc',460,-1124,glace],['Les Kalouguine',2660,-1913,glace]]
const data=sites.map(([name,x,y,draw])=>{
 const index=new Map(),vertices=[],triangles=[],colors=[],h=level(x,y)
 function vertex([X,Y,Z]){
  const p=[X-x,y-Y,Z-h].map(n=>Math.round(n*10000)/10000)
  if(!p.every(Number.isFinite))throw Error(name)
  const k=p.join(',')
  if(!index.has(k)){index.set(k,vertices.length);vertices.push(p)}
  return index.get(k)
 }
 const scene=Object.assign(new Formes(),{x,y,aerial:false,R:180,m:{s:6,layers:{buildings:true}},
  close:(X,Y,r)=>Math.hypot(X-x,Y-y)<r,level,
  tri(a,b,c,k=0xffffff){
   const f=[vertex(a),vertex(c),vertex(b)]
   if(new Set(f).size<3)return
   triangles.push(f)
   colors.push((typeof k==='number'?color(k):k).map(e=>Math.round(Math.max(0,Math.min(1,e))*255)))
  }
 })
 const ids=draw(scene)
 if(!ids.length||!triangles.length)throw Error('Modèle vide '+name)
 console.log({name,ids,h,triangles:triangles.length})
 return {name,origin:[x,-y,h],ids,vertices,triangles,colors}
})
writeFileSync(process.argv[2],gzipSync(JSON.stringify(data)))
