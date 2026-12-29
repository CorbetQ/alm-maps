// Test des vraies tuiles MVT et des profils 3D. Aucune requête réseau.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {roadworks} from '../app/src/main/assets/atlas/ouvrages.js'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {voirieTemps, plausible} from '../app/src/main/assets/atlas/voirie-temps.js'
import {liaison,preparerOuvrages,profilPlan} from '../app/src/main/assets/atlas/raccords-ouvrages.js'

const data=name=>readFileSync(new URL('../app/src/main/assets/atlas/data/'+name,import.meta.url))
const json=name=>JSON.parse(gunzipSync(data(name)))
const annees=[1900,1925,1950,1965,1980,2000,2010]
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
 assert.equal(present(-19004),an<1950)
 assert.equal(present(629275889),an>=1989)
 assert.equal(present(629274949),an>=2008)
 assert.equal(present(620138602),an>=2010)
 assert.equal(works.some(v=>v.name==='Pont des Arts et Métiers'),false)
 assert.equal(axes.some(v=>v.ref==='A 11'),an>=1981)
 assert.equal(axes.some(v=>v.id===-20001),an===2000)
 if(an===2000){
  for(const id of [24035412,23904524,450883659,5946349,146166026])
   assert(axes.some(v=>v.id===id),'Troussebouc 2000, garder '+id)
  for(const id of [614263921,772907693,133183081,133183083])
   assert(!axes.concat(works).some(v=>v.id===id),'Troussebouc 2000, retirer '+id)
 }
 assert.equal(axes.some(v=>v.ref==='A 85'),an>=1997)
 assert.equal(axes.some(v=>v.ref==='A 87'),an>=2002)
 // Route de Cholet, raccordement de la RN 260 puis échangeur A87.
 const axe=id=>axes.find(r=>r.id===id)
 // Les cibles historiques sont de véritables chaussées. Exiger que la
 // rampe atteigne le ruban dessiné, pas seulement un identifiant valide.
 for(const r of works)if(r.kind==='apron'&&r.to<0){
  const voie=axe(r.to)
  assert(voie&&liaison(r),an+' · rampe sans raccord '+r.id)
  const [x,y]=r.xy.at(-1)
  let d=Infinity
  for(let i=1;i<voie.xy.length;i++){
   const [u,v]=voie.xy[i-1],[a,b]=voie.xy[i],dx=a-u,dy=b-v
   const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1)))
   d=Math.min(d,Math.hypot(x-u-t*dx,y-v-t*dy))
  }
  assert(d<=voie.w/2,an+' · rampe hors de la chaussée '+r.id)
 }
 assert.equal(present(5412378),an>=1980)
 assert.equal(!!axe(-50217),an<=1965)
 assert.equal(!!axe(-50237),an===1980||an===2000)
 assert.equal(!!axe(-50214),an===2000)
 if(an===1980||an===2000){
  assert.deepEqual(axe(-50207).xy.at(-1),axe(707999926).xy[0])
  assert.deepEqual(axe(-50208).xy[0],axe(772907705).xy.at(-1))
  assert.deepEqual(axe(-50207).xy[0],axe(565956786).xy.at(-1))
  assert.deepEqual(axe(-50208).xy.at(-1),axe(565956787).xy[0])
  assert(!present(44358669)&&!present(44358671))
 }
 // Vérifier le retour des ouvrages et l'absence de doublons à chaque date.
 assert.equal(!!axe(-50100),an<=2000)
 assert.equal(!!axe(-50120),an<=2000)
 assert.equal(!!axe(-50105),an===1980)
 assert.equal(!!axe(-50130),an<=1965)
 assert.equal(!!axe(-50143),an<=1965)
 assert.equal(!!axe(-50150),an<=2000)
 assert.equal(!!axe(-50170),an<=1980)
 assert.equal(!!axe(781500608),an>1980)
 assert.equal(!!axe(229069281),an>2000)
 assert(axe(-50102))
 assert.equal(!!axe(-50180),an<=1965)
 assert.equal(!!axe(-50181),an===1980||an===2000)
 assert.equal(!!axe(-50190),an<=1980)
 assert.equal(present(627269525),an>=2000)
 assert.equal(present(627269528),an>=2000)
 assert.equal(!!axe(410652724),an>=1980)
 for(const id of [553290892,553290888,553290897,935486597])assert(!present(id))
 if(an<=2000){
  assert.deepEqual(axe(-50100).xy[0],axe(436688428).xy.at(-1))
  assert.deepEqual(axe(-50101).xy[0],axe(-50100).xy[11])
 }

 // À la Perraudière les deux branches anciennes finissent à
 // l'ouest du futur giratoire, au bord de la route de Nantes.
 const nord=axe(164493822),sud=axe(-19492),profil=works.find(v=>v.id===164493822)
 assert.equal(!!sud,an<=2000)
 assert.equal(!!axe(610855545),an>2000)
 assert.equal(profil.xy.length,profil.z.length)
 assert.equal(nord.xy.length,nord.z.length)
 if(sud){
  assert.deepEqual(sud.xy[0],axe(624029384).xy.at(-1))
  assert.deepEqual(sud.xy.at(-1),axe(625236547).xy[1])
  assert.deepEqual(nord.xy[3],profil.xy[0])
  const [x,y]=nord.xy[0],[a,b]=axe(625236547).xy[1],[c,d]=axe(625236547).xy[2]
  assert(x<c&&x>a||x>c&&x<a)
  assert(Math.abs(y-b-(x-a)*(d-b)/(c-a))<.001)
 }
 // D 775 et D 323, chemin de 1949, puis deux axes sans le giratoire de 2008.
 assert.equal(!!axe(-19491),an<2008)
 assert.equal(!!axe(142270766),an>=2008)
 if(an===1980||an===2000){
  assert.deepEqual(axe(-19491).xy[0],axe(725801779).xy[0])
  assert.deepEqual(axe(-19491).xy.at(-1),[-5115.47,-2404.78])
 }
 for(const id of [100355637,297037277,297037276,100355632,142270730,142270734])
  assert.equal(!!axe(id),an>=1980,'D 775 traversante '+an+' / '+id)
 for(const id of [100355629,100355638,37175305,100355640,37175973,37175452,142270749,142270751])
  assert.equal(!!axe(id)||present(id),an>=2008,'Giratoire D 775 '+an+' / '+id)
 assert.equal(!!axe(-19020),an<2002)
 assert.equal(!!axe(-19801),an===1980||an===2000)
 assert.equal(!!axe(1422888935),an>=1980)
 assert.equal(!!axe(47372940),an>=2000)
 assert.equal(!!axe(100361328),an>=2002)
 assert.equal(present(100361329),an>=2002)
 assert(present(881706828))
 if(an<2002){
  assert.deepEqual(axe(-19020).xy[0],axe(166285464).xy.at(-1))
  assert.deepEqual(axe(-19020).xy.at(-1),axe(881706828).xy.at(-1))
  assert.deepEqual(axe(-19022).xy.at(-1),axe(881706831).xy[0])
  assert.deepEqual(axe(-19021).xy[0],axe(166391700).xy[0])
  assert.deepEqual(axe(-19023).xy[0],axe(166390881).xy[0])
  assert.equal(axes.some(v=>v.k===8&&v.xy?.some(([x,y])=>x>1680&&x<2280&&y>8150&&y<8380)),false)
  if(an>=1980){
   assert.deepEqual(axe(-19801).xy[0],axe(1422888935).xy.at(-1))
   assert.deepEqual(axe(-19802).xy.at(-1),axe(120248675).xy[0])
   assert.deepEqual(axe(-19801).xy.at(-1),axe(-19020).xy[1])
  }
 }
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
// À 0,67 pixel par mètre, le pont de l'avenue Pasteur retrouvait
// ses bandes blanches entre deux niveaux de zoom historiques.
function bandes(recorded,s=.67){
 const r=structuredClone(model.find(r=>r.id===4966341&&r.kind==='bridge'))
 const i=r.xy.length>>1,[X,Y]=r.xy[i],ref=r.z?.[i]||30
 const W=192,T=320,H=176
 const m={X,Y,s,sa:0,ca:1,sp:.6,cp:.8,layers:{recorded,streets:true}}
 const rendu=roadworks({works:[r],m,W,H,T,s,sx:W/2-X*s,sy:T/2-Y*s,
  Z:new Float32Array(W*T),src:new Uint8ClampedArray(W*T*4),ref,get:()=>ref-5,exag:1,hex:k=>k})
 const pixels=new Uint32Array(W*H)
 rendu.paint(pixels,pixels.slice(),new Float32Array(W*H).fill(-1e6))
 return pixels.includes(0xfff8e6)
}
for(const s of [.56,.67,.9])assert(!bandes(true,s))
assert(bandes(false))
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

// Les bassins de stockage de Beaucouzé ne doivent apparaître qu'après
// les travaux. Ne toucher ni à un autre plan d'eau ni aux sources.
{
 const pres=[{X:-5256,Y:-2739,p:{s:2198}},{X:-4988,Y:-2558,p:{s:2549}}]
 const temoin={X:0,Y:-372,p:{s:2198}},eau=[...pres,temoin]
 for(const an of annees){
  const f=voirieTemps({water:eau},an)
  assert.deepEqual(f.water,an<2008?[temoin]:eau)
  assert.deepEqual(f.fields||[],an<2008?pres:[])
 }
 assert.equal(eau.length,3)
}
