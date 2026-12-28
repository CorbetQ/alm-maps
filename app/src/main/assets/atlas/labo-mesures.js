// Ne pas inclure les lectures de contrôle, le chargement ni les attentes
// de requestAnimationFrame dans le temps de calcul d’une image.
export function distribution(temps){
 if(!temps.length||temps.some(x=>!Number.isFinite(x)||x<=0))throw Error('Horloge insuffisamment précise')
 const t=[...temps].sort((a,b)=>a-b)
 const q=p=>t[Math.ceil(p*t.length)-1]
 return {p50_ms:q(.5),p95_ms:q(.95),moyenne_ms:arrondir(t.reduce((a,b)=>a+b)/t.length),temps_ms:temps}
}
export const arrondir=x=>Math.round(x*1000)/1000

// Les pixels WebGL et Vulkan partagent ici le même ordre de lignes et
// le même format RGBA prémultiplié. Le ciel de comparaison est commun.
export function comparer(a,b,ciel){
 if(a.length!==b.length||a.length!==ciel.length||!a.length||a.length%4)throw Error('Dimensions incohérentes')
 let total=0,meme=0,fort=0,alpha=0,max=0
 for(let i=0;i<a.length;i+=4){
  const aa=a[i+3],ab=b[i+3]
  let d=0
  for(let k=i;k<i+3;k++){
   const x=Math.min(255,a[k]+Math.round(ciel[k]*(255-aa)/255))
   const y=Math.min(255,b[k]+Math.round(ciel[k]*(255-ab)/255))
   const v=Math.abs(x-y)
   total+=v
   if(v>d)d=v
  }
  if(!d)meme++
  if(d>12)fort++
  if(aa!==ab)alpha++
  if(d>max)max=d
 }
 const n=a.length/4
 return {mae_rgb:arrondir(total/(n*3)),identiques_pct:arrondir(100*meme/n),
  ecart_sup_12_pct:arrondir(100*fort/n),ecart_max:max,alpha_distinct_pct:arrondir(100*alpha/n)}
}

// Écarter une surface vide, un ciel seul et une couleur uniforme. La
// vérification s’effectue avant composition avec le ciel de comparaison.
export function verifierImage(pixels){
 let n=0,bas=765,haut=0
 for(let i=0;i<pixels.length;i+=4*17){
  if(pixels[i+3]<240)continue
  const somme=pixels[i]+pixels[i+1]+pixels[i+2]
  bas=Math.min(somme,bas);haut=Math.max(somme,haut);n++
 }
 if(n*17*4<pixels.length*.1||haut-bas<45)throw Error('Image vide ou uniforme')
}
