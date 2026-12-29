// Indices d'absence de bâti, réservés aux volumes non datés. L'index de
// l'atlas (26 bits) et les six indicateurs tiennent dans un entier non signé.
let index
export async function chargerIndices(){
 if(index)return
 const r=await fetch('./indices-temps.bin')
 if(!r.ok)throw Error('Indices photographiques indisponibles')
 const vue=new Uint32Array(await r.arrayBuffer())
 let precedent=0
 for(const mot of vue){
  const id=mot>>>6,masque=mot&63
  if(id<=precedent||!masque||(masque&(masque+1)))throw Error('Indices photographiques invalides')
  precedent=id
 }
 index=vue
}
export function absentPhoto(id,an){
 if(an===1925&&champs1925.has(id))return true
 if(!index||!id)return false
 // Pour 1925 on peut écarter un volume encore absent en 1949.
 // Son existence en 1949 seule ne suffit pas pour l'afficher.
 const bit=an===1900?1:an===1925||an===1950?2:an===1965?4:an===1980?8:an===2000?16:an===2010?32:0
 if(!bit)return false
 let l=0,r=index.length
 while(l<r){
  const i=(l+r)>>>1,k=index[i]>>>6
  if(k===id)return (index[i]&bit)!==0
  if(k<id)l=i+1
  else r=i
 }
 return false
}
// Champs identifiables sur deux négatifs d’août 1923. Réserver l’exclusion
// à la restitution de 1925 et uniquement aux emprises sans date de construction.
// Identifiants, centres, missions et numéros dans Parcelles1925.csv.
const champs1925=new Set([
 20717889,20717890,21066730,21066821,26919317,26919384,26919387,44266643,
 44266645,44266678,44266681,44266682,44266683,44266687,44266688,44266689,
 44266690,44266765,44266766,44266767,44266770,44267943,44267950,44267954,
 44290173,44290420,44290468,44290476,44290477,44290478,44290501,44290520,
 44290547,44290597,44290613,44291078,44291079,44291301,44291306,44291307,
 44291311,44644671,44645085,44645094,44645095,44645174,44645175,44645176,
 44645178,44645182,44645183,44645282,44645295,44645296,44645343,44645444,
 44645446,44645447,44645452,44645460,44645461,44645462,44645463,44645465,
 44645466,44645467,44645469,44646321,44646330,44647489,44647491,44647495,
 44647496,44647497,44647498,44647505,44647519,44647529,44647825,44647826,
 44929047,44929101,44929103,44929118,44929119,44929139,44929140
])
