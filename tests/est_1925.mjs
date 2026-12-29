// Contrôle local, sans navigateur ni source distante.
import assert from 'node:assert/strict'
import {readFileSync as lire} from 'node:fs'
import {gunzipSync as extraire} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {construireSurvol,projeterSurvol} from '../app/src/main/assets/atlas/survol.js'
import {est1925,recouvertEst} from '../app/src/main/assets/atlas/est-1925.js'
import {patrimoineTemps,remplace,empreintesPlan} from '../app/src/main/assets/atlas/patrimoine-temps.js'

const sites=est1925(plane)
const hauteurs={
 'boule-or':[12,14],andard:[26,29],brain:[31,34],corne:[25,28],
 baune:[38,41],foudon:[26,29],sarrigne:[16,17],mathurin:[41,43],
 bohalle:[30,32],dagueniere:[33,35],briancon:[21,24]
}
assert.equal(sites.length,Object.keys(hauteurs).length)
assert.equal(new Set(sites.map(s=>s.batiId)).size,sites.length)
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length)
assert(!recouvertEst(0,1925)&&!recouvertEst(undefined,1925))

function verifieTuile({batiId,xy:[x,y]}){
 const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
 const u=Math.floor((x+U/2-R*.555*rad)/U*16384)
 const v=Math.floor((y+U/2-R*Math.asinh(Math.tan(47.47*rad)))/U*16384)
 const chemin='../app/src/main/assets/atlas/data/bati/'+u+'/'+v+'.bin'
 const couche=mvt(extraire(lire(new URL(chemin,import.meta.url)))).batiments
 const f=tileFeatures(couche,14,u,v).find(t=>t.id===batiId)
 assert(f&&Math.hypot(f.X-x,f.Y-y)<19,'Mauvaise parcelle '+batiId)
 assert(remplace(f,1925),'Volume contemporain en double '+batiId)
 for(const an of [0,1900,1924,1925,1926,1950,1965,1980,2000,2010])
  assert.equal(recouvertEst(batiId,an),an===1925)
}

function scene({xy:[x,y],id,batiId},batiments){
 const z=Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:15,va:new Float32Array(1800),m:{layers:{buildings:batiments}},
  F:{bati:[{X:x,Y:y,id:batiId},{X:x+200,Y:y,id:1}]},code:54,protege:true,
  level:()=>0,z:()=>0,empreintes:[],
  footprint(points){this.empreintes.push(points)}
 })
 patrimoineTemps(z,1925,[])
 assert.equal(z.code,54)
 assert.equal(z.protege,true)
 if(!batiments){assert.equal(z.n,0);return}
 assert(z.n>27*90&&z.n%27===0,id)
 assert.deepEqual(z.F.bati.map(f=>f.id),[1])
 assert(z.empreintes.length>0&&z.empreintes.flat(2).every(Number.isFinite))
 const v=z.va.subarray(0,z.n)
 assert(v.every(Number.isFinite))
 let haut=-Infinity
 for(let i=2;i<v.length;i+=9)haut=Math.max(haut,v[i])
 const [min,max]=hauteurs[id.slice(4)]
 assert(haut>=min&&haut<=max,id+' sommet incohérent '+haut)
}

function survol({xy:[X,Y],id},s,a){
 const ca=Math.cos(a),sa=Math.sin(a),w=394,h=360,T=712,cp=.72
 const m={ca,sa,cp,sp:Math.sqrt(1-cp*cp),s,w,h,X,Y,exaggeration:1,model:{get(){return 0}},
  layers:{buildings:true,trams:false,trees:true,relief:true,labels:true,textures:false},
  temps:{detail:()=>false,construire:z=>patrimoineTemps(z,1925,[])}}
 const batch=construireSurvol(m,{},[],{save(){},restore(){}},w,h,T,s,
  w*.5-s*(X*ca-Y*sa),T*.5-s*(X*sa+Y*ca),null)
 assert(batch.v.length>0&&batch.v.length%18===0&&batch.v.every(Number.isFinite),id)
 const pixels=new Uint32Array(w*h),pick=new Uint32Array(w*h),front=new Float32Array(w*h).fill(-100)
 const mask=new Uint8Array(Math.ceil(w*h/8))
 projeterSurvol(batch,w,h,pixels,pick,front,0,mask)
 assert(pixels.some(v=>v!==0)&&mask.some(v=>v!==0),id)
}

for(const s of sites){
 verifieTuile(s)
 scene(s,true)
 scene(s,false)
 let traces=0
 const c={save(){},restore(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},fill(){traces++},stroke(){}}
 empreintesPlan({X:s.xy[0],Y:s.xy[1],s:6,w:200,h:200,layers:{buildings:true},c},1925)
 assert(traces>0,s.id+' invisible en plan')
 for(const echelle of [.83,1.8,4.1])for(const cap of [-1.34,.4])survol(s,echelle,cap)
}
console.log(sites.length+' édifices de l’Est en 1925 · parcelles, dates, plan, rue et '+sites.length*6+' projections 3D vérifiés.')
