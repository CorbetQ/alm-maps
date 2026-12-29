// Géométrie des constructions dans le repère des tuiles photographiques, z15.
import {readFileSync as lire} from 'node:fs'
import {gunzipSync as extraire} from 'node:zlib'
import {mvt} from '../../app/src/main/assets/atlas/vendor/mvt.js'
import {plausible} from '../../app/src/main/assets/atlas/voirie-temps.js'
import {chargerMillesimes,anneeBati} from '../../app/src/main/assets/atlas/millesimes.js'
const asset=p=>lire(new URL('../../app/src/main/assets/atlas/'+p,import.meta.url))
const sauvegarde=globalThis.fetch
try{
 globalThis.fetch=async p=>new Response(asset(p))
 await chargerMillesimes()
}finally{globalThis.fetch=sauvegarde}
const annees=[1900,1950,1965,1980,2000,2010]
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R/2**23
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
for(const t of JSON.parse(asset('data/bati/index.json'))){
 const [x,y]=t.split('/').map(Number)
 const couche=mvt(extraire(asset('data/bati/'+t+'.bin'))).batiments
 for(let i=0;i<couche.length;i++){
  const bat=couche.feature(i),id=bat.id||i
  let l=Infinity,r=-Infinity,b=-Infinity,h=Infinity
  for(const ring of bat.loadGeometry())for(const p of ring){
   l=Math.min(l,p.x);r=Math.max(r,p.x);h=Math.min(h,p.y);b=Math.max(b,p.y)
  }
  const pas=512/bat.extent
  const u=x*512+(l+r)*pas/2,v=y*512+(h+b)*pas/2
  const X=(u-2**22)*U-cx,Y=(v-2**22)*U-cy
  const premier=annees.findIndex(an=>plausible(X,Y,an))
  console.log([id,anneeBati({id}),u,v,(r-l)*pas,(b-h)*pas,premier].join(','))
 }
}
