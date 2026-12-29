import assert from 'node:assert/strict'
import {voirieTemps} from '../app/src/main/assets/atlas/voirie-temps.js'
const annees=[1900,1925,1950,1965,1980,2000,2010,0]
const points=[[50567,3165,-7086,1950],[27795,3443,-6234,1950],
 [38371,1765,-8042,1950],[124839,5988,3608,1980],
 [2105,-789,-2966,2000],[347,3865,-2671,2000],
 [1300,3876,-2634,2000],[241,3840,-2634,2000]]
for(const an of annees){
 const water=points.map(([s,X,Y])=>Object.freeze({X,Y,p:{s}}))
 // Deux objets avec la même valeur de surface peuvent être très éloignés.
 const homonyme={X:450,Y:10,p:{s:124839}}
 const repere={X:3165,Y:-7086,p:{k:'water',name:'Étang des Sablières'}}
 const F={water:Object.freeze([...water,homonyme]),landmark:[repere]}
 voirieTemps(F,an)
 assert(F.water.includes(homonyme))
 assert.equal(F.landmark.includes(repere),!an||an>1950)
 for(const [i,[,,,fin]] of points.entries()){
  assert.equal(F.water.includes(water[i]),!an||an>fin)
  assert.equal(!!F.meadow?.includes(water[i]),!!an&&an<=fin)
 }
}
console.log('Bassins, libellé et homonyme vérifiés aux huit dates.')
