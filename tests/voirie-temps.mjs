// Test des vraies tuiles MVT et des profils 3D. Aucune requête réseau.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {voirieTemps, plausible} from '../app/src/main/assets/atlas/voirie-temps.js'
import {liaison,preparerOuvrages,profilPlan} from '../app/src/main/assets/atlas/raccords-ouvrages.js'

const data=name=>readFileSync(new URL('../app/src/main/assets/atlas/data/'+name,import.meta.url))
const json=name=>JSON.parse(gunzipSync(data(name)))
const annees=[1900,1950,1965,1980,2000,2010]
const lignes=json('ouvrages.bin')
preparerOuvrages(lignes)
const model=lignes.filter(r=>['bridge','deck','wall','apron','tunnel','covered'].includes(r.kind)||r.z)
const flat=lignes.filter(r=>!['wall','deck','apron','grass'].includes(r.kind))
const empreinte=JSON.stringify(lignes)
const current={highways:{model,flat}}
assert.equal(voirieTemps(current,0),current)
assert.equal(voirieTemps(current,2026).highways.model,model)
assert(plausible(242,-130,1900))
assert(!plausible(1e6,1e6,2010))
const sols=json('sols/0_0.bin')
const streets={all:sols.filter(v=>v.motor),roads:sols.filter(v=>v.motor&&v.kind==='road'),
 sidewalks:sols.filter(v=>v.kind==='apronWalk'),paints:sols.filter(v=>v.kind==='ink'),
 equipment:sols.filter(v=>v.equipment),images:[{id:1}],photos:[{id:2}]}
const d0=JSON.stringify(streets)
for(const an of annees){
 const F=voirieTemps({highways:{model,flat}},an)
 const axes=F.highways.flat,works=F.highways.model
 const present=id=>works.some(v=>v.id===id)
 assert.equal(present(-19002),an<1961)
 assert.equal(present(629103823),an>=1961)
 assert.equal(present(629098650),an>=1951)
 assert.equal(present(-19501),an===1950)
 assert.equal(present(-19004),an===1900)
 assert.equal(present(629275889),an>=1989)
 assert.equal(present(629274949),an>=2008)
 assert.equal(present(620138602),an>=2010)
 assert.equal(works.some(v=>v.name==='Pont des Arts et Métiers'),false)
 assert.equal(axes.some(v=>v.ref==='A 11'),an>=1981)
 assert.equal(axes.some(v=>v.ref==='A 85'),an>=1997)
 assert.equal(axes.some(v=>v.ref==='A 87'),an>=2002)
 assert.equal(axes.some(v=>v.kind==='bank'),an>=1978)
 assert.equal(works.some(v=>v.rail==='tram'),false)
 for(const r of works.filter(v=>v.id<0)){
  assert(liaison(r))
  assert.equal(r.xy.length,r.z.length)
  assert(profilPlan(r).every(p=>Number.isFinite(p.z)&&p.w>0))
 }
 const G=voirieTemps({street:streets,highways:{model:[],flat:streets.roads}},an)
 assert(G.street.sidewalks.length>0)
 assert(!G.street.images.length&&!G.street.photos.length&&!G.street.paints.length)
 if(an<1965)assert(G.street.roads.every(r=>r.kind!=='road'||r.marking===false))
 console.log(an,'chaussées et franchissements',axes.length,'profils',works.length,'trottoirs (tuile 0_0)',G.street.sidewalks.length)
}
assert.equal(JSON.stringify(lignes),empreinte)
assert.equal(JSON.stringify(streets),d0)

const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
const bilan={},maine=[]
const quais=voirieTemps({highways:{model,flat}},1900).highways.flat.filter(r=>r.id<=-19005&&r.id>=-19007)
assert.equal(quais.length,3)
for(const an of annees){
 const parc={X:-142,Y:-370,p:{s:3055}}
 assert.equal(voirieTemps({park:[parc]},an).park.length,0)
}
for(const cle of JSON.parse(data('plan/index.json'))){
 const [z,x,y]=cle.split('/').map(Number)
 const layer=mvt(gunzipSync(data('plan/'+cle+'.bin'))).plan
 const size=U/2**z,left=x*size-U/2-cx,top=y*size-U/2-cy
 const F={}
 for(let i=0;i<layer.length;i++){
  const f=layer.feature(i),p=f.properties
  if(!['road','water','rail','stop','park','industrial','landmark'].includes(p.c))continue
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  const unit=size/f.extent
  const contours=f.loadGeometry()
  if(z===14&&p.c==='water'&&p.s===1429911)for(const ring of contours){
   maine.push(ring.map(q=>[left+q.x*unit,top+q.y*unit]))
  }
  for(const parts of contours)for(const pt of parts){
   l=Math.min(l,pt.x);r=Math.max(r,pt.x);t=Math.min(t,pt.y);b=Math.max(b,pt.y)
  }
  ;(F[p.c]??=[]).push({X:left+(l+r)*unit*.5,Y:top+(t+b)*unit*.5,p})
 }
 const batch=bilan[z]??={tuiles:0,source:0}
 batch.tuiles++
 batch.source+=F.road?.length||0
 for(const an of annees){
  const G=voirieTemps({...F},an)
  const rows=(G.road||[]).filter(r=>!(r.id<0))
  batch[an]=(batch[an]||0)+rows.length
  if(an<1970){
   assert(!rows.some(f=>f.p.k>=7))
   assert(!G.water?.some(f=>f.p.s===1043377))
  }
  assert(!G.rail?.some(v=>!v.p.k))
  assert(!G.stop?.some(v=>v.p.k===0))
 }
}
for(const [z,t] of Object.entries(bilan)){
 console.log('zoom',z,t)
 assert(t[1900]<t[2010]&&t[2010]<=t.source)
}

// Échantillonnage métrique de l'axe et des deux bords des trois quais.
function dansLaMaine(x,y){
 return maine.some(ring=>{
  let dedans=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [u,v]=ring[i],[a,b]=ring[j]
   if((v>y)!==(b>y)&&x<u+(a-u)*(y-v)/(b-v))dedans=!dedans
  }
  return dedans
 })
}
assert(dansLaMaine(-148,-535))
for(const {name,xy,w} of quais)for(let i=1;i<xy.length;i++){
 const [x,y]=xy[i-1],dx=xy[i][0]-x,dy=xy[i][1]-y,d=Math.hypot(dx,dy),n=Math.ceil(d)
 for(let j=0;j<=n;j++)for(const r of [-w/2,0,w/2]){
  const X=x+dx*j/n-r*dy/d,Y=y+dy*j/n+r*dx/d
  assert(!dansLaMaine(X,Y),name+' dans le lit de la Maine en '+X+','+Y)
 }
}
