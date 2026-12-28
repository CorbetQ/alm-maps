// Le mur de rive w733654337 se prolonge sous la culée du pont des
// Arts et Métiers. Interrompre son couronnement sur la largeur du tablier
// 676297076 dans les deux jeux de lignes (ouvrages et mobilier).
export function riveMaine(r){
 const haute=r.id==='w733654816'||r.id===733654816
 const distance=haute?([x,y])=>(y+845.34)*.838-(x-79.95)*.546:
  ([x,y])=>(y+432.13)*.917-(x+120.65)*.4
 const parts=[]
 for(const side of [-1,1]){
  const xy=[]
  let last,prior
  for(const p of r.xy){
   const value=distance(p)*side-(haute?8.78:7.5)
   if(last&&(value<0)!==(prior<0)){
    const t=prior/(prior-value)
    xy.push([last[0]+(p[0]-last[0])*t,last[1]+(p[1]-last[1])*t])
   }
   if(value>=0)xy.push(p)
   last=p;prior=value
  }
  if(xy.length>1)parts.push({...r,xy})
 }
 return parts
}
