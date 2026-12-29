// Protéger les lits de rivières pendant la reconstitution du relief.
import {readFileSync as file} from 'node:fs'
import {gunzipSync as extraire} from 'node:zlib'
import {mvt} from '../../app/src/main/assets/atlas/vendor/mvt.js'
const lire=p=>file(new URL('../../app/src/main/assets/atlas/data/plan/'+p,import.meta.url))
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
for(const cle of JSON.parse(lire('index.json'))){
 const [z,x,y]=cle.split('/').map(Number)
 if(z!==14)continue
 const plan=mvt(extraire(lire(cle+'.bin'))).plan
 const size=U/2**z,left=x*size-U/2-cx,top=y*size-U/2-cy
 for(let i=0;i<plan.length;i++){
  const f=plan.feature(i),p=f.properties
  if(p.c!=='water')continue
  const pas=size/f.extent
  const traces=f.loadGeometry().map(ring=>ring.map(q=>[left+pas*q.x,top+pas*q.y]))
  console.log(JSON.stringify([p.s,traces]))
 }
}
