import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {completerLimites} from '../app/src/main/assets/atlas/limites-voirie.js'
const f={surfaces:[],roads:[]}
completerLimites(f,[-4e4,-4e4,4e4,4e4])
assert.equal(f.roads.length,0)
assert.equal(f.surfaces.length,320)
function aire(p){
 return p.reduce((n,[x,y],i)=>{
  const [a,b]=p[(i+1)%p.length]
  return n+x*b-a*y
 },0)*.5
}
function dedans(x,y,ring){
 let cote=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [u,v]=ring[i],[a,b]=ring[j]
  if((v>y)!==(b>y)&&x<u+(y-v)*(a-u)/(b-v))cote=!cote
 }
 return cote
}
function couvre(x,y,r){
 return dedans(x,y,r.xy)&&!r.holes?.some(g=>dedans(x,y,g))
}
for(const r of f.surfaces){
 assert.ok(r.appui&&r.raccord&&aire(r.xy)>0)
 for(const h of r.holes)assert.ok(aire(h)<0)
 for(const l of r.lisiere)assert.ok(l.length>1&&l.flat().every(Number.isFinite))
}
const data=new URL('../app/src/main/assets/atlas/data/sols/',import.meta.url)
const tests={
 a00:[[18307,-3928],[18340.6,-3941.65]],
 a01:[[-11006.2,4656.23],[-11009.34,4648.86]],
 a04:[[1238,13834.64],[1237.63,13833.86],[1235.57,13826.72],[1234.57,13819.28],[1226.15,13779.03]],
 a05:[[912.16,14868.82],[914.3,14876.93],[914.46,14878.12]],
 a06:[[18998.43,-4384.86],[19010.7,-4393.03],[19018.5,-4398.22]],
 a07:[[18415.02,-6197.23],[18416.03,-6195.52],[18420.36,-6188.25]],
 a09:[[2692.99,7848.14],[2697.53,7810.45],[2697.84,7807.9]],
 a10:[[3407.55,9537.82],[3396.5,9478.3]],
 a11:[[3820.12,10278.08],[3831.17,10284.3],[3853.9,10297]],
 a12:[[6180.69,-13319.57],[6186.21,-13324.36],[6193.74,-13328.84],[6197.9,-13329.94]],
 a16:[[14127.2,-5800.91],[14144.58,-5801.71],[14182.48,-5800.43]],
 a26:[[-2496.36,6600.25],[-2498.43,6600.06],[-2557.48,6594.52]]
}
let points=0
for(const [id,p] of Object.entries(tests)){
 const [X,Y]=p[0],local={surfaces:[]}
 completerLimites(local,[X-80,Y-80,X+80,Y+80])
 const k=Math.floor(X/1650)+'_'+Math.floor(Y/1650)
 const base=JSON.parse(gunzipSync(readFileSync(new URL(k+'.bin',data)))).filter(r=>r.kind==='asphalte')
 assert.ok(local.surfaces.length>0,id)
 let gagne=0
 for(let i=1;i<p.length;i++){
  const [x,y]=p[i-1],[a,b]=p[i]
  const n=Math.ceil(Math.hypot(a-x,b-y)/.2)
  for(let j=0;j<=n;j++){
   const u=x+j/n*(a-x),v=y+j/n*(b-y)
   if(!base.some(r=>couvre(u,v,r))){
    assert.ok(local.surfaces.some(r=>couvre(u,v,r)),id+' '+u+','+v)
    gagne++
   }
   points++
  }
 }
 assert.ok(gagne>0,id)
}
console.log(f.surfaces.length,'emprises de rive,',Object.keys(tests).length,'traces de contrôle,',points,'points couverts')

// Les branches doivent couvrir toute la coupe à leur réunion, sans
// déborder de plus d'un quart de mètre par rapport aux rives extérieures.
import {insertionMaine} from '../app/src/main/assets/atlas/insertions.js'
import {construireReseau,sections} from '../app/src/main/assets/atlas/corridors.js'
const routes=construireReseau(JSON.parse(gunzipSync(readFileSync(new URL('../ouvrages.bin',data)))))
const profil=id=>{
 const r=routes.find(t=>t.id===id),base=sections(r),ligne=insertionMaine(r,base)
 assert.notEqual(ligne,base)
 for(const q of ligne)assert(Math.abs(Math.hypot(q.nx,q.ny)-1)<1e-6&&q.w>0)
 return ligne
}
const a=profil(772907705).at(-1),b=profil(23578173).at(-1),z=profil(533262561)[0]
const centre=q=>(q.x-z.x)*z.nx+(q.y-z.y)*z.ny
assert(centre(a)+a.w/2>=centre(b)-b.w/2)
assert(Math.abs(centre(a)-a.w/2+z.w/2)<.25)
assert(Math.abs(centre(b)+b.w/2-z.w/2)<.25)
console.log('Jonction de trois files vérifiée')
