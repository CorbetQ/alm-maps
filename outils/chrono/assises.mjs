// Géométries d'appui des plateformes et des axes à préserver, repère de l'atlas (m).
import {readFileSync as file} from 'node:fs'
import {gunzipSync as extraire} from 'node:zlib'
import {mvt} from '../../app/src/main/assets/atlas/vendor/mvt.js'
const lire=p=>file(new URL('../../app/src/main/assets/atlas/data/'+p,import.meta.url))
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
for(const fond of ['bati','plan']){
 for(const cle of JSON.parse(lire(fond+'/index.json'))){
  const [z,x,y]=(fond==='bati'?'14/'+cle:cle).split('/').map(Number)
  if(z!==14)continue
  const p=mvt(extraire(lire(fond+'/'+cle+'.bin')))[fond==='bati'?'batiments':'plan']
  const s=U/2**z,g=x*s-U/2-cx,n=y*s-U/2-cy
  for(let i=0;i<p.length;i++){
   const item=p.feature(i),t=item.properties
   if(fond!=='bati'&&t.c!=='rail'&&!(t.c==='road'&&t.k>=4))continue
   const pas=s/item.extent
   const xy=item.loadGeometry().map(l=>l.map(q=>[Math.round(g+pas*q.x),Math.round(n+pas*q.y)]))
   console.log(JSON.stringify([fond==='bati'?(item.id||i):t.c==='road'?-1:-2,xy]))
  }
 }
}
