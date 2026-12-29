import assert from 'node:assert/strict'
import {lisieres,ajouterLisieres} from '../app/src/main/assets/atlas/lisieres.js'
import {arbresProches} from '../app/src/main/assets/atlas/arbres-proches.js'
const origine=Object.freeze([[0,0,45,24]])
const ensemble=ajouterLisieres(origine)
assert.equal(ensemble,ajouterLisieres(origine))
assert.equal(origine.length,1)
assert.equal(ensemble.length,1047)
assert.equal(new Set(lisieres.map(([x,y])=>x+','+y)).size,1046)
for(const arbre of lisieres){
 const [x,y,h,r]=arbre
 assert(arbre.every(Number.isInteger)&&h>=40&&h<=320&&r>=23&&r<=53)
 assert.deepEqual(arbresProches(ensemble,x/10,y/10,.02),[arbre])
}
console.log(lisieres.length,'houppiers distincts, grille et cache contrôlés')
