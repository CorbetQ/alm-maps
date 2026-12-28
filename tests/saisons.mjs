// Exécution hors réseau avec Node 24, depuis la racine.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {arbresProches} from '../app/src/main/assets/atlas/arbres-proches.js'
import {saisonDuJour,appliquerSaison,actualiserSol,feuillage,branchage,forceVent,sol,mouiller} from '../app/src/main/assets/atlas/saisons.js'
import {fetchMeshes} from '../app/src/main/assets/atlas/maillages.js'
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {Atlas}=await import('../app/src/main/assets/atlas/atlas.js')
const {Streets}=await import('../app/src/main/assets/atlas/sols.js')
const liste=['hiver','hiver','printemps','printemps','printemps','ete','ete','ete','automne','automne','automne','hiver']
for(let mois=0;mois<12;mois++)assert.equal(saisonDuJour(Date.UTC(2026,mois,15)),liste[mois])
assert.equal(saisonDuJour(Date.parse('2026-02-28T22:59:59Z')),'hiver')
assert.equal(saisonDuJour(Date.parse('2026-02-28T23:00:00Z')),'printemps')
assert.equal(saisonDuJour(Date.parse('2026-08-31T22:00:00Z')),'automne')
let repaints=0,updates=0,rue=0
const carte={planCache:1,reliefCache:1,gestureBase:1,model:{update(){updates++}},redraw(){repaints++},ambianceModifiee(){rue++},layers:{}}
for(const k of ['hiver','printemps','ete','automne']){
 assert.equal(appliquerSaison(carte,k),k)
 appliquerSaison(carte,k)
}
assert.deepEqual([repaints,updates,rue],[4,4,4])
assert.deepEqual([carte.planCache,carte.reliefCache,carte.gestureBase],[null,null,null])
assert.equal(appliquerSaison(carte,'incorrect',Date.UTC(2026,1,1)),'hiver')
assert.equal(carte.modeSaison,'auto')
assert.notEqual(sol(carte,'wood','#abc'),'#abc')
carte.layers.photo=true
assert.equal(sol(carte,'wood','#abc'),'#abc')
assert.equal(actualiserSol(carte,{rain:.9,snow:true},0),0)
assert.equal(actualiserSol(carte,{rain:.9},0),3)
assert.equal(actualiserSol(carte,{rain:0},359999),3)
assert.equal(actualiserSol(carte,{rain:0},360000),2)
assert.equal(actualiserSol(carte,{rain:0},720000),1)
mouiller(carte,null,null) // aucune retouche de l'orthophoto
assert.equal(actualiserSol(carte,{rain:0},1080000),0)
assert.equal(forceVent({sky:{wind:.61}}),.61)
assert.equal(forceVent({sky:{wind:.61},reduceMotion:true}),0)
assert.equal(forceVent({}),0)
let branches=0
branchage({close:()=>true,bar(a,b){assert([...a,...b].every(Number.isFinite));branches++}},772,-412,5,9,3)
assert.equal(branches,41)
const arbres=JSON.parse(gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/arbres.bin',import.meta.url))))
let denudes=0,fleurs=0
for(const [x,y] of arbres){
 const c=feuillage('printemps',x*.1,y*.1)
 assert.equal(c,feuillage('printemps',x/10,y/10))
 assert.equal(feuillage('ete',x/10,y/10),null)
 if(c>>16>220)fleurs++
 if(!feuillage('hiver',x/10,y/10))denudes++
}
assert(denudes>arbres.length*.7&&denudes<arbres.length*.94)
assert(fleurs>arbres.length*.1&&fleurs<arbres.length*.33)
const complet=(x,y,w,h=w)=>arbres.filter(a=>Math.abs(a[0]-x*10)<=w*10+.001&&Math.abs(a[1]-y*10)<=h*10+.001)
const serie=Array.from({length:96},(_,i)=>[-1100+i*17,-320+Math.round(482*Math.sin(i*.27)),117])
const index=(...a)=>arbresProches(arbres,...a)
for(const v of [...serie,[0,0,4000],[0,0,128,64],[-256,-128,256,512],[0,0,0],[0,0,1280,2]]){
 const resultat=index(...v),temoin=complet(...v)
 assert.equal(resultat.length,temoin.length)
 assert(resultat.every((a,i)=>a===temoin[i]),'mêmes instances dans le même ordre')
}
// Vérification indépendante des occultations sur des cadres tournés.
for(let i=0;i<32;i++){
 const a=i*.59,c=Math.cos(a),s=Math.sin(a),[x,y]=serie[i*3],W=810,H=1250,d=2+(i%6)
 const dx=((W+2)*Math.abs(c)+(H+2)*Math.abs(s))/(2*d)
 const dy=((W+2)*Math.abs(s)+(H+2)*Math.abs(c))/(2*d)
 const vus=new Set(index(x,y,dx,dy))
 for(const t of arbres){
  const u=Math.round(W/2+((t[0]/10-x)*c-(t[1]/10-y)*s)*d)
  const v=Math.round(H/2+((t[0]/10-x)*s+(t[1]/10-y)*c)*d)
  if(u>=0&&u<W&&v>=0&&v<H)assert(vus.has(t))
 }
}
function duree(fn){
 const essais=[]
 for(let k=0;k<5;k++){
  const t=performance.now()
  for(const a of serie)fn(...a)
  essais.push(performance.now()-t)
 }
 return essais.sort((a,b)=>a-b)[2].toFixed(2)
}
console.log({arbres:arbres.length,denudes,fleurs,vues:serie.length,balayage_ms:duree(complet),index_ms:duree(index)})
// Préchargement borné aux deux cases de destination. Un échec prédictif
// ne doit pas inscrire de tuile manquante ni produire un message d'erreur.
const carteTest=Object.assign(Object.create(Atlas.prototype),{layers:{buildings:true},tiles:new Map(),missing:new Set(),plan:{has:()=>true},bati:{has:()=>true}})
let requetes=[]
globalThis.fetch=async url=>{requetes.push(url);return new Response(null,{status:404})}
carteTest.anticiper(600,-300,2)
carteTest.anticiper(6000,-3000,2)
assert.equal(requetes.length,2)
assert.equal(carteTest.tiles.size,2)
await new Promise(r=>setImmediate(r))
assert.equal(carteTest.tiles.size,0)
assert.equal(carteTest.missing.size,0)
carteTest.layers.light=true
carteTest.anticiper(600,-300,2)
assert.equal(requetes.length,2)
// Le code 204 est réservé à un paquet facultatif non installé.
globalThis.fetch=async url=>url.endsWith('index.json')?Response.json({step:1000,cells:['0_0']}):new Response(null,{status:204})
assert.equal((await fetchMeshes('10/1')).size,0)
const rues=new Streets({layers:{streets:true},s:3,cp:1,sp:0,model:{update(){}}})
for(let i=0;i<3;i++){
 assert.equal(rues.select([-20,-20,700,700],{}),null)
 await new Promise(r=>setImmediate(r))
}
assert(!rues.pending)
assert.deepEqual(rues.absent,[])
assert.equal(rues.cells.get('0_0').data,null)
globalThis.fetch=async()=>new Response(null,{status:404})
await assert.rejects(fetchMeshes('10/1'),/10\/1/)
console.log('Saisons, sol, vent, prédiction et paquets facultatifs vérifiés.')
