// Les mesures de ce test portent sur le modèle. Aucun appel réseau.
import assert from 'node:assert/strict'
import {aviation,solAviation} from '../app/src/main/assets/atlas/aviation-temps.js'
import {Formes} from '../app/src/main/assets/atlas/formes.js'

const sites=aviation(p=>p)
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length)
for(const s of sites){
 const [x,y]=s.xy
 assert(x>-.584&&x<-.564&&y>47.491&&y<47.505,s.id)
 assert(s.r>0&&s.fin>s.debut)
}
function dates(an){
 return sites.filter(s=>an>=s.debut&&an<s.fin).map(s=>s.id)
}
assert(!dates(1900).includes('avrille-hangar-nord'))
assert(dates(1925).includes('avrille-club')&&!dates(1925).includes('avrille-ecole'))
assert(dates(1950).includes('avrille-hangar-nord'))
assert(!dates(1965).includes('avrille-aerogare'))
assert(dates(1980).includes('avrille-aerogare'))
assert.equal(dates(1980).filter(s=>s.startsWith('avrille-avion-')).length,6)
assert(!dates(2000).some(s=>s.startsWith('avrille-avion-')||s==='avrille-aerogare'))
assert(dates(2000).includes('avrille-abri'))
assert.equal(dates(2010).length,0)

function sol(an){
 const textes=[]
 let n=0,profondeur=0
 const c=new Proxy({
  save(){profondeur++},restore(){assert(profondeur>0);profondeur--},
  fillText(t){textes.push(t)}
 },{get:(o,k)=>k==='getTransform'?undefined:o[k]||((...v)=>{n++;assert(v.every(Number.isFinite),k)})})
 solAviation(an,c,2)
 assert.equal(profondeur,0)
 assert.equal(n>0,an>=1900&&an<=2000)
 assert.deepEqual(textes,[1980,2000].includes(an)?['13','31']:[])
}

class Essai extends Formes{
 constructor(aerial){
  super()
  this.aerial=aerial
  this.inView=this.close=()=>true
  this.R=200;this.ca=1;this.sa=0
  this.level=(x,y)=>.012*(x+y)
  this.n=0
 }
 tri(a,b,c){
  for(const p of [a,b,c])assert(p.length>=3&&p.every(Number.isFinite))
  this.n++
 }
}
for(const an of [0,1900,1925,1950,1965,1980,2000,2010]){
 sol(an)
 for(const detail of [0,1,2])for(const survol of [true,false]){
  const z=new Essai(survol),g={z,detail,p:(...p)=>p,box:z.box.bind(z),bar:z.bar.bind(z),nom(){},socle(){}}
  for(const s of sites)if(s.debut<=an&&an<s.fin)s.dessiner(g,an)
  assert.equal(z.n>0,an>=1900&&an<=2000)
  assert(z.n<25000,z.n)
 }
}
console.log('Avrillé vérifié pour sept dates, trois niveaux de détail et deux modes de visite.')
