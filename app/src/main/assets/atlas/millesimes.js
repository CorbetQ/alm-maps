// Les identifiants des volumes de l’atlas sont uniques, y compris les ajouts OSM.
// Pas de géométrie à décompresser ni de seconde copie des modèles pour les archives.
let ids, dates, chargement
const cache = new WeakMap()

async function lire(){
  const response = await fetch('./millesimes.bin')
  if(!response.ok) throw Error('Datation du bâti indisponible (' + response.status + ')')
  const buffer = await response.arrayBuffer()
  if(buffer.byteLength < 8) throw Error('En-tête de datation manquant')
  const header = new DataView(buffer)
  const n = header.getUint32(4,true)
  if(header.getUint32(0,false) !== 0x4d494c31 || !n || buffer.byteLength !== 8 + n*6)
    throw Error('Format de datation du bâti incorrect')
  // MIL1, little endian sur Android. Deux vues du même tampon, sans allocation par objet.
  const indexes = new Uint32Array(buffer,8,n)
  const years = new Uint16Array(buffer,8 + 4*n,n)
  for(let i=0;i<n;i++){
    if(!indexes[i] || (i && indexes[i-1] >= indexes[i]) || years[i] < 1100 || years[i] > 2026)
      throw Error('Index chronologique incohérent')
  }
  ids = indexes
  dates = years
}

export async function chargerMillesimes(){
  // Une seule requête pour les deux cartes du comparateur. Réessai possible après un échec.
  if(!chargement) chargement = lire().catch(error => { chargement = null; throw error })
  return chargement
}

export function anneeBati(f){
  if(!ids || !Number.isInteger(f?.id)) return 0
  const ancienne = cache.get(f)
  if(ancienne !== undefined) return ancienne
  let debut = 0, fin = ids.length
  while(debut < fin){
    const i = (debut + fin) >>> 1
    if(ids[i] < f.id) debut = i + 1
    else fin = i
  }
  const annee = ids[debut] === f.id ? dates[debut] : 0
  cache.set(f,annee)
  return annee
}
