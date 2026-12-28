import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {indexMns} from '../app/src/main/assets/atlas/controle-mns.js'
import {readMeshes} from '../app/src/main/assets/atlas/maillages.js'
import {versants,faitages} from '../app/src/main/assets/atlas/versants.js'
import {profilLocal} from '../app/src/main/assets/atlas/quartiers.js'
const root='app/src/main/assets/atlas/'
const load=f=>gunzipSync(file(root+f))
const bytes=f=>{const b=load(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const index=k=>JSON.parse(file(root+'data/'+k+'/index.json'))
const edit=indexMns(bytes('hauteurs-mns.bin')),fine=new Map()
for(const key of index('toits'))for(const [id,m]of readMeshes(bytes('data/toits/'+key+'.bin'),edit))fine.set(id,m)
const insee=new Map(gunzipSync(file('docs/saint-aubin/controle/inventaire.csv.gz')).toString().trim().split(/\r?\n/).slice(1).map(l=>{
 const [id,city]=l.split(';');return [+id,city]
}))
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad)),size=U/16384
let total=0,measured=0,count=0,cap=0,tri=0,source=0
const rows={},variants={},samples={},exporter=process.argv.includes("--export")
for(const key of index('mns'))for(const [id,m]of readMeshes(bytes('data/mns/'+key+'.bin'),edit))fine.set(id,m)
assert.equal(fine.size,157628)
for(const key of index('bati')){
 const [x,y]=key.split('/').map(Number)
 const tile=mvt(load('data/bati/'+key+'.bin')).batiments
 for(let j=0;j<tile.length;j++){
  const item=tile.feature(j),p=item.properties,id=item.id,mesh=fine.get(id)
  total++
  if(!mesh)continue
  measured++
  const style=profilLocal({p,id})
  if(!style.g?.kit)continue
  const lines=item.loadGeometry().map(ring=>ring.map(q=>({x:q.x*(size/item.extent)+x*size-U/2-cx,y:q.y*(size/item.extent)+y*size-U/2-cy})))
  const f={id,p,lines},roof=versants(f,mesh)
  if(!roof)continue
  const code=insee.get(id)
  assert(code)
  rows[code]=(rows[code]||0)+1
  const {v,q,ridges,shape,fit}=roof
  assert.equal(versants(f,mesh),roof)
  assert(lines.length===1&&fit.error<=.24&&fit.rise>=.85&&ridges.length)
  variants[fit.kind]=(variants[fit.kind]||0)+1
  const {a,b,l,r,t,d}=shape
  let area=0,expected=0
  for(let k=0;k<v.length;k+=3){
   const u=(a*v[k]+b*v[k+1])*.1,w=(a*v[k+1]-b*v[k])*.1
   const h=fit.eave+fit.slope*Math.min(fit.kind==='v'?Infinity:Math.min(u-l,r-u),fit.kind==='u'?Infinity:Math.min(w-t,d-w))
   assert(Math.abs(v[k+2]*.1-h)<.00001)
  }
  for(let i=1;i<lines[0].length;i++){
   const A=lines[0][i-1],B=lines[0][i]
   expected+=(A.x*B.y-A.y*B.x)*.5
  }
  for(let k=0;k<q.length;k+=3){
   const i=q[k]*3,j=q[k+1]*3,s=q[k+2]*3,det=(v[j]-v[i])*(v[s+1]-v[i+1])-(v[s]-v[i])*(v[j+1]-v[i+1])
   assert(det*expected>0)
   area+=det*.005
  }
  assert(Math.abs(area-expected)<.001,'couverture de '+id)
  faitages({quad(...p){assert(p.flat().every(Number.isFinite));cap++}},roof,mesh.floor,style.roof)
  if(exporter)process.stdout.write(JSON.stringify([id,Array.from(v),Array.from(q),ridges])+'\n')
  count++;tri+=q.length/3;source+=mesh.q.length/3
  if(!samples[code]&&p.m2>70)samples[code]=[id,lines[0][0]]
 }
}
console.error({total,measured,count,tri,source,cap,variants,rows})
if(process.argv.includes('--sites'))console.error(samples)
assert.equal(total,165383)
assert.equal(measured,157628)
assert.equal(Object.keys(rows).length,29)
assert(tri<source&&cap>0)
assert.equal(count,4135)
assert.equal(cap,2*5798)
assert.equal(tri,19354)

// Vérifier la pose avant et arrière. Un pan de mur ne reçoit pas de
// gouttière si la pente remonte dès le bord ou si le mur est mitoyen.
import {reliefs,lecture} from '../app/src/main/assets/atlas/architecture.js'
const maison={id:16487011}
const g=lecture(maison)
const dalle={v:new Int32Array([0,0,50,100,0,50,100,40,78,0,40,78]),q:new Uint16Array([0,1,2,2,3,0])}
const at=(z,m=maison,gabarit=g,k=g.pan,shop=false)=>{
 const poses=[]
 const context={aerial:z,m:{layers:{roofs:true},model:{get:()=>0,mesh:new Map([[m.id,dalle]])},s:8},
    origin:0,level:()=>0,close:()=>true,tri(){},box(...args){if(args[6]===0x52667b)poses.push(args)}}
 reliefs(context,m,gabarit,k,[0,0,5],[10,0,5],1,0,10,0,5,2,shop)
 return poses
}
for(const aerial of [false,true]){
 const a=at(aerial)
 assert.equal(a.length,2)
 assert.equal(at(aerial,maison,g,g.pan,true).length,1)
 assert.equal(at(aerial,maison,g,2).length,0)
 assert.equal(at(aerial,maison,{...g,rise:0}).length,0)
 dalle.v[5]=69
 assert.equal(at(aerial).length,0)
 dalle.v[5]=50
}
