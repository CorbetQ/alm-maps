// Exécuter avec l'atlas installé. Fournir un chemin CSV en argument pour
// mettre à jour le contrôle par commune avec le même moteur que sur Android.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {contour} from '../app/src/main/assets/atlas/chaussees.js'
import {grainRoute,grainTablier,opacite} from '../app/src/main/assets/atlas/enrobe.js'
import {ajouterRaccords} from '../app/src/main/assets/atlas/raccords-chaussee.js'
const read=file=>readFileSync(new URL('../app/src/main/assets/atlas/data/'+file,import.meta.url))
const cities=JSON.parse(read('territoire.json')).cities
assert.equal(cities.length,29)
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad),merc=y=>Math.asinh(Math.tan(y*rad)),y0=merc(47.47)
const xy=([x,y])=>[R*(x+.555)*rad,R*(y0-merc(y))]
// Trier les arêtes par bande de latitude, afin de rattacher chaque sommet
// observé à sa commune. Ne pas attribuer arbitrairement la marge de l'atlas.
const belts=new Map(),totals=()=>({sommets:0,jonctions:0,courbes:0,avant:0,apres:0,maxAvant:0,maxApres:0})
const rows=cities.map(({name,code})=>({name,code,...totals()}))
for(const [i,c] of cities.entries())for(const ring of c.border){
 const pts=ring.map(xy)
 let [a,b]=pts.at(-1)
 for(const [x,y] of pts){
  if(b!==y)for(let k=Math.floor(Math.min(b,y)/40);k<=Math.floor(Math.max(b,y)/40);k++){
   if(!belts.has(k))belts.set(k,[])
   belts.get(k).push([x,y,b,(a-x)/(b-y),1<<i])
  }
  a=x;b=y
 }
}
const extra={name:'Hors limites ou non attribués',code:'',...totals()}
function row(x,y){
 let mask=0
 for(const [u,v,b,k,bit] of belts.get(Math.floor(y/40))||[]){
  if((y<v)!==(y<b)&&x<u+(y-v)*k)mask^=bit
 }
 return rows[31-Math.clz32(mask)]||extra
}
let pieces=0,enveloppes=0,exposes=0
const check=(r,ring)=>{
 const n=ring.length-(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?1:0)
 assert.ok(n>=3)
 enveloppes++
 const [X,Y,U,V]=r.cell||[]
 const joint=(a,b)=>a[0]===b[0]&&(b[0]===X||b[0]===U)||a[1]===b[1]&&(b[1]===Y||b[1]===V)
 let i=0,cut,keep,prev,next,sx,sy,group
 function start(x,y,move){
  // La dernière arête d'un contour non découpé est fermée explicitement.
  if(i===n){assert(!joint(ring[n-1],ring[0])&&!move);i++;return}
  assert.ok(Number.isFinite(x+y))
  const a=ring[(i+n-1)%n],b=ring[i],c=ring[(i+1)%n]
  cut=joint(a,b)
  assert.equal(move,!i||cut)
  group=row(...b)
  group.sommets++
  if(cut)group.jonctions++
  keep=cut||joint(b,c)||r.raccord
  prev=a;next=c;sx=x;sy=y
  if(keep)assert.ok(x===b[0]&&y===b[1])
  else{
   const dx=a[0]-b[0],dy=a[1]-b[1],ex=c[0]-b[0],ey=c[1]-b[1]
   const l=Math.hypot(dx,dy),h=Math.hypot(ex,ey)
   // Témoin 2.7.0. Mesurer la corde entre le sommet et le milieu du raccord.
   const d=Math.min(.31*l,.31*h,1.45)
   if(d>.018&&dx*ex+dy*ey<=l*h*.65){
    const shift=d*.25*Math.hypot(dx/l+ex/h,dy/l+ey/h)
    group.maxAvant=Math.max(group.maxAvant,shift)
    if(shift>.200001)group.avant++
   }
  }
  i++
 }
 contour({
  moveTo(x,y){start(x,y,true)},
  lineTo(x,y){start(x,y,false)},
  quadraticCurveTo(b,c,x,y){
   assert.ok(!keep&&b===ring[i-1][0]&&c===ring[i-1][1])
   const tangent=(a,v,w)=>{
    const dx=a[0]-b,dy=a[1]-c
    assert.ok(Math.abs((v-b)*dy-(w-c)*dx)<1e-7)
    assert.ok(Math.hypot(v-b,w-c)<=.43*Math.hypot(dx,dy)+1e-7)
   }
   tangent(prev,sx,sy);tangent(next,x,y)
   const shift=.25*Math.hypot(sx+x-2*b,sy+y-2*c)
   group.courbes++;group.maxApres=Math.max(group.maxApres,shift)
   if(shift>.200001)group.apres++
  }
 },r,ring,true)
 assert.equal(i,joint(ring[n-1],ring[0])?n:n+1)
 // Le remplissage et le masque de peinture doivent utiliser les mêmes arcs.
 let k=0
 contour({moveTo(){k++},lineTo(){k++},quadraticCurveTo(){},closePath(){}},r,ring,false)
 assert.equal(k,n)
}
const seen=new Set(),cells=JSON.parse(read('sols/index.json')).cells
for(const key of cells){
 for(const r of JSON.parse(gunzipSync(read('sols/'+key+'.bin')))){
  if(r.kind!=='asphalte'||seen.has(r.uid))continue
  seen.add(r.uid);pieces++
  for(const a of [r.xy,...r.holes||[]])check(r,a)
 }
}
const replaces=[]
ajouterRaccords(replaces,[-40000,-40000,40000,40000])
for(const r of replaces)for(const ring of [r.xy,...r.holes||[]]){
 const noArc=()=>assert.fail('Un raccord protégé a été modifié.')
 contour({moveTo(){},lineTo(){},quadraticCurveTo:noArc,closePath(){}},r,ring,false)
 exposes++
}
const total=totals()
for(const x of rows){
 assert.ok(x.courbes>0&&x.apres===0&&x.maxApres<=.200001)
 for(const k in total)total[k]=k.startsWith('max')?Math.max(total[k],x[k]):total[k]+x[k]
}
assert.equal(extra.apres,0)
assert.ok(total.avant>0&&total.jonctions>0)
assert.equal(cells.length,322)
assert.equal(replaces.length,2080)
assert.equal(opacite(1.8),0)
assert.equal(grainRoute({},8,false),undefined)
assert.equal(grainTablier(1.1,x=>x),undefined)
for(const s of [2.4,6,9,24,80]){
 const lookup=grainTablier(s,x=>x),palette=new Set()
 for(const base of [0x9aa8b0,0x72879a,0x63768a]){
  const face=lookup(base)
  assert.equal(lookup(base),face)
  for(let i=0;i<248;i++){
   const x=-381.07+i*.24,y=906.11-i*.17
   const c=face(x,y)
   assert.equal(c,face(x+12,y-36))
   palette.add(c)
  }
 }
 assert.ok(palette.size>6)
}
if(process.argv[2]){
 const csv=['code_insee;commune;sommets;aretes_de_decoupe;courbes;retraits_avant_sup_20cm;retraits_apres_sup_20cm;max_avant_m;max_apres_m']
 for(const r of [...rows,extra])csv.push([r.code,r.name,r.sommets,r.jonctions,r.courbes,r.avant,r.apres,r.maxAvant.toFixed(5),r.maxApres.toFixed(5)].join(';'))
 writeFileSync(process.argv[2],'\ufeff'+csv.join('\n')+'\n')
}
console.log({communes:rows.length,tuiles:cells.length,pieces,enveloppes,raccords:replaces.length,anneauxProteges:exposes,total,extra})
