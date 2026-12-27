import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {registerHooks} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const D=resolve(process.env.DIST||'app/src/main/assets/atlas')
const toURL=file=>pathToFileURL(D+'/'+file).href
const mod=file=>import(toURL(file))
// Geometry-only test. The 48 repeated blank placeholder swatches
// are removed, leaving their UV rectangles and wall paths in place.
registerHooks({load(url,ctx,next){const r=next(url,ctx)
 if(![toURL('facades.js'),toURL('quartiers.js'),toURL('matieres.js')].includes(url))return r
 const src=String(r.source)
 return {...r,source:url.endsWith('facades.js')?src.replace(/^  surface\(c,126,126,[^;]*;/m,''):src}
}})
const {walls}=await mod('facades.js')
const {readMeshes}=await mod('maillages.js')
const {mvt}=await mod('vendor/mvt.js')
const {default:earcut}=await mod('vendor/earcut.js')
const {toitPole}=await mod('poles.js')
const {lieuModele}=await mod('edifices.js')
const read=(key)=>JSON.parse(fs.readFileSync(D+'/data/'+key+'.json'))
const bin=(key)=>gunzipSync(fs.readFileSync(D+'/data/'+key+'.bin'))
const R=6378137*Math.cos(47.47*Math.PI/180),U=2*Math.PI*R,T=U/2**14,ox=R*(-.555)*Math.PI/180,oy=-R*Math.asinh(Math.tan(47.47*Math.PI/180))
// Pour faciliter le repérage sur le terrain, conserver le premier sommet
// de l’emprise et le nombre de pans à vérifier. Il ne s’agit pas d’une entrée.
const observations=['objet_ign;longitude;latitude;raison;pans_sous_2m']
function flag(item,x,y,reason,count=0){
 const p=item.loadGeometry()[0][0]
 const lon=360*(x+p.x/item.extent)/16384-180
 const lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+p.y/item.extent)/16384)))*180/Math.PI
 observations.push([item.id,lon.toFixed(7),lat.toFixed(7),reason,count].join(';'))
}
const meshes=new Map(),skip=new Set([44278282,44651248,44276833,44273380,44273379,44273385,44273381,44278306,44273378,44273359,44275655])
const noop=()=>{}
const c=new Proxy({},{get:()=>noop})
const z={aerial:false,x:0,y:0,m:{s:2,layers:{roofs:true},model:{mesh:meshes}},F:{},level:()=>0,page:{piece:()=>null,c},skins:[],close:()=>false,bar:noop,box:noop,quad:noop,tri:noop}
const summary={tuiles:0,meshes:0,batiments:0,eligibles:0,façades:0,nonHorizontales:0,impropres:0,pente05:0,trianglesToit:0,multiAnneaux:0,anormales:0,temoins:[]}
for(const type of ['toits','mns'])for(const name of read(type+'/index')){
 const key=type+'/'+name
 const raw=bin(key),tile=readMeshes(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
 for(const [id,m]of tile){
  summary.meshes++
  if(process.env.TOUTES==='1'||type==='toits'||id%12===5)meshes.set(id,m)
 }
}
for(const key of read('bati/index')){
 const [x,y]=key.split('/').map(Number)
 const layer=mvt(bin('bati/'+key)).batiments
 summary.tuiles++
 for(let i=0;i<layer.length;i++){
  const item=layer.feature(i),id=item.id,p=item.properties,w=T/item.extent
  summary.batiments++
  if(!meshes.has(id)){if(process.env.TOUTES==="1")flag(item,x,y,"toit_simplifie");continue}
  if(!p.h||p.h<2.8||p.n==='Château'||p.n==='Eglise'||p.n==='Chapelle'||skip.has(id)||lieuModele(id)||toitPole(id)!=null)continue
  const mesh=meshes.get(id)
  const lines=item.loadGeometry().map(l=>l.map(pt=>({x:x*T-U/2-ox+pt.x*w,y:y*T-U/2-oy+pt.y*w})))
  const X=lines[0][0].x,Y=lines[0][0].y
  const f={id,p,lines,b:[X,Y,X,Y],X,Y}
  z.F={bati:[f]};z.x=X;z.y=Y;z.origin=mesh.floor;z.skins.length=0
  z.tri=(a,b,c)=>{if(!Number.isFinite(a[2]+b[2]+c[2]))summary.anormales++
   if(Math.abs((a[0]-b[0])*(c[1]-b[1])-(c[0]-b[0])*(a[1]-b[1]))>1e-5)summary.trianglesToit++
  }
  walls(z,earcut)
  if(!z.skins.length)continue
  const base=summary.impropres
  summary.eligibles++
  if(lines.length>1)summary.multiAnneaux++
  for(const {a,b,A,B,len,levels}of z.skins){
   summary.façades++
   const dh=Math.abs(A[2]-B[2])
   if(!Number.isFinite(dh)||A[2]<=a[2]||B[2]<=b[2])summary.anormales++
   if(dh>.05)summary.nonHorizontales++
   if(dh>=.5){
    summary.pente05++
    if(summary.temoins.length<4||id===44275329)summary.temoins.push({id,len,dh,levels})
   }
   if((A[2]-a[2]+B[2]-b[2])/(2*levels)<2)summary.impropres++
  }
  if(summary.impropres>base)flag(item,x,y,"hauteur_graphique",summary.impropres-base)
 }
}
console.log(JSON.stringify(summary,null,2))
assert.equal(summary.anormales,0)
if (process.env.TOUTES==='1') {
  assert.equal(summary.eligibles,120138)
  assert.equal(summary.façades,831767)
  assert.equal(summary.nonHorizontales,0)
  assert.equal(summary.meshes,157628)
  assert.equal(summary.impropres,9420)
  assert.equal(observations.filter(r=>r.includes("toit_simplifie")).length,7755)
  if(process.argv[2])fs.writeFileSync(process.argv[2],observations.join('\n')+'\n')
}
