import assert from 'node:assert/strict'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {Scene,inside} from '../app/src/main/assets/atlas/scene.js'
import {ligny} from '../app/src/main/assets/atlas/ligny-temps.js'
import {clairiere,empreintesPlan,patrimoineTemps,remplace} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {voirieTemps} from '../app/src/main/assets/atlas/voirie-temps.js'

const port=ligny(plane)
const angle=-41.5*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
const local=(x,y)=>({x:(x+360)*c+(y+191)*s,y:(y+191)*c-(x+360)*s})
const global=(x,y)=>({X:-360+x*c-y*s,Y:-191+x*s+y*c})
assert.equal(new Set(port.map(t=>t.id)).size,6)
const n=port.reduce((a,t)=>a+t.empreintes.length,0)
assert.equal(n,62)
const [x,y]=port[2].xy
function mesure(an,aerial,detail){
 const visible=(X,Y)=>port.some(t=>Math.hypot(t.xy[0]-X,t.xy[1]-Y)<.01)
 const contours=[],pieces=new Set()
 const z=Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:60,va:new Float32Array(4096),aerial,ca:1,sa:0,
  m:{s:detail,layers:{buildings:true,trams:false}},
  F:{bati:[]},code:6,protege:true,level:(X,Y)=>X*.001+Y*.002,
  inView:visible,close:visible,footprint:r=>contours.push(r.map(([X,Y])=>local(X,Y))),
  page:{piece(key,w,h,draw){
   if(!pieces.has(key)){
    pieces.add(key)
    draw({fillRect(...a){assert(a.every(Number.isFinite))}},w,h)
   }
   return [0,0,1,1]
  }}
 })
 patrimoineTemps(z,an,[])
 assert.equal(z.code,6)
 assert.equal(z.n%27,0)
 assert(z.va.subarray(0,z.n).every(Number.isFinite))
 return {contours,tri:z.n/27,textures:pieces.size}
}

for(const an of [1900,1950,1965]){
 const rue=mesure(an,false,4),loin=mesure(an,true,.8),pres=mesure(an,true,4)
 assert(rue.tri>pres.tri&&pres.tri>loin.tri&&loin.tri>0)
 assert(rue.textures>0&&rue.textures<=30)
 assert.equal(rue.contours.length,n)
 assert.deepEqual(pres.contours,rue.contours)
 assert.deepEqual(loin.contours,rue.contours)
 const obstacle=(u,v)=>rue.contours.some(r=>inside(u,v,r))
 for(const u of [-184,-157,-78,7,84,142,166]){
  for(let v=16;v<=40;v++)assert(!obstacle(u,v),'traverse obstruée à '+u+' m')
 }
 const precedents=[]
 for(const r of rue.contours){
  for(const a of precedents){
   const largeur=Math.min(r[2].x,a[2].x)-Math.max(r[0].x,a[0].x)
   const profondeur=Math.min(r[2].y,a[2].y)-Math.max(r[0].y,a[0].y)
   assert(largeur<.001||profondeur<.001,'chevauchement de maisons')
  }
  precedents.push(r)
  const u=(r[0].x+r[2].x)/2,v=(r[0].y+r[2].y)/2
  const p=global(u,v)
  assert(remplace(p,an)&&clairiere(p.X,p.Y,an))
  assert.equal(rue.contours.filter(a=>inside(u,v,a)).length,1)
 }
 // Vérifier le tracé réellement injecté par voirieTemps et les deux
 // accotements, pour repérer les futurs décalages de la chaussée.
 const F=voirieTemps({road:[{X:x,Y:y,p:{k:7}}]},an)
 const axe=F.road.find(f=>f.id===-19005).lines[0].map(p=>local(p.x,p.y))
 for(let i=1;i<axe.length;i++){
  const a=axe[i-1],b=axe[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  for(let j=0;j<=d;j++)for(const r of [-3.05,0,3.05])
   assert(!obstacle(a.x+(j*dx-r*dy)/d,a.y+(j*dy+r*dx)/d))
 }
 let traces=0
 const rien=()=>{}
 const ctx={save:rien,restore:rien,beginPath:rien,moveTo:rien,lineTo:rien,
  closePath:rien,fill(){traces++},stroke:rien}
 empreintesPlan({X:-350,Y:-165,c:ctx,s:1,w:385,h:180,layers:{buildings:true}},an)
 assert.equal(traces,n)
}
for(const an of [0,1980,2000,2010])assert.equal(mesure(an,false,4).tri,0)
console.log('Ligny, 62 corps de bâtiments, 7 traverses, route, arbres, plan, rue et 2 niveaux de survol vérifiés.')
