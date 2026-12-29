// Extrapolation des petits croisements sans levé. Le retrait des îlots ne
// doit ni ouvrir les raccords ni recréer des accès encore inexistants.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {voirieTemps} from '../app/src/main/assets/atlas/voirie-temps.js'
import {carrefours} from '../app/src/main/assets/atlas/routes-temps.js'
const atlas=new URL('../app/src/main/assets/atlas/',import.meta.url)
const lire=f=>readFileSync(new URL('data/sols/'+f,atlas))
const axes=new Map(),arcs=new Map(),noeuds=new Map(),acces=new Map()
for(const tuile of JSON.parse(lire('index.json')).cells.sort()){
 for(const r of JSON.parse(gunzipSync(lire(tuile+'.bin')))){
  if(r.kind==='road'&&r.motor&&!r.rail)axes.set(r.id,r)
 }
}
for(const r of axes.values()){
 if(r.round)arcs.set(r.id,r)
 const table=r.round?noeuds:acces
 for(const p of [r.xy[0],r.xy.at(-1)]){
  const k=p.join(',')
  if(!table.has(k))table.set(k,new Set())
  table.get(k).add(r.id)
 }
}
const visites=[1900,1925,1950,1965]
const flat=[...axes.values()]
const reseaux=visites.map(an=>new Map(voirieTemps({highways:{flat,model:[]}},an).highways.flat.map(r=>[r.id,r])))
const vus=new Set(),table=[]
for(const id of arcs.keys()){
 if(vus.has(id))continue
 const ids=new Set([id]),points=new Map()
 let exclu=false
 for(const i of ids){
  const r=arcs.get(i)
  vus.add(i)
  if(r.k>=7||/^(place|promenade|square) /i.test(r.name))exclu=true
  for(const p of r.xy)points.set(p.join(','),p)
  for(const p of [r.xy[0],r.xy.at(-1)]){
   const suite=noeuds.get(p.join(','))
   if(suite.size!==2&&r.xy[0].join(',')!==r.xy.at(-1).join(','))exclu=true
   for(const j of suite)ids.add(j)
  }
 }
 if(exclu)continue
 const milieu=k=>{
  const v=Array.from(points.values(),p=>p[k])
  return Math.round((Math.min(...v)+Math.max(...v))*50)/100
 }
 const x=milieu(0),y=milieu(1)
 const distances=Array.from(points.values(),([u,v])=>Math.hypot(u-x,v-y))
 const r=Math.max(...distances)
 if(r>21||Math.min(...distances)<.75*r)continue
 if(carrefours.some(([,p,d])=>Math.hypot(x-p[0],y-p[1])<d+r+7))continue
 const bras=[]
 for(const [k,p] of points){
  if(!acces.has(k))continue
  const routes=[...acces.get(k)]
  const dates=reseaux.reduce((n,m,i)=>n+(routes.some(v=>m.has(v))?1<<i:0),0)
  if(dates)bras.push([p,Math.max(...routes.map(v=>axes.get(v).k)),dates])
 }
 // Écarter les carrefours dédoublés, les boucles et les grands giratoires.
 if(bras.length<2||bras.length>5)continue
 if(bras.some(([[a,b]],j)=>bras.slice(j+1).some(([[u,v]])=>Math.hypot(a-u,b-v)<.58*r)))continue
 table.push([[x,y],Math.ceil(r),[...ids],bras])
}
const fichier=new URL('voirie-temps.js',atlas)
const src=readFileSync(fichier,'utf8')
const txt='const croisements=[\n'+table.map(v=>JSON.stringify(v)).join(',\n')+'\n]'
const nouveau=src.replace(/const croisements=\[\n[^]*?\n\]/,()=>txt)
assert(nouveau.includes(txt))
if(process.argv.includes('--ecrire'))writeFileSync(fichier,nouveau)
else{
 assert(src===nouveau,'Régénérer les croisements avec --ecrire')
 for(const [i,m] of reseaux.entries()){
  let n=0
  for(const [j,[pivot,,ids,bras]]of table.entries()){
   assert(ids.every(id=>!m.has(id)))
   const actifs=bras.filter(([,,mask])=>mask&(1<<i))
   for(const [k,[p,,mask]]of bras.entries()){
    const raccord=m.get(-40000-j*8-k)
    assert.equal(!!raccord,actifs.length>=2&&!!(mask&(1<<i)))
    if(!raccord)continue
    assert.deepEqual(raccord.xy,[p,pivot])
    assert([...acces.get(p.join(','))].some(v=>m.has(v)))
    n++
   }
  }
  console.log(visites[i],n,'branches extrapolées reliées')
 }
}
console.log(table.length,'petits carrefours sélectionnés')
