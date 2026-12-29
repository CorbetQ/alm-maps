// Test des véritables MVT projetées par le moteur, des axes de sols et des
// tronçons fusionnés. Les tests de maillage portent sur les polygones 3D.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {tileFeatures,plane} from '../app/src/main/assets/atlas/atlas.js'
import {inside} from '../app/src/main/assets/atlas/scene.js'
import {voirieTemps} from '../app/src/main/assets/atlas/voirie-temps.js'

const lire=p=>readFileSync(new URL(p,import.meta.url))
const data=p=>lire('../app/src/main/assets/atlas/data/'+p)
const annees=[1900,1925,1950,1965,1980,2000,2010]
const lots=JSON.parse(lire('../outils/chrono/disparus.json'))
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
const boite=pts=>{
 const x=pts.map(p=>p.x),y=pts.map(p=>p.y)
 return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]
}
const proche=([a,b,c,d],[x,y,u,v])=>a<=u&&b<=v&&c>=x&&d>=y
const sens=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
function croise(ligne,socle){
 for(let i=0;i<ligne.length;i++){
  const a=ligne[i],b=ligne[i+1]
  if(inside(a.x,a.y,socle))return true
  if(!b)break
  for(let j=0;j<socle.length;j++){
   const u=socle[j],v=socle[(j+1)%socle.length]
   if(sens(a,b,u)*sens(a,b,v)<0&&sens(u,v,a)*sens(u,v,b)<0)return true
  }
 }
 return false
}
for(const lot of lots){
 lot.contour=lot.anneau.map(pt=>{const [x,y]=plane(pt);return {x,y}})
 lot.b=boite(lot.contour)
}
const actifs=an=>lots.filter(o=>o.debut<=an&&an<=o.dernier)
const longueur=arr=>arr.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-arr[i].x,p.y-arr[i].y),0)
const compte=new Set(),zoom=new Set()
if(!globalThis.Path2D)globalThis.Path2D=class{lineTo(){} moveTo(){} closePath(){}}
for(const cle of JSON.parse(data('plan/index.json'))){
 const [z,x,y]=cle.split('/').map(Number),taille=U/2**z
 const l=x*taille-U/2-cx,t=y*taille-U/2-cy
 const points=lots.filter(o=>proche(o.b,[l-5,t-5,l+taille+5,t+taille+5]))
 if(!points.length)continue
 const layer=mvt(gunzipSync(data('plan/'+cle+'.bin'))).plan
 const routes=tileFeatures(layer,z,x,y).filter(f=>f.p.c==='road'&&!f.p.b&&!f.p.t)
 for(const an of annees){
  const enceintes=points.filter(o=>o.debut<=an&&an<=o.dernier)
  const F=voirieTemps({road:routes},an)
  for(const f of F.road){
   if(f.p.name==='Rue Vaucanson'&&f.X>600&&f.X<900&&f.Y< -1550&&f.Y> -1900&&an===1980){
    const d=longueur(f.lines[0])
    if(d>440){
     assert(d<535&&f.lines[0][0].y< -1560)
     zoom.add(z)
    }
   }
   for(const a of enceintes)if(proche(f.b,a.b))for(const ligne of f.lines)
    assert(!croise(ligne,a.contour),a.ref+' · '+an+' · '+cle+' '+f.p.name)
  }
  for(const a of enceintes)compte.add(a.ref)
 }
}
assert.deepEqual([...zoom].sort(),[10,12,14])
assert.equal(compte.size,lots.length)

const {cells,step}=JSON.parse(data('sols/index.json'))
const axes=new Map(),cycles=new Map()
for(const k of cells){
 const [x,y]=k.split('_').map(Number)
 if(!lots.some(o=>proche(o.b,[x*step,y*step,(x+1)*step,(y+1)*step])))continue
 for(const a of JSON.parse(gunzipSync(data('sols/'+k+'.bin')))){
  if(a.kind!=='cycle'&&(a.kind!=='road'||!a.motor)||a.rail||!a.xy?.length)continue
  const pts=a.xy.map(([x,y])=>({x,y})),b=boite(pts)
  if(lots.some(s=>proche(b,s.b))){
   const index=a.kind==='cycle'?cycles:axes
   index.set(a.id,{a,b,pts})
  }
 }
}
for(const an of annees){
 const street={all:[],roads:[],paths:[...cycles.values()].map(q=>q.a)}
 const F=voirieTemps({street,highways:{model:[],flat:[...axes.values()].map(q=>q.a)}},an)
 for(const r of [...F.highways.flat,...F.street.paths]){
  const index=r.kind==='cycle'?cycles:axes
  if(!index.has(r.id))continue
  const {b,pts}=index.get(r.id)
  for(const s of actifs(an))if(proche(s.b,b))assert(!croise(pts,s.contour),s.ref+' · '+an+' · '+r.id)
 }
}
assert(axes.has(1254647866)&&cycles.has(1313774320)&&cycles.has(1313774321))
console.log(lots.length+' emprises, 7 dates et 3 zooms sans traversée de chaussée ou piste cyclable. Nord de Vaucanson conservé.')
