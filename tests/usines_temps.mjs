import assert from 'node:assert/strict'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
import {Scene,inside} from '../app/src/main/assets/atlas/scene.js'
import {patrimoineTemps} from '../app/src/main/assets/atlas/patrimoine-temps.js'
import {usines} from '../app/src/main/assets/atlas/usines-temps.js'

const sites=usines(plane)
const site=id=>sites.find(s=>s.id===id)
const blitz=site('abattoir-blitz'),moll=site('abattoir-moll'),mail=site('bessonneau-mail')

function controler(s,an){
 const [x,y]=s.xy,angle=s.a*Math.PI/180,u=Math.cos(angle),v=Math.sin(angle)
 const z=Object.assign(Object.create(Scene.prototype),{
  x,y,n:0,R:60,va:new Float32Array(1800),m:{layers:{buildings:true,trams:false}},
  F:{bati:[]},code:125,protege:true,level:()=>0,z:()=>0,empreintes:[],
  footprint(ring){this.empreintes.push(ring.map(([X,Y])=>({x:(X-x)*u+(Y-y)*v,y:(Y-y)*u-(X-x)*v})))}
 })
 patrimoineTemps(z,an,[])
 assert.equal(z.code,125)
 assert.equal(z.n%27,0)
 const donnees=z.va.subarray(0,z.n)
 assert(donnees.every(Number.isFinite))
 let haut=-1
 for(let i=2;i<z.n;i+=9)haut=Math.max(haut,donnees[i])
 return {
  triangles:z.n/27,
  haut,
  obstacle:(a,b)=>z.empreintes.some(r=>inside(a,b,r))
 }
}

const pre=controler(moll,1900)
assert(pre.obstacle(0,0)&&!pre.obstacle(18,0))
for(const an of [1950,1965,1980]){
 const a=controler(blitz,an)
 assert(a.obstacle(-11.7,77)&&a.obstacle(11.4,59.7))
 assert.equal(a.obstacle(34,77),an<1970)
 assert(!a.obstacle(11.4,70))
 assert(Math.abs(a.haut-20.86)<.01)
}
const debut=controler(mail,1900)
assert(!debut.obstacle(98,-41))
for(const an of [1950,1965]){
 const a=controler(mail,an)
 assert(a.obstacle(98,-41))
 assert(a.triangles>debut.triangles)
 assert(Math.abs(a.haut-45.12)<.01)
}
for(const an of [1980,2000,2010,0])assert.equal(controler(mail,an).triangles,0)
for(const an of [2000,2010,0])assert.equal(controler(blitz,an).triangles,0)
console.log('Pré d’Alloyau, abattoirs de Blitz, filature du Mail, accès et périodes vérifiés.')
