// Exporte les anneaux entiers de chaque tuile en mètres, est et sud.
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../../app/src/main/assets/atlas/vendor/mvt.js'
import {profilLocal} from '../../app/src/main/assets/atlas/quartiers.js'
import {parement,couverture} from '../../app/src/main/assets/atlas/parements.js'
const root=new URL('../../app/src/main/assets/atlas/data/bati/',import.meta.url)
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),U=2*Math.PI*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad)),size=U/16384
for (const key of JSON.parse(read(new URL('index.json',root)))){
 const [x,y]=key.split('/').map(Number)
 const layer=mvt(gunzipSync(read(new URL(key+'.bin',root)))).batiments
 const rows=[]
 for(let i=0;i<layer.length;i++){
  const item=layer.feature(i),unit=size/item.extent,p=item.properties,id=item.id
  const lines=item.loadGeometry().map(ring=>ring.slice(0,-1).map(q=>[
    +(q.x*unit+x*size-U/2-cx).toFixed(3),+(q.y*unit+y*size-U/2-cy).toFixed(3)]))
  const {n,roof}=profilLocal({p,id},true)
  const style=profilLocal({p,id})
  p.mur=parement(style)
  p.dessus=couverture(style)
  p.prototype=style.g?.kit?.id||0
  rows.push([id,p,n,roof,lines])
 }
 process.stdout.write(JSON.stringify([key,rows])+'\n')
}
