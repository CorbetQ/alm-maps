// Tests unitaires arithmétiques sur des tableaux synthétiques. Aucun résultat
// de ce fichier n’est enregistré comme mesure d’appareil.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile(new URL('../app/src/main/assets/atlas/labo-mesures.js',import.meta.url))
const {moteurMesure,retenirMoteur,preferenceWebGL,distribution,comparer,verifierImage}=await import('data:text/javascript;base64,'+source.toString('base64'))
const donnees=Array.from({length:48},(_,i)=>48-i)
const serie=distribution(donnees)
assert.equal(serie.p50_ms,24)
assert.equal(serie.p95_ms,46)
assert.equal(serie.moyenne_ms,24.5)
assert.equal(serie.temps_ms[0],48)
for(const vide of [[],[NaN],[Infinity],[0],[1,-1]])assert.throws(()=>distribution(vide))
const sky=Uint8Array.of(10,20,30,255,255,255,255,255)
const noir=Uint8Array.of(0,0,0,255,0,0,0,255)
const ciel=Uint8Array.of(0,0,0,0,0,0,0,0)
const identique=comparer(sky,ciel,sky)
assert.equal(identique.mae_rgb,0)
assert.equal(identique.alpha_distinct_pct,100)
assert.equal(identique.identiques_pct,100)
const rouge=Uint8Array.of(255,0,0,255,0,0,0,255)
const different=comparer(rouge,noir,sky)
assert.equal(different.mae_rgb,42.5)
assert.equal(different.ecart_sup_12_pct,50)
assert.equal(different.identiques_pct,50)
assert.equal(different.ecart_max,255)
assert.throws(()=>comparer(rouge,noir.slice(0,4),sky))
assert.throws(()=>verifierImage(noir))
assert.throws(()=>verifierImage(ciel))
const image=new Uint8Array(4*128)
for(let i=0;i<image.length;i+=4){image[i]=i%256;image[i+3]=255}
verifierImage(image)
console.log('Contrôles des centiles, des écarts RVB, de la transparence et des trames vides réussis.')
const scene=(a,b)=>({comparable:true,webgl:{p50_ms:a,p95_ms:a*2,msaa:4},
 vulkan:{p50_ms:b,p95_ms:b*2,msaa:4},qualite:{mae_rgb:.5,ecart_sup_12_pct:1}})
const rapides=[scene(15,9),scene(17,11)]
assert.equal(moteurMesure(rapides),'Vulkan')
assert.equal(moteurMesure([scene(8,15),scene(15,9)]),null)
assert.equal(moteurMesure([scene(16,15),scene(17,11)]),null)
rapides[1].qualite.mae_rgb=1.5
assert.equal(moteurMesure(rapides),'WebGL')
rapides[1].comparable=false
const stockage=new Map()
globalThis.localStorage={getItem:k=>stockage.get(k),setItem:(k,v)=>stockage.set(k,v),removeItem:k=>stockage.delete(k)}
assert.equal(retenirMoteur([scene(8,15),scene(9,17)]),'WebGL')
assert(preferenceWebGL())
assert.equal(retenirMoteur(rapides),null)
assert(!preferenceWebGL())
const okDirect={p50_ms:8,p95_ms:10,par_pose:Array.from({length:5},()=>({mae_rgb:0,ecart_sup_12_pct:0}))}
const direct=[scene(12,21),scene(11,18)]
for(const f of direct)f.vulkan.direct=okDirect
assert.equal(moteurMesure(direct),'Vulkan')
direct[1].vulkan.direct.erreur='indisponible'
direct[1].vulkan.direct={erreur:'indisponible'}
assert.equal(moteurMesure(direct),'WebGL')
const mixte=[scene(12,21),scene(11,18)]
mixte[0].id='iceparc'
mixte[1].id='ralliement'
mixte[0].vulkan.direct={...okDirect,erreur:undefined}
mixte[1].vulkan.direct={...okDirect,erreur:undefined,p50_ms:18,p95_ms:25}
assert.equal(retenirMoteur(mixte),null)
assert.equal(preferenceWebGL(0),false)
assert.equal(preferenceWebGL(1),true)
