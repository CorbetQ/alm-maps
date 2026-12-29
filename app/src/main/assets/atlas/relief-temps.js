// Les tuiles d'origine restent immuables. La clé transmise au worker
// distingue les profils de terrain actifs, même à caméra immobile.
let parCle,donnees
const variantes=new WeakMap()
export async function chargerRelief(){
 if(parCle)return
 const reponse=await fetch('./relief-temps.bin')
 if(!reponse.ok)throw Error('Fichier des terrassements absent')
 const flux=reponse.body.pipeThrough(new DecompressionStream('gzip'))
 const buf=await new Response(flux).arrayBuffer()
 const taille=new DataView(buf).getUint32(0,true)
 const liste=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,taille)))
 const mots=new Uint16Array(buf,4+taille)
 const index=new Map()
 for(const [cle,fin,n,i,j] of liste){
  if(i<0||j>mots.length||i>=j||!n||![1900,1950,1965,1980,2000].includes(fin))throw Error('Index de relief invalide')
  for(let k=i;k<j;){
   const depart=mots[k]+65536*mots[k+1],long=mots[k+2]
   if(!long||k+3+long>j||depart+long>n)throw Error('Découpage de relief invalide')
   k+=3+long
  }
  if(!index.has(cle))index.set(cle,[])
  index.get(cle).push({fin,n,i,j})
 }
 donnees=mots
 parCle=index
}

export function reliefHistorique(g,an){
 if(!an||!parCle)return g
 const blocs=parCle.get(g.key)
 if(!blocs)return g
 const retenus=blocs.filter(q=>an<=q.fin)
 if(!retenus.length)return g
 const key=g.key+'@'+retenus.map(q=>q.fin).join('-')
 let cache=variantes.get(g)
 if(!cache){cache=new Map();variantes.set(g,cache)}
 if(cache.has(key))return cache.get(key)
 const data=g.data.slice()
 for(const {n,i,j} of retenus){
  if(n!==data.length)throw Error('Taille de grille historique incorrecte')
  for(let p=i;p<j;){
   const debut=donnees[p]+65536*donnees[p+1],taille=donnees[p+2]
   p+=3
   data.set(donnees.subarray(p,p+taille),debut)
   p+=taille
  }
 }
 const tuile={...g,key,data}
 cache.set(key,tuile)
 return tuile
}
