import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {anneeBati, chargerMillesimes} from '../app/src/main/assets/atlas/millesimes.js'

const fichier = readFileSync(new URL('../app/src/main/assets/atlas/millesimes.bin', import.meta.url))
const theatre = Object.freeze({id: 44276833})
const precedent = globalThis.fetch
try {
  assert.equal(anneeBati(theatre), 0)
  let reponse, appels = 0
  globalThis.fetch = async url => {
    assert.equal(url, './millesimes.bin')
    appels++
    return reponse
  }
  reponse = new Response('', {status: 404})
  await assert.rejects(chargerMillesimes(), /404/)
  // Format MIL1 minimal, deux identifiants en désordre, puis année aberrante.
  const cas = Buffer.from('4d494c310200000002000000010000006c076c07','hex')
  for(const donnee of [fichier.subarray(0,6), fichier.subarray(0,-1), cas]){
    reponse = new Response(donnee)
    await assert.rejects(chargerMillesimes())
  }
  cas.writeUInt32LE(3,12)
  cas.writeUInt16LE(1000,18)
  reponse = new Response(cas)
  await assert.rejects(chargerMillesimes(), /incohérent/)
  assert.equal(anneeBati(theatre), 0)
  const avant = appels
  reponse = new Response(fichier)
  await Promise.all([chargerMillesimes(), chargerMillesimes()])
  await chargerMillesimes()
  assert.equal(appels, avant + 1)
} finally {
  globalThis.fetch = precedent
}

for (const f of [null, {}, {id: 0}, {id: -1}, {id: '44276833'}, {id: 0xffffffff}])
  assert.equal(anneeBati(f), 0)

const periodes = [1900, 1950, 1965, 1980, 2000, 2010]
const totaux = periodes.map(() => 0)
const n = fichier.readUInt32LE(4)
for(let i = 0; i < n; i++){
  const id = fichier.readUInt32LE(8 + i*4)
  const an = fichier.readUInt16LE(8 + n*4 + i*2)
  const trace = {id}
  assert.equal(anneeBati(trace), an)
  assert.equal(anneeBati(trace), an)
  for(const [k, t] of periodes.entries()) if(an <= t) totaux[k]++
}
assert.equal(n, 93756)
assert.deepEqual(totaux, [18246, 25972, 33218, 50606, 71962, 81202])
assert.equal(anneeBati(theatre), 1871)
assert.equal(anneeBati({id: 44142525}), 1600) // Plessis-Macé
assert.equal(anneeBati({id: 44278312}), 1899) // Ancien hôtel de ville
assert.equal(anneeBati({id: 44278310}), 1980) // Aile récente
assert.equal(anneeBati({id: 44276868}), 1927) // Maison bleue
assert.equal(anneeBati({id: 3324679}), 2001) // Nouvelle gare
assert.equal(anneeBati({id: 1256844569}), 2012) // Atoll, complément OSM
assert.equal(anneeBati({id: 17961197}), 2019) // IceParc
console.log(n, 'volumes datés vérifiés, par époque', totaux)
