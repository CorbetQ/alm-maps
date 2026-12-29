// Exécuter avec node tests/reseaux_temps.mjs, sans réseau ni navigateur.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {plane,tileFeatures} from '../app/src/main/assets/atlas/atlas.js'
import {Scene} from '../app/src/main/assets/atlas/scene.js'
import {construireSurvol,projeterSurvol} from '../app/src/main/assets/atlas/survol.js'
import {garesTemps,lignesTemps,reseauxTemps} from '../app/src/main/assets/atlas/reseaux-temps.js'
const lire=nom=>readFileSync(new URL('../app/src/main/assets/'+nom,import.meta.url))
const tram=JSON.parse(lire('chrono/tram1900.json'))
const tram25=JSON.parse(lire('chrono/tram1925.json'))
const initial25=JSON.stringify(tram25)
const moderne=JSON.parse(gunzipSync(lire('atlas/data/ouvrages.bin')))
const avant=JSON.stringify(tram)
const annees=[1900,1925,1950,1965,1980,2000,2010]
const chemin=(an,id)=>lignesTemps(an,an===1925?tram25:tram).find(l=>l.id===id)
const etats=id=>annees.map(an=>chemin(an,id)?.statut)
assert.deepEqual(lignesTemps(0,tram),[])
assert.deepEqual(garesTemps(0),[])
assert.deepEqual(garesTemps(2018),[])
const gare=(an,id)=>garesTemps(an).find(g=>g.id==='gare-'+id)
const services=id=>annees.map(an=>gare(an,id)?.statut)
const V='voyageurs',Fret='fret',D='désaffectée',X=undefined
assert.deepEqual(services('trelaze'),[V,V,V,V,X,X,X])
assert.deepEqual(services('trelaze-pa'),[V,V,X,X,X,X,X])
assert.deepEqual(services('pruniers-pa'),[X,V,Fret,X,X,X,X])
assert.deepEqual(services('martin'),[X,V,X,X,X,X,X])
assert.deepEqual(services('serge'),[V,V,Fret,Fret,Fret,X,X])
assert.deepEqual(services('pointe'),[V,V,V,V,V,D,D])
for(const id of ['laud','mathurin','maitre','bohalle','briollay','savennieres','ecouflant']){
 assert.deepEqual(services(id),annees.map(()=>V))
}
assert(gare(1980,'serge').centre[1]>gare(1950,'serge').centre[1]+.005)
assert.equal(chemin(1980,'gare').points.length,3)
assert.equal(chemin(1965,'gare').points.length,7)
assert.equal(gare(1900,'laud').an,1900)
assert.match(gare(2010,'laud').precision,/2001/)
assert.match(gare(1950,'laud').precision,/1944/)
assert.match(gare(2000,'pointe').precision,/1996/)
assert.deepEqual(etats('seg'),['voyageurs','voyageurs','fret','fret','fret','désaffectée','désaffectée'])
assert.deepEqual(etats('pruniers'),[undefined,'voyageurs','fret',...Array(4).fill('déposée')])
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
 const lignes=lignesTemps(an,an===1925?tram25:tram)
 assert.equal(new Set(lignes.map(l=>l.id)).size,lignes.length)
 const t=lignes.filter(l=>l.type==='tram')
 assert.equal(t.length,an===1900?tram.length:an===1925?tram25.length:an===1950||an===2010?1:0)
 assert.equal(t.some(l=>l.statut==='voyageurs'),an===1900||an===1925)
 assert.equal(t.some(l=>l.statut==='chantier'),an===2010)
 for(const l of lignes){
  assert(l.nom&&l.source.startsWith('https://')&&l.precision&&l.statut)
  assert.equal(l.an,an)
  assert(l.points.length>1&&l.points.every(([x,y])=>x>-.75&&x<-.268&&y>47.32&&y<47.64))
 }
 const lignes3D=reseauxTemps(an,plane)
 const F={rail:[{X:3050,Y:-790},{X:2800,Y:-4200}],highways:{model:moderne,flat:moderne}}
 lignes3D.filtrer(F)
 assert.equal(F.rail.length,an<1965?1:2)
 for(const id of [49597796,747921010])assert.equal(F.highways.model.some(v=>v.id===id),an>=1965)
 for(const liste of [F.highways.model,F.highways.flat]){
  const pont=liste.find(v=>v.id===119775991&&v.kind==='bridge')
  assert(pont&&!pont.shared&&!pont.group,'Chaussée du pont de la gare de Trélazé')
  assert(!liste.some(v=>[669662012,755860614,1317689170,1317689173,747916624].includes(v.id)))
 }
 assert(moderne.some(v=>v.id===119775991&&v.shared),'Le présent conserve son tablier partagé')
 const plan={road:[{X:6418,Y:1903,p:{b:1,k:0}},{X:6413,Y:1905,p:{b:1,k:4}}]}
 const sols={plazas:[{id:'w576388683'},{id:'w576388685'},{id:'ailleurs'}],
  paths:[{id:669662018},{id:913248204},{id:134}]}
 plan.street=sols
 lignes3D.filtrer(plan)
 assert.deepEqual(plan.street.plazas,[{id:'ailleurs'}])
 assert.deepEqual(plan.street.paths,[{id:134}])
 assert.equal(sols.plazas.length,3)
 assert.deepEqual(plan.road.map(r=>r.p.k),[4])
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
 assert.equal(scene(-3100,2864)>0,an===1925||an===1950)
 assert.equal(scene(341,-814)>0,an<=1965||an===2010,'Le chantier A traverse en partie l’ancienne gare')
 assert(scene(890,-2480)>0)
 assert.equal(scene(3389,5730)>0,an===1900||an===1925)
 assert.equal(scene(-10789,4177)>0,an===1925,'branche de La Roche vers Beaupréau')
 for(const id of [21321162,44598587]){
  const masque=id===21321162?an<1950:an<=1950
  assert.equal(lignes3D.remplace({id}),masque)
  const F={bati:[{id},{id:44283673}]}
  lignes3D.filtrer(F,true)
  assert.deepEqual(F.bati.map(f=>f.id),masque?[44283673]:[id,44283673])
 }
 // Un arbre isolé des tuiles actuelles pousse sur un ancien appui en Loire.
 const source=[{X:3360.9,Y:5845.8},{X:1100,Y:880}],groupe={tree:source}
 lignes3D.filtrer(groupe)
 assert.equal(groupe.tree.length,an===1900||an===1925?1:2)
 assert.equal(source.length,2)
 const stations=garesTemps(an)
 assert.equal(stations.length,[28,34,23,12,11,8,8][annees.indexOf(an)])
 assert.equal(new Set(stations.map(v=>v.id)).size,stations.length)
 for(const g of stations){
  const [x,y]=plane(g.centre)
  assert(g.an===an&&g.nom&&g.source.startsWith('https://')&&g.precision&&Number.isFinite(x+y))
  if(['gare-laud','gare-serge','gare-anjou'].includes(g.id))continue
  assert(scene(x,y)>0,g.id)
  assert(lignes3D.sansArbre(x,y),g.id)
  assert(lignes3D.remplace({X:x,Y:y}),g.id)
 }
 const [tx,ty]=plane(gare(1925,'trelaze').centre)
 assert.equal(scene(tx,ty)>0,an<=1965)
 assert.equal(lignes3D.remplace({X:tx,Y:ty}),an<=1965)
 if(an===1925){
  assert.deepEqual(t.map(v=>v.id),tram25.map(v=>v.id))
  assert(t.every((v,i)=>v.points===tram25[i].points))
  assert(!lignes3D.remplace({X:1300,Y:-420}))
  const [xt,yt]=plane(stations.find(g=>g.id==='gare-trelaze').centre)
  assert(Math.abs(Math.hypot(xt-6497.25,yt-1936.10)-418)<8,'PK 336,537 de 1849 et 336,119 de 2018')
  const l=id=>chemin(an,id).points
  assert(l('corps').map(plane).some(([x,y])=>Math.hypot(x-2404,y+3207)<3))
  assert(l('fleche').map(plane).some(([x,y])=>Math.hypot(x-9890,y+7160)<35))
  assert(l('fleche').map(plane).some(([x,y])=>x>11500&&y< -9300))
  assert.deepEqual(l('loire')[0],l('loudun').at(-1))
  assert.deepEqual(l('pruniers').at(-1),l('cande')[0])
  assert.deepEqual(l('cande')[0],l('beaupreau')[0])
  assert(l('noyant').map(plane).some(([x,y])=>Math.hypot(x-6190,y-3735)<8))
  assert(l('noyant').map(plane).some(([x,y])=>x>15700&&y<0))
 }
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
assert.equal(JSON.stringify(tram25),initial25)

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

// Déblais et arrondis calculés hors ligne. Contrôler les coordonnées réellement
// consommées par le plan et la 3D, y compris les segments très courts.
for(const id of ['ouest','noyant','pruniers','cande','beaupreau','loudun']){
 const xy=chemin(1925,id).points.map(plane)
 let ancien
 for(let i=1;i<xy.length;i++){
  const [x,y]=xy[i-1],[u,v]=xy[i],l=Math.hypot(u-x,v-y)
  assert(l>.08,id+' contient un tronçon trop court')
  const c=(u-x)/l,d=(v-y)/l
  if(ancien)assert(ancien[0]*c+ancien[1]*d>=Math.cos(4*Math.PI/180),id+' présente une rupture de tangente')
  ancien=[c,d]
 }
}
// Passages routiers qui encadrent la gare sur la mosaïque IGN 1950–1965.
const ouest=chemin(1925,'ouest').points.map(plane)
for(const [x,y] of [[-8980,-9733],[-8670,-9670]]){
 assert(ouest.some(([u,v])=>Math.hypot(x-u,y-v)<16),'voie à La Membrolle')
}
const [gx,gy]=plane(gare(1925,'membrolle').centre)
assert(Math.hypot(gx+8890,gy+9716)<18,'emprise de la gare de La Membrolle')

// Lire les faces des rails dans le maillage, plutôt que leur seul entraxe.
function maillage(an,x,y){
 const bandes=[],bases=new Set()
 const z={aerial:false,m:{layers:{}},R:12,z:()=>0,level:()=>0,
  close:(u,v,r)=>Math.hypot(x-u,y-v)<r,
  box(){},tri(){},bar(){},quad(a,b,c,d,k){
   if(k===0xbfc6bf)bandes.push([a,b,c,d])
   if(k!==0x9d9586)return
   const cle=[a,b,c,d].map(p=>p.map(t=>t.toFixed(5)).join(',')).sort().join('/')
   assert(!bases.has(cle),'ballast superposé à Saint-Serge')
   bases.add(cle)
  }}
 reseauxTemps(an,plane).construire(z)
 assert(bandes.length>=2)
 return bandes
}
for(const an of [1900,1925,1950,1965])maillage(an,512,-1091)
for(const [an,x,y,nominal] of [[1925,-3893,2730,1],[1950,-9500,630,1],[1925,-8890,-9716,1.435],[1980,890,-2480,1.435]]){
 const q=maillage(an,x,y)
 for(let i=0;i<q.length;i+=2){
  const [,b,c]=q[i],[a,,,d]=q[i+1]
  const u=c[0]-b[0],v=c[1]-b[1]
  const milieu=(j)=>(a[j]+d[j]-b[j]-c[j])/2
  const largeur=Math.abs(milieu(0)*v-milieu(1)*u)/Math.hypot(u,v)
  assert(Math.abs(largeur-nominal)<.001,'écartement intérieur au millimètre')
 }
}
// Le passage devant le U ancien de Saint-Laud appartient à 1925 seulement.
assert.deepEqual(chemin(1925,'pruniers').points[0],chemin(1925,'noyant').points[0])
assert.deepEqual(chemin(1925,'pruniers').points[1],chemin(1950,'pruniers').points[0])
const [sx,sy]=plane([-.556748,47.464512]),angle=Math.PI/20
for(const id of ['noyant','pruniers']){
 for(const p of chemin(1925,id).points){
  const [x,y]=plane(p),u=(x-sx)*Math.cos(angle)-(y-sy)*Math.sin(angle)
  const v=(x-sx)*Math.sin(angle)+(y-sy)*Math.cos(angle)
  if(u>=-76&&u<=-51)assert(v< -60,'pavillon ouest de Saint-Laud')
  if(u>=65&&u<=95)assert(v< -40,'aile est de Saint-Laud')
 }
}

// ALC-143. Le couloir commun figurant sur les clichés IGN 1522-0411
// de 1923 ne traverse ni le Petit Anjou, ni les parcelles au nord-est.
for(const an of [1900,1925]){
 const loudun=chemin(an,'loudun').points.map(plane)
 const noyant=chemin(an,'noyant').points.map(plane)
 let partage=0
 for(const [x,y] of loudun){
  if(y<1320||y>2015)continue
  let d=Infinity
  for(let i=1;i<noyant.length;i++){
   const [a,b]=noyant[i-1],[u,v]=noyant[i],dx=u-a,dy=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
   d=Math.min(d,Math.hypot(x-a-dx*t,y-b-dy*t))
  }
  assert(d>5,'emprises de Loudun et du Petit Anjou distinctes')
  if(y>1420&&y<1930){assert(d<6,'couloir commun à Trélazé');partage++}
 }
 assert(partage>75)
}
// Le marqueur du Petit Anjou suit l’évolution de ses faisceaux.
const faisceauOuest=chemin(1950,'pruniers').points[0],faisceauEst=chemin(1900,'noyant').points[0]
assert.deepEqual(gare(1900,'anjou').centre,faisceauEst)
assert.deepEqual(gare(1950,'anjou').centre,faisceauOuest)
const [px,py]=plane(gare(1925,'anjou').centre)
assert(Math.hypot(px+136.107,py-547.8285)<.01)
for(const an of [1900,1925,1950]){
 let gorges=0
 const z={aerial:false,m:{layers:{}},R:12,z:()=>0,level:()=>0,
  close:(x,y,r)=>Math.hypot(x-px,y-py)<r,
  box(){},tri(){},bar(){},quad(a,b,c,d,k){
   if(k===0x34383b)gorges++
   if(an===1925)assert.notEqual(k,0x705543,'pas de traverses apparentes au milieu du parvis')
  }}
 reseauxTemps(an,plane).construire(z)
 assert.equal(gorges>0,an===1925)
}
