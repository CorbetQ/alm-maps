import assert from 'node:assert/strict'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {Scene,inside} from '../app/src/main/assets/atlas/scene.js'
import {construireSurvol,projeterSurvol} from '../app/src/main/assets/atlas/survol.js'
import {patrimoineTemps,remplace} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {ardoisieres} from '../app/src/main/assets/atlas/ardoisieres-temps.js'

const etats=ardoisieres(plane)
const fiches=new Map(etats.map(f=>[f.id.slice(0,-5),f]))
assert.equal(fiches.size,8)
assert.equal(etats.length,new Set(etats.map(f=>f.id)).size)
const n={1900:0,1950:3,1965:7,1980:8,2000:8,2010:8}
const mesures={}
for(const an of [1900,1950,1965,1980,2000,2010]){
 let hautes=0,projections=0,volumes=0
 for(const [nom,s] of fiches){
  const [x,y]=s.xy
  const actuels=etats.filter(t=>t.id.startsWith(nom+'-')&&t.debut<=an&&an<t.fin)
  assert(actuels.length<=1)
  if(!actuels.length)continue
  const [t]=actuels
  volumes+=t.empreintes.length
  const bati={id:-1,X:x,Y:y}
  const z=Object.assign(Object.create(Scene.prototype),{
   x,y,n:0,R:49,va:new Float32Array(1800),m:{layers:{buildings:true,trams:false}},
   F:{bati:[bati]},code:19,protege:true,level:()=>0,z:()=>0,empreintes:[],
   footprint(ring){this.empreintes.push(ring.map(([x,y])=>({x,y})))}
  })
  patrimoineTemps(z,an,[])
  assert(z.n>0&&z.n%27===0&&z.va.subarray(0,z.n).every(Number.isFinite),nom+' '+an)
  const tour=z.empreintes.some(r=>inside(x,y,r))
  assert.equal(remplace(bati,an),tour,nom+' '+an)
  let hauteur=0
  for(let i=0;i<z.n;i+=9)if(Math.hypot(z.va[i],z.va[i+1])<8)hauteur=Math.max(hauteur,z.va[i+2])
  assert.equal(hauteur>18,tour,nom+' '+an)
  if(tour)hautes++
  if(nom==='monthibert-7')assert.equal(tour,an>=1976)
  // Les trois niveaux de détail traversent le même raster que le reste de l'atlas.
  for(const [a,q] of [[0,.81],[1,1.8],[2.5,4.6]]){
   const w=384,h=320,T=640,cp=.61,sp=Math.sqrt(1-cp*cp),ca=Math.cos(a),sa=Math.sin(a)
   const m={ca,sa,cp,sp,s:q,w,h,X:x,Y:y,exaggeration:1,model:{get(){return 0}},
    layers:{buildings:true,trams:false,relief:true,labels:true,textures:false},
    temps:{detail:()=>false,construire:z=>patrimoineTemps(z,an,[])}}
   const lot=construireSurvol(m,{},[],{save(){},restore(){}},w,h,T,q,
    w*.5-q*(x*ca-y*sa),T*.5-q*(x*sa+y*ca),null)
   assert(lot.v.length>0&&lot.v.length%18===0&&lot.v.every(Number.isFinite))
   const pixels=new Uint32Array(w*h),pick=new Uint32Array(w*h),front=new Float32Array(w*h).fill(-100)
   const masque=new Uint8Array(Math.ceil(w*h/8))
   projeterSurvol(lot,w,h,pixels,pick,front,0,masque)
   assert(masque.some(v=>v!==0),nom+' '+an)
   projections++
  }
 }
 assert.equal(hautes,n[an])
 mesures[an]={hautes,volumes,projections}
}
console.table(mesures)
