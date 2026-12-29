// Contrôle hors ligne des services, aiguilles et continuités du réseau de 1925.
import {readFileSync as lire} from 'node:fs'
import assert from 'node:assert/strict'
import {place1925} from '../app/src/main/assets/atlas/ralliement-1925.js'
import {plane} from '../app/src/main/assets/atlas/atlas.js'
const lignes=JSON.parse(lire(new URL('../app/src/main/assets/chrono/tram1925.json',import.meta.url)))
const [I,IV,V,T,E]=lignes
const [tour,alsace,aiguille,roe,lenepveu,chaussee,voltaire]=place1925
const cle=p=>p.join(',')
const passe=(ligne,p)=>ligne.points.some(q=>cle(q)===cle(p))
const pres=(ligne,x,y,r)=>ligne.points.map(plane).some(([a,b])=>Math.hypot(a-x,b-y)<r)
assert.deepEqual(lignes.map(l=>l.id),['I','IV','V','T','É'])
assert.deepEqual(tour.points[0],tour.points.at(-1))
assert(tour.circuit&&!tour.fixe)
assert(!I.aiguilles)
for(const l of lignes){
 assert(l.nom&&l.via&&l.points.length>200)
 assert(l.points.some(p=>passe(tour,p)),'Absence de jonction au Ralliement sur '+l.id)
}
for(const branche of [lenepveu,voltaire]){
 for(const p of branche.points)assert(passe(I,p),branche.id+' doit appartenir à la ligne I')
}
assert(passe(I,chaussee.points[1]))
for(const l of [IV,V,T,E]){
 assert.deepEqual(l.aiguilles,[aiguille.points])
 for(const p of alsace.points.slice(0,-1))assert(passe(l,p),'Aiguille rue d’Alsace')
 assert(passe(l,aiguille.points[0]))
}
assert(passe(tour,aiguille.points.at(-1)))
for(const l of [IV,V]){
 for(const p of roe.points.slice(0,-1))assert(passe(l,p),'Accès Roë')
 assert(pres(l,42,-447,22)&&pres(l,-207,-318,15)&&pres(l,-662,-624,25))
 assert(!pres(l,137,-85,60),'Ancien rebroussement de Rameau')
}
assert(pres(V,-935,-483,40)&&pres(V,-1879,-390,25)&&pres(V,735,-409,35))
assert(!pres(V,-577,-43,80),'Abandon du passage sur la Basse-Chaîne')
assert(pres(IV,291,233,35)&&pres(IV,-757,-980,25))
assert(pres(T,6840,2719,20)&&pres(E,2183,7081,20))

// Graphe de voie physique, avec exactement les segments mutualisés par
// patrimoine-temps.js. Les sommets de l'anneau doivent tous rester raccordés.
function graphe(selection){
 const voisins=new Map(),segments=new Map()
 for(const {points}of selection){
  const pts=points.map(cle)
  for(const a of pts)if(!voisins.has(a))voisins.set(a,new Set())
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i]
   assert.notEqual(a,b)
   voisins.get(a).add(b)
   voisins.get(b).add(a)
   const id=a<b?a+'/'+b:b+'/'+a
   if(!segments.has(id))segments.set(id,[plane(points[i-1]),plane(points[i])])
  }
 }
 const ouverts=new Set([cle(tour.points[0])])
 for(const n of ouverts)for(const v of voisins.get(n))ouverts.add(v)
 assert.equal(ouverts.size,voisins.size,'Un tronçon est isolé du Ralliement')
 const bouts=[...voisins].filter(([,v])=>v.size===1).map(([k])=>k).sort()
 const terminus=selection.filter(l=>!l.circuit&&!l.fixe).flatMap(l=>[l.points[0],l.points.at(-1)])
 const prevus=terminus.filter(p=>!passe(tour,p)).map(cle).sort()
 assert.deepEqual(bouts,prevus,'Voie borgne ou terminus absent')
 return {voisins,segments:[...segments.values()]}
}
for(const l of lignes)graphe(l===I?[tour,l]:[tour,l,aiguille])
const {voisins,segments}=graphe([tour,...lignes,aiguille])
assert.equal([...voisins.values()].filter(v=>v.size===1).length,8)
// Vérifier les intersections entre lignes y compris les segments colinéaires
// qui seraient subdivisés différemment dans les deux sens.
const diff=([x,y],[a,b])=>[x-a,y-b]
const det=([x,y],[a,b])=>x*b-y*a
const dot=([x,y],[a,b])=>x*a+y*b
function recoupe(a,b,c,d){
 const u=diff(b,a),v=diff(d,c),w=diff(c,a),k=det(u,v)
 if(Math.abs(k)<1e-10){
  if(Math.abs(det(w,u))>1e-9)return false
  const p=dot(u,w),q=dot(u,diff(d,a))
  return Math.min(Math.max(p,q),dot(u,u))-Math.max(0,Math.min(p,q))>1e-9
 }
 const t=det(w,v)/k,s=det(w,u)/k
 const interieur=t=>t>1e-8&&t<1-1e-8
 return (interieur(t)&&s>=0&&s<=1)||(interieur(s)&&t>=0&&t<=1)
}
assert(recoupe([0,0],[1,1],[0,1],[1,0]))
assert(recoupe([0,0],[3,0],[1,0],[2,0]))
assert(!recoupe([0,0],[1,0],[1,0],[2,0]))
let longueur=0
for(const [i,[a,b]]of segments.entries()){
 longueur+=Math.hypot(...diff(b,a))
 for(let j=0;j<i;j++){
  const [c,d]=segments[j]
  assert(!recoupe(a,b,c,d),'Intersection sans sommet commun ou doublon partiel')
 }
}
console.log('1925 ·',lignes.length,'dessertes,',segments.length,'tronçons distincts,',longueur.toFixed(1),'m de voie hors doublons, 8 terminus extérieurs')
