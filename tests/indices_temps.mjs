import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {chargerIndices,absentPhoto} from '../app/src/main/assets/atlas/indices-temps.js'
import {chargerMillesimes,anneeBati} from '../app/src/main/assets/atlas/millesimes.js'
import {ancienNom} from '../app/src/main/assets/atlas/voirie-temps.js'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {terrains} from '../app/src/main/assets/atlas/terrains-temps.js'

const lire=p=>file(new URL('../app/src/main/assets/atlas/'+p,import.meta.url))
const sauvegarde=globalThis.fetch
try{
 globalThis.fetch=async p=>new Response(lire(p))
 await chargerMillesimes()
 await chargerIndices()
}finally{globalThis.fetch=sauvegarde}

const mots=lire('indices-temps.bin')
assert(mots.length>0&&mots.length%4===0)
const dates=[1900,1950,1965,1980,2000,2010]
for(let i=0;i<mots.length;i+=4){
 const mot=mots.readUInt32LE(i),id=mot>>>6
 assert.equal(anneeBati({id}),0)
 assert.equal(absentPhoto(id,0),false)
 assert.equal(absentPhoto(id,1960),false)
 for(const [j,an] of dates.entries()){
  assert.equal(absentPhoto(id,an),!!(mot&1<<j))
  if(j&&absentPhoto(id,an))assert(absentPhoto(id,dates[j-1]))
 }
}
for(const [actuel,date,ancien] of [
 ['Avenue du 11 Novembre 1918',1900,'Rue des Minimes'],
 ['Avenue du 11 Novembre 1918',1965,'Rue Louis-Gain'],
 ['Avenue du 8 Mai 1945',1965,'Rue du Quinconce'],
 ['Rue Louis Gain',1900,'Rue des Minimes'],
 ['Place du Général Leclerc',1900,'Place du Champ-de-Mars'],
 ['Place Louis Imbach',1900,'Place des Halles'],
 ['Boulevard Saint-Michel',1950,'Rue du Faubourg-Saint-Michel'],
 ['Boulevard du Maréchal Joffre',1900,'Boulevard du Palais'],
 ['Place Pierre Mendès France',1980,'Place du Pélican'],
 ['Rue du 19 Mars 1962',1950,'']
])assert.equal(ancienNom(actuel,date,700,25),ancien)
for(const an of [...dates,0]){
 const ensemble=terrains(plane,an)
 for(const [xy,fin] of [[[-.56636238,47.4715605],1980],[[-.537549,47.4696111],1965],[[-.575,47.49772],2000]]){
  const [X,Y]=plane(xy)
  const zone=!!an&&an<=fin
  assert.equal(ensemble.contient(X,Y),zone)
  const liste=[{X,Y},{X:115,Y:50}],F={tree:liste,street:{all:liste},highways:{flat:liste}}
  ensemble.nettoyer(F)
  assert.equal(liste.length,2)
  for(const a of [F.tree,F.street.all,F.highways.flat])assert.equal(a.length,zone?1:2)
 }
}
console.log(mots.length/4,'indices vérifiés, sept dates, trois emprises et dix odonymes.')

// Les mêmes socles en plan qu'en survol, même en dehors de la ville centre.
const {empreintesPlan}=await import('../app/src/main/assets/atlas/patrimoine-temps.js')
function plan(an,lon=-.56636238,lat=47.4715605,s=1.6){
 const [X,Y]=plane([lon,lat])
 let n=0
 const rien=()=>{},sommet=(x,y)=>{assert(Number.isFinite(x+y));n++}
 const c={save:rien,restore:rien,beginPath:rien,fill:rien,stroke:rien,moveTo:sommet,lineTo:sommet,closePath:rien}
 empreintesPlan({X,Y,s,c,w:420,h:390,layers:{buildings:true}},an)
 return n
}
assert(plan(1965)>16)
assert.equal(plan(2000),0)
assert.equal(plan(0),0)
for(const an of dates)assert(plan(an,-.555,47.47,.125)+plan(an,-.4966915,47.4516023,.125)>0, "socles de "+an)

// Exclusions locales du survol 1925 sur deux clichés indépendants.
const controle=nom=>file(new URL('../versions/controles/Epoques/'+nom,import.meta.url),'utf8')
const calages=new Set(JSON.parse(controle('Calage1925.json')).map(v=>v[0]))
const parcelles=controle('Parcelles1925.csv').trim().split('\n').slice(1).map(l=>l.split(';'))
assert.equal(new Set(parcelles.map(v=>v[1])).size,87)
for(const [code,id,lon,lat,a,b] of parcelles){
 assert(calages.has(a)&&calages.has(b)&&a!==b&&+code>49000)
 assert(+lon<0&&+lat>47)
 assert.equal(anneeBati({id:+id}),0)
 assert(absentPhoto(+id,1925)&&!absentPhoto(+id,1950))
}
console.log('87 emprises sans date comparées à deux négatifs pour 1925.')
