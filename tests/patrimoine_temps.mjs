import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {Scene,inside} from '../app/src/main/assets/atlas/scene.js'
import {construireSurvol,projeterSurvol} from '../app/src/main/assets/atlas/survol.js'
import {paquetSurvol} from '../app/src/main/assets/atlas/paquet-survol.js'
import {patrimoineTemps,motricesTemps,remplace} from '../app/src/main/assets/atlas/patrimoine-temps.js'

// Les barres modernes empiètent parfois seulement par leur extrémité.
for(const [id,premiere] of [[44279007,1985],[3324679,2001],[44279847,2000],[44279006,1971],[44278837,1944]]){
 const objet={id,X:0,Y:0}
 assert.equal(remplace(objet,1900),true)
 assert.equal(remplace(objet,premiere-1),true)
 assert.equal(remplace(objet,premiere),false)
 assert.equal(remplace(objet,0),false)
}
const lignes=JSON.parse(readFileSync(new URL('../app/src/main/assets/chrono/tram1900.json',import.meta.url)))
const ralliement=[-.551815,47.471181]
const sites=[
 ['Cirque-théâtre',[-.55531,47.47411],1962],
 ['Halles de la République',[-.55553,47.47260],1971],
 ['Saint-Laud',[-.556748,47.464512],2001],
 ['Saint-Serge',[-.550684,47.477040],1944]
]
const rouge=(r,g,b)=>r>110&&r>g*2&&r>b*2
function rue(gps,an,reseau=[],buildings=true,trams=true){
 const [x,y]=plane(gps)
 // Le stockage et la croissance des tampons viennent de Scene. Aucun DOM
 // requis pour la vérification des triangles, des UV ou des collisions.
 const z=Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:60,va:new Float32Array(1800),m:{layers:{buildings,trams}},
  F:{bati:[{X:x,Y:y,id:1},{X:x+325,Y:y,id:2}]},code:123,protege:true,
  level:()=>0,z:()=>0,empreintes:[],
  footprint(ring){this.empreintes.push(ring.map(([x,y])=>({x,y})))}
 })
 patrimoineTemps(z,an,reseau)
 assert.equal(z.code,123)
 assert.equal(z.protege,true)
 assert.equal(z.n%27,0)
 const data=z.va.subarray(0,z.n)
 assert(data.every(Number.isFinite))
 let haut=-Infinity
 for(let i=0;i<z.n;i+=9)haut=Math.max(haut,data[i+2])
 const occupe=z.empreintes.some(ring=>inside(x,y,ring))
 assert(z.F.bati.some(f=>f.id===2))
 return {z,occupe,haut}
}
for(const [nom,gps,fin] of sites){
 for(const an of [1900,1950,1965,1980,2000,2010,0]){
  const {z,occupe,haut}=rue(gps,an)
  const existe=an===1900||an>0&&an<fin
  assert.equal(occupe,existe,nom+' • '+an)
  assert.equal(z.F.bati.length,existe?1:2)
  if(existe){
   assert(z.n/27>150)
   if(nom.startsWith('Halles'))assert(Math.abs(haut-15.7)<.2)
  }
 }
 assert.equal(rue(gps,1900,[],false).z.n,0)
}
// Après le bombardement, seules les arrivées sont encore en service.
const saintLaud=sites[2][1]
assert(rue(saintLaud,1950).z.n>0&&rue(saintLaud,1950).z.n<rue(saintLaud,1900).z.n)
const [gx,gy]=plane(saintLaud)
const aile={id:1,X:gx-64,Y:gy-16}
assert(remplace(aile,1900)&&!remplace(aile,1950))
// Trois seuils de changement. À partir de 2001 la gare ordinaire de
// l’atlas remplace la maquette. Les quais restent ouverts à la promenade.
for(const [an,n] of [[1943,5],[1944,2],[1955,2],[1956,5],[1980,5],[2000,7],[2001,0]]){
 const {z,haut}=rue(saintLaud,an)
 assert.equal(z.empreintes.length,n,'volumes de Saint-Laud en '+an)
 if(an>=1956&&an<2001){
  assert(haut>11.8&&haut<12.1)
  for(const v of [12,24.8,39.6])assert(!z.empreintes.some(ring=>inside(gx+v*.131,gy+v*.991,ring)))
  assert.equal(rue(saintLaud,an,[],false).z.n,0)
 }
}
for(const id of [3324679,21321164,21321166,44275654,44275655,44278259])
 for(const an of [1965,1980,2000])assert(remplace({id,X:0,Y:0},an))
assert(!remplace({id:3324679,X:gx,Y:gy},2001))
// La cour et les quais restent praticables.
assert(!rue([-.55676,47.46477],1900).occupe)
assert(!rue([-.55096,47.47743],1900).occupe)
assert.equal(rue(ralliement,1950,lignes,false).z.n,0)
assert.equal(rue(ralliement,1900,lignes,false,false).z.n,0)
const vehicule=rue(ralliement,1900,[],false).z
motricesTemps(vehicule,lignes,0)
assert(vehicule.n/27>100)
const contientMotrice=a=>{
 for(let i=0;i<a.n;i+=9)if(rouge(...a.va.slice(i+3,i+6).map(c=>c*255)))return true
 return false
}
assert(contientMotrice(vehicule))
const avecRails=rue(ralliement,1900,lignes,false)
assert(avecRails.z.n>vehicule.n)
assert(avecRails.haut>5.6)
const V=lignes.find(l=>l.id==='V')
assert.equal(rue(ralliement,1900,[V],false).z.n,rue(ralliement,1900,[V,V],false).z.n)

// Projection, création du paquet ALV1, puis lecture avec le raster de
// référence de l'application. Les quatre sites et la motrice passent
// dans le même canal de profondeur que les autres maquettes de la ville.
function survol(gps,a,s,tram,an=1900){
 const [X,Y]=plane(gps),w=510,h=410,T=820,cp=.61,sp=Math.sqrt(1-cp*cp)
 const ca=Math.cos(a),sa=Math.sin(a)
 const m={ca,sa,cp,sp,s,w,h,X,Y,exaggeration:1,model:{get(){return 0}},
  layers:{buildings:!tram,trams:tram,relief:true,labels:true,textures:false},
  temps:{detail:()=>false,construire:z=>patrimoineTemps(z,an,lignes)}}
 const batch=construireSurvol(m,{},[],{save(){},restore(){}},w,h,T,s,
  w*.5-s*(X*ca-Y*sa),T*.5-s*(X*sa+Y*ca),null)
 assert(batch.v.length>0&&batch.v.length%18===0&&batch.v.every(Number.isFinite))
 const pixels=new Uint32Array(w*h),pick=new Uint32Array(w*h),front=new Float32Array(w*h).fill(-100)
 const mask=new Uint8Array(Math.ceil(w*h/8))
 const args=[batch,w,h,pixels,pick,front,0,mask]
 assert(paquetSurvol(...args).byteLength>0)
 projeterSurvol(...args)
 assert(pixels.some(v=>v!==0))
 if(tram)assert(pixels.some(v=>rouge(v&255,v>>8&255,v>>16&255)))
 else assert(mask.some(v=>v!==0))
}
for(const a of [0,.82,2.4]){
 for(const [,gps] of sites)for(const s of [.71,1.9,5])survol(gps,a,s,false)
 for(const an of [1965,1980,2000])for(const s of [.71,1.9,5])survol(saintLaud,a,s,false,an)
 survol(ralliement,a,8,true)
}
console.log('Patrimoine, 4 sites, 7 périodes, 66 projections, 2 modes de visite et rails partagés vérifiés.')

// Les deux motrices de la boucle franchissent la couture dans le même sens.
// Une révolution entière revient à la position de départ, sans rebroussement.
const {place1925}=await import('../app/src/main/assets/atlas/ralliement-1925.js')
const boucle=place1925[0].points.map(plane)
const longueur=boucle.slice(1).reduce((s,[x,y],i)=>s+Math.hypot(x-boucle[i][0],y-boucle[i][1]),0)
function voitures(t){
 const z=rue(ralliement,1900,[],false).z
 motricesTemps(z,place1925,t*longueur/3.2)
 assert(contientMotrice(z))
 return z.va.slice(0,z.n)
}
const ecart=(a,b)=>a.reduce((d,v,i)=>Math.max(d,Math.abs(v-b[i])),0)
assert(ecart(voitures(.12),voitures(1.12))<.001)
assert(ecart(voitures(.12),voitures(.18))>1)
assert(ecart(voitures(.81999),voitures(.82001))<.02)
console.log('Tour complet du Ralliement, continuité de la trajectoire et des motrices vérifiés.')
