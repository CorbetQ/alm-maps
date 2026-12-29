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
