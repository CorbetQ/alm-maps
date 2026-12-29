// Exécuter avec node tests/reseaux_temps.mjs, sans réseau ni navigateur.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {construireSurvol,projeterSurvol} from '../app/src/main/assets/atlas/survol.js'
import {lignesTemps,reseauxTemps} from '../app/src/main/assets/atlas/reseaux-temps.js'
const lire=nom=>readFileSync(new URL('../app/src/main/assets/'+nom,import.meta.url))
const tram=JSON.parse(lire('chrono/tram1900.json'))
const moderne=JSON.parse(gunzipSync(lire('atlas/data/ouvrages.bin')))
const avant=JSON.stringify(tram)
const annees=[1900,1950,1965,1980,2000,2010]
const chemin=(an,id)=>lignesTemps(an,tram).find(l=>l.id===id)
const etats=id=>annees.map(an=>chemin(an,id)?.statut)
assert.deepEqual(lignesTemps(0,tram),[])
assert.deepEqual(etats('seg'),['voyageurs','fret','fret','fret','désaffectée','désaffectée'])
assert.deepEqual(etats('pruniers'),[undefined,'fret',...Array(4).fill('déposée')])
assert.equal(chemin(1950,'T').statut,'désaffectée')
assert.equal(chemin(1950,'É'),undefined)
assert.equal(chemin(1900,'A'),undefined)
const A=chemin(2010,'A').points.map(plane)
const longueur=A.slice(1).reduce((d,[x,y],i)=>d+Math.hypot(x-A[i][0],y-A[i][1]),0)
assert(longueur>11500&&longueur<12500)
for(const [u,v] of [[255,-130],[21,-475],[245,-720],[195,-1160],[-3090,-4629]])
 assert(A.some(([x,y])=>Math.hypot(x-u,y-v)<135))
assert(!A.some(([x,y])=>x>550&&y< -260),'pas de déviation moderne par la mairie')
for(const an of annees){
 const lignes=lignesTemps(an,tram)
 assert.equal(new Set(lignes.map(l=>l.id)).size,lignes.length)
 const t=lignes.filter(l=>l.type==='tram')
 assert.equal(t.length,an===1900?tram.length:an===1950||an===2010?1:0)
 assert.equal(t.some(l=>l.statut==='voyageurs'),an===1900)
 assert.equal(t.some(l=>l.statut==='chantier'),an===2010)
 for(const l of lignes){
  assert(l.nom&&l.source.startsWith('https://')&&l.precision&&l.statut)
  assert.equal(l.an,an)
  assert(l.points.length>1&&l.points.every(([x,y])=>x>-.75&&x<-.29&&y>47.32&&y<47.64))
 }
 const lignes3D=reseauxTemps(an,plane)
 const F={rail:[{X:3050,Y:-790},{X:2800,Y:-4200}],highways:{model:moderne,flat:moderne}}
 lignes3D.filtrer(F)
 assert.equal(F.rail.length,an<1965?1:2)
 for(const id of [49597796,747921010])assert.equal(F.highways.model.some(v=>v.id===id),an>=1965)
 assert(lignes3D.sansArbre(890,-2478))
 assert.equal(lignes3D.sansArbre(341,-806),an<=1965)
 assert(!lignes3D.sansArbre(9000,-1000))
 const scene=(x,y)=>{
  const z=Object.assign(Object.create(Scene.prototype),{x,y,n:0,R:45,va:new Float32Array(1800),
   m:{layers:{}},F:{},code:12,protege:true,z:()=>0,level:()=>0})
  lignes3D.construire(z)
  assert.equal(z.code,12);assert.equal(z.protege,true)
  assert(z.n%27===0&&z.va.subarray(0,z.n).every(Number.isFinite))
  return z.n
 }
 assert.equal(scene(254,-130)>0,an===2010,'la motrice de 1900 est traitée par patrimoine-temps')
 assert.equal(scene(-3100,2864)>0,an===1950)
 assert.equal(scene(341,-814)>0,an<=1965||an===2010,'Le chantier A traverse en partie l’ancienne gare')
 assert(scene(890,-2480)>0)
 // Le survol du pont ferroviaire doit produire des triangles et des pixels.
 const X=890,Y=-2480,w=340,h=220,T=440,s=3.4,cp=.61
 const m={ca:1,sa:0,cp,sp:Math.sqrt(1-cp*cp),s,w,h,X,Y,exaggeration:1,model:{get(){return 0}},
  layers:{buildings:false,relief:true,labels:true,textures:false},temps:lignes3D}
 const batch=construireSurvol(m,{},[],{save(){},restore(){}},w,h,T,s,w*.5-s*X,T*.5-s*Y,null)
 assert(batch.v.length>0&&batch.v.every(Number.isFinite))
 const pixels=new Uint32Array(w*h)
 projeterSurvol(batch,w,h,pixels,new Uint32Array(w*h),new Float32Array(w*h).fill(-100),0,new Uint8Array(Math.ceil(w*h/8)))
 assert(pixels.some(v=>v))
 console.log(an,lignes.length,'fiches, dont',t.length,'tram')
}
assert.equal(JSON.stringify(tram),avant)

// Pruniers en 1900. Ne pas conserver les deux réservations de piles dans
// le polygone d'eau, ni polluer la même tuile utilisée en vis-à-vis.
for(const cle of ['12/2041/1433','14/8164/5732']){
 const couche=mvt(gunzipSync(lire('atlas/data/plan/'+cle+'.bin'))).plan
 const objets=tileFeatures(couche,...cle.split('/').map(Number),()=>null)
 const water=objets.filter(f=>f.p.c==='water'&&f.p.s===1429911)
 const compte=F=>F.water.reduce((s,f)=>s+f.lines.length,0)
 const source=compte({water})
 const avant={water},apres={water}
 reseauxTemps(1900,plane).filtrer(avant)
 reseauxTemps(1950,plane).filtrer(apres)
 assert.equal(compte(avant),source-2)
 assert.equal(compte(apres),source)
 assert.equal(compte({water}),source)
 assert.deepEqual(avant.water.map(f=>f.lit),water.map(f=>f.lit))
}
