import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../../app/src/main/assets/atlas/vendor/mvt.js'
const root='app/src/main/assets/atlas/data/plan/14'
for(const x of fs.readdirSync(root))for(const file of fs.readdirSync(root+'/'+x)){
 const y=parseInt(file),tiles=mvt(gunzipSync(fs.readFileSync(root+'/'+x+'/'+file))).plan
 for(let i=0;i<tiles.length;i++){
  const item=tiles.feature(i)
  if(item.properties.c!=='water')continue
  const lines=item.loadGeometry().map(r=>r.map(p=>[p.x/item.extent,p.y/item.extent]))
  console.log(JSON.stringify([+x,y,lines]))
 }
}
