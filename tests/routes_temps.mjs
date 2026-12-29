// Validation des sept visites sur les 29 communes. Aucun réseau ni DOM requis.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {voirieTemps,ancienNom} from '../app/src/main/assets/atlas/voirie-temps.js'
import {changements,carrefours} from '../app/src/main/assets/atlas/routes-temps.js'
const dossier=new URL('../versions/controles/Epoques/',import.meta.url)
const data=nom=>readFileSync(new URL('../app/src/main/assets/atlas/data/'+nom,import.meta.url))
const communes=JSON.parse(data('territoire.json')).cities
const epochs=[1900,1925,1950,1965,1980,2000,2010]
const prises=JSON.parse(readFileSync(new URL('Routes.json',dossier)))
assert.equal(communes.length,29)
assert.equal(prises.length,29+carrefours.length)
assert.equal(new Set(prises.map(a=>a[0])).size,prises.length)
assert.equal(new Set(prises.map(a=>a[1])).size,29)
for(const [actuel,date,ancien,x=0,y=0] of [
 ['Place Kennedy',1900,'Place Marguerite-d’Anjou'],
 ['Place du Président Kennedy',1925,'Place du Château'],
 ['Place Kennedy',1965,'Place du Château'],['Place Kennedy',1980,'Place Kennedy'],
 ['Avenue Jean Joxé',1925,'Avenue des Fours-à-Chaux',965,-1470],
 ['Avenue Marie-Talet',1925,'Avenue Besnardière'],
 ['Avenue René Gasnier',1925,'Route d’Avrillé',-1350,-1840],
 ['Boulevard Gaston Birgé',1950,'Boulevard Industriel',2520,-840],
 ['Boulevard Joseph Bédier',1950,'Boulevard du Sud',540,2010],
 ['Place Monseigneur Chappoulie',1980,'Place du Parvis-Saint-Maurice'],
 ['Esplanade Jean-Claude Antonini',2010,''],
 ['Rue du Onze Novembre',1900,'',-6500,1850],
 ['Rue du Général de Gaulle',1925,'',7510,1850],
 ['Rue du 19 Mars 1962',1950,'',7510,1850],
 ['Rue des Combattants 1954-1962',1955,'',-5900,-1800],
 ['Avenue du Président Kennedy',1950,'',-4400,-7900],
 ['Rue Simone Veil',1965,'',-4400,-7900],
 ['Place Kennedy',0,'Place Kennedy'],['Rue Jean Jaurès',0,'Rue Jean Jaurès']
])assert.equal(ancienNom(actuel,date,x,y),ancien,actuel+' '+date)
const axes=new Map()
for(const tuile of JSON.parse(data('sols/index.json')).cells.sort()){
 for(const r of JSON.parse(gunzipSync(data('sols/'+tuile+'.bin')))){
  if(r.kind==='road'&&r.motor&&!r.rail)axes.set(r.id,r)
 }
}
const original=[...axes.values()]
const regles=new Map(changements.map(([id,,,,ep])=>[id,ep]))
assert.equal(changements.length,regles.size)
for(const [id,ep]of regles){
 assert.ok(axes.has(id)&&ep!==0&&Math.abs(ep)<=6)
}
assert.equal(axes.size,32728)
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),mercator=Math.asinh(Math.tan(47.47*rad))
function commune([x,y]){
 const a=x/R/rad-.555,b=Math.atan(Math.sinh(mercator-y/R))/rad
 return communes.findIndex(v=>{
  const [l,t,r,d]=v.bounds
  if(a<l||a>r||b<t||b>d)return false
  let dans=false
  const xy=v.border[0]
  for(let i=0,j=xy.length-1;i<xy.length;j=i++){
   const [x0,y0]=xy[i],[x1,y1]=xy[j]
   if((y0>b)!==(y1>b)&&a<x0+(x1-x0)*(b-y0)/(y1-y0))dans=!dans
  }
  return dans
 })
}
const mesures=new Map()
for(const r of original){
 const longueurs=r.xy.slice(1).map(([x,y],j)=>Math.hypot(x-r.xy[j][0],y-r.xy[j][1]))
 const metres=longueurs.reduce((a,b)=>a+b,0)
 let s=metres/2
 for(const [j,l]of longueurs.entries()){
  if(s>l){s-=l;continue}
  const p=r.xy[j].map((x,k)=>x+(r.xy[j+1][k]-x)*s/(l||1))
  mesures.set(r.id,[commune(p),metres])
  break
 }
}
assert.equal(mesures.size,axes.size)
assert.equal([...mesures.values()].filter(([c])=>c<0).length,26)
const lignes=['insee,commune,visite,axes_sources,km_sources,axes_conserves,km_conserves,axes_masques,km_masques,consignes_retrait,indices_presence,carrefours_restitues,branches_restituees,metres_restitues,noms_retablis,noms_masques,croisements_estimes,branches_estimees']
for(const [i,an]of epochs.entries()){
 const ep=i===0?1:i
 const F=voirieTemps({highways:{flat:original,model:[]}},an)
 const gardes=new Map(F.highways.flat.map(r=>[r.id,r]))
 const bouts=new Set(F.highways.flat.filter(r=>axes.has(r.id)).flatMap(r=>[r.xy[0].join(','),r.xy.at(-1).join(',')]))
 const bilan=communes.map(()=>new Float64Array(15))
 for(const [id,[c,l]]of mesures){
  const regle=regles.get(id)
  if(regle>=ep)assert(!gardes.has(id),'Axe postérieur visible '+id)
  if(c===-1)continue
  const m=bilan[c]
  m[0]++;m[1]+=l
  const j=gardes.has(id)?2:4
  m[j]++;m[j+1]+=l
  const voie=gardes.get(id)
  if(voie){
   if(voie.name!==axes.get(id).name)m[voie.name?11:12]++
   assert(!voie.name?.match(/\b(?:18|19|20)\d{2}\b/g)?.some(t=>+t>an))
   if(an<=1965)assert(!(voie.busOnly||voie.bus||voie.busF||voie.busB||voie.cycleL||voie.cycleR||voie.turn||voie.turnF||voie.turnB))
  }
  if(regle>=ep)m[6]++
  if(regle<0&&-regle<=ep&&gardes.has(id))m[7]++
 }
 for(const [j,[id,p,r,fin,bras,centre]]of carrefours.entries()){
  const m=bilan[commune(p)]
  const ring={X:centre[0],Y:centre[1],p:{k:axes.get(id).k,name:''}}
  const plan=voirieTemps({road:[ring]},an).road
  if(ep<=fin){
   m[8]++
   assert(!plan.includes(ring),'Anneau encore visible sur le plan '+id)
  }
  for(const [k,[,bout,debut]]of bras.entries()){
   const cle=-30000-j*16-k
   const enService=ep>=debut&&ep<=fin
   assert.equal(gardes.has(cle),enService)
   assert.equal(plan.filter(v=>v.id===cle).length,Number(enService))
   if(!enService)continue
   const axe=gardes.get(cle)
   assert.deepEqual(axe.xy,[bout,p])
   assert(bouts.has(bout.join(',')),an+' · raccord non joint '+cle)
   m[9]++;m[10]+=Math.hypot(bout[0]-p[0],bout[1]-p[1])
  }
 }
 const estimations=new Set()
 for(const [id,r]of gardes){
  if(typeof id!=='number'||id> -40000||id<= -50000||axes.has(id))continue
  const pivot=r.xy[1],c=commune(pivot)
  if(c<0)continue
  const k=pivot.join(',')
  if(!estimations.has(k))bilan[c][13]++
  estimations.add(k)
  bilan[c][14]++
 }
 for(const [j,m]of bilan.entries()){
  assert(m[0]>0&&m[2]>0&&m[0]===m[2]+m[4])
  const v=communes[j]
  lignes.push([v.code,v.name,an,...Array.from(m,(x,k)=>[1,3,5].includes(k)?(x/1000).toFixed(3):Math.round(x))].join(','))
 }
 const tot=bilan.reduce((s,m)=>s.map((v,k)=>v+m[k]),Array(15).fill(0))
 console.log(an,tot[2],'conservés,',tot[4],'masqués,',tot[8],'carrefours,',tot[9],'branches,',Math.round(tot[10]),'m rétablis,',tot[11],'noms rétablis,',tot[12],'masqués,',tot[13],'carrefours extrapolés,',tot[14],'branches')
}
assert.equal(lignes.length,204)
const fichier=new URL('Routes.csv',dossier)
const csv=lignes.join('\n')+'\n'
if(process.argv.includes('--ecrire'))writeFileSync(fichier,csv)
else assert.equal(readFileSync(fichier,'utf8'),csv)
