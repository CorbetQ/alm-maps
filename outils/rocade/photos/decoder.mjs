import {mvt} from '../../../app/src/main/assets/atlas/vendor/mvt.js'
import {readFileSync as file,readdirSync as ls,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
const work=process.argv[2],tiles=join(work,'tiles')
const R=6378137*Math.cos(47.47*Math.PI/180),X=R*(-.555*Math.PI/180),Y=-R*Math.asinh(Math.tan(47.47*Math.PI/180)),length=2*Math.PI*R,step=length/32768
const seen=new Set(),users=new Map(),rows=[]
for(const fn of ls(tiles).filter(f=>f.endsWith('.mvt')).sort()){
 const [i,j]=fn.split('.')[0].split('-').map(Number)
 const bytes=file(join(tiles,fn))
 if(!bytes.length)continue
 const pics=mvt(bytes).pictures
 if(!pics)continue
 for(let k=0;k<pics.length;k++){
  const feature=pics.feature(k),p=feature.properties
  if(!p.id||seen.has(p.id))continue
  const a=feature.loadGeometry()[0][0]
  const x=(i+a.x/pics.extent)*step-X-length/2,y=(j+a.y/pics.extent)*step-Y-length/2
  rows.push([p.id,x.toFixed(2),y.toFixed(2),p.ts?.slice(0,10),p.heading,p.type,p.account_id,p.gps_accuracy,p.first_sequence].join(';'))
  users.set(p.account_id,(users.get(p.account_id)||0)+1)
  seen.add(p.id)
 }
}
write(join(work,'users.json'),JSON.stringify([...users].sort((a,b)=>b[1]-a[1])))
write(join(work,'all.csv'),rows.join('\n')+'\n')
console.log(rows.length,users.size)
