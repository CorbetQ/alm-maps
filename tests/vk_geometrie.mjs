import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {ouvrirGeometrie,geometries,lignes} from '../app/src/main/assets/atlas/geometrie.js'
const root=new URL('../app/src/main/assets/atlas/',import.meta.url)
const pi=Math.PI,rad=pi/180,R=6378137*Math.cos(47.47*rad),U=2*pi*R
const cx=R*(-.555)*rad,cy=-R*Math.asinh(Math.tan(47.47*rad))
assert(await ouvrirGeometrie(readFileSync(new URL('geometrie.wasm',root))))
const total={}
for(const folder of ['plan','bati']){
 const path=new URL('data/'+folder+'/',root)
 const stats=total[folder]={tuiles:0,entites:0,chemins:0,sommets:0,ecarts:0,replis:0}
 for(const name of readdirSync(path,{recursive:true}).sort()){
  if(!name.endsWith('.bin'))continue
  const ids=name.slice(0,-4).split('/').map(Number)
  const [z,x,y]=folder==='plan'?ids:[14,...ids]
  const size=U/2**z,left=x*size-U/2-cx,top=y*size-U/2-cy
  const layer=mvt(gunzipSync(readFileSync(new URL(name,path))))[folder==='plan'?'plan':'batiments']
  const unit=size/layer.extent
  const batch=geometries(layer,unit,left,top)
  stats.tuiles++
  if(!batch){stats.replis++;console.error('Repli',folder,name);continue}
  for(let i=0;i<layer.length;i++){
   const ref=layer.feature(i).loadGeometry()
   const p=batch.indices[i],decoded=lignes(batch.points,p,batch.indices[i+1])
   stats.entites++;stats.chemins+=ref.length
   assert.equal(decoded.length,ref.length)
   let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity
   for(let j=0;j<ref.length;j++){
    assert.equal(decoded[j].length,ref[j].length)
    for(let k=0;k<ref[j].length;k++){
     const x=ref[j][k].x*unit+left,y=ref[j][k].y*unit+top,point=decoded[j][k]
     if(x!==point.x||y!==point.y)stats.ecarts++
     stats.sommets++
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y)
    }
   }
   assert.deepEqual([...batch.points.subarray(p,p+4)],[l,t,r,d])
  }
 }
}
console.log(JSON.stringify(total,null,2))
for(const row of Object.values(total))assert(row.tuiles&&row.sommets&&!row.ecarts&&!row.replis)
