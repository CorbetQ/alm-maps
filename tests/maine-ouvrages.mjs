import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {preparerOuvrages,profilUtile,profilPlan,rive,riveLibre,marquesPont} from '../app/src/main/assets/atlas/raccords-ouvrages.js'
import {pieceLibre,zebrasPonts,conflitsPonts} from '../app/src/main/assets/atlas/carrefours-ponts.js'
const rows=JSON.parse(gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/ouvrages.bin',import.meta.url))))
preparerOuvrages(rows)
const ponts=rows.filter(r=>r.kind==='bridge')
const structure=id=>ponts.find(r=>r.id===id)
const ligne=id=>profilUtile(structure(id))
let ecart=0
function raccord(p,q){
 const distance=Math.hypot(...p.map((x,i)=>x-q[i]))
 assert.ok(distance<.00005,JSON.stringify([p,q,distance]))
 ecart=Math.max(ecart,distance)
}
// Chaque tronc est entièrement partagé entre les deux axes sortants.
for(const [tronc,dir,nord,sud] of [[1280797266,-1,26495121,629149382],[97553947,1,334649033,66395309],[553857704,-1,629098649,629098648]]){
 const p=ligne(tronc).at(dir<0?0:-1),q=ligne(nord).at(-1),r=ligne(sud)[0]
 raccord(rive(p,-dir*p.w),rive(q,q.w))
 raccord(rive(p,dir*p.w),rive(r,r.w))
 raccord(rive(q,-q.w),rive(r,-r.w))
}
const anneau=[4607726,188954620,188954623]
for(const id of anneau){
 const r=structure(id),a=ligne(id)
 for(const p of a){
  for(const d of [-1,1]){
   const [x,y]=rive(p,p.w*d)
   assert.ok(Math.abs(Math.hypot(x-708.6,y+2097.8)-(23.56+4.2*d))<.00001)
  }
 }
 for(let i=1;i<a.length;i++){
  const marques=[]
  marquesPont(r,a[i-1],a[i],8,(...args)=>marques.push(args))
  assert.equal(marques.length,1)
 }
}
for(const r of rows.filter(r=>r.kind==='apron'&&anneau.includes(r.id))){
 const a=profilUtile(r)[0],b=ligne(r.id).at(r.back?0:-1)
 for(const d of [-1,1])raccord(rive(a,a.w*d),rive(b,(r.back?-1:1)*b.w*d))
}
let murs=0,rampes=0,pietons=0,rives=0
const items=[]
for(const r of rows){
 if(!['bridge','apron','deck','wall'].includes(r.kind))continue
 const line=profilUtile(r)
 items.push({r,line})
 for(let i=1;i<line.length;i++){
  const p=line[i-1],q=line[i]
  if(!pieceLibre(r,p,q)){
   if(r.kind==='wall')murs++
   else if(r.kind==='apron'){assert.ok(r.k<3&&!r.rail);rampes++}
   else {assert.ok(r.k<3&&!r.rail);pietons++}
  }
 }
 if(!r.masquePont)continue
 for(const d of [-1,1])for(const [a,b]of r.masquePont[1+d]){
  assert.equal(riveLibre(r,d,(a+b)*.5),false);rives++
 }
}
for(const id of [1198615178,810682190,981192645,1198615181,1316083932]){
 const r=structure(id)
 assert.equal(r.masquePont[1].length,r.xy.length-1)
}
let bandes=0
zebrasPonts(items,(...face)=>{
 bandes++
 for(const p of face.slice(0,4))assert.ok(p.every(Number.isFinite))
})
console.log({murs,rampes,pietons,rives,bandes,ecart})
assert.equal(murs,3)
assert.equal(rampes,31)
assert.equal(pietons,83)
assert.equal(rives,764)
assert.equal(bandes,31)
// Le même croisement au sol et à +5 m ne doit jamais provoquer de trou.
for(const delta of [0,5]){
 const auto={kind:'bridge',k:5,w:6,z:[21,21],xy:[[-5,0],[5,0]]}
 const doux={kind:'bridge',k:0,w:1.75,z:[21+delta,21+delta],xy:[[0,-3],[0,3]]}
 conflitsPonts([auto,doux],profilPlan)
 assert.equal(pieceLibre(doux,...profilUtile(doux)),delta!==0)
}
import {feuPont,dejaSurPont} from '../app/src/main/assets/atlas/carrefours-ponts.js'
for(const id of ['w981192645:p199:1','w981192645:p199:-1','w1280797268:p549:1','w1280797268:p549:-1']){
 const {xy:[[x,y]]}=feuPont({id,xy:[[0,0]],bounds:[-1,-1,1,1]})
 let mini=Infinity
 for(const {r,line}of items)if(r.group===629103823&&r.k>=3){
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
   mini=Math.min(mini,Math.hypot(x-a.x-t*dx,y-a.y-t*dy)-a.w-(b.w-a.w)*t)
  }
 }
 assert.ok(mini>.32,id)
}
const cellule=JSON.parse(gunzipSync(readFileSync(new URL('../app/src/main/assets/atlas/data/sols/11_-3.bin',import.meta.url))))
const d82=cellule.filter(r=>r.id===1000866801&&r.kind==='bridge')
assert.deepEqual(d82.map(r=>r.uid),[21649,21650])
const index=new Map()
assert.equal(d82.filter(r=>!dejaSurPont(index,r)).length,1)
assert.equal(ponts.filter(r=>r.id===1000866801).length,1)
assert.equal(dejaSurPont(index,{...d82[0],xy:d82[0].xy.slice(1)}),false)
