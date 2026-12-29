// Les empreintes de surface (p.s en m²) ne sont pas des identifiants.
// Double contrôle par surface et localisation pour ne pas boucher un bras
// naturel ailleurs. Dernier état de la frise sans le bassin contemporain.
// Ce sont des bornes d'observation, pas des années de mise en eau.
const terres=new Map()
function site(surfaces,fin,x0,y0,x1,y1){
 for(const s of surfaces)terres.set(s,{fin,x0,y0,x1,y1})
}
// Parcellaire ancien, orthophotos IGN 1950–65 puis 1965–80.
site([50567],1950,2930,-7192,3470,-6937)
site([38371],1950,1631,-8170,1903,-7906)
site([27795],1950,3330,-6360,3533,-6048)
// Trélazé et Les Ponts-de-Cé. La série 1980–95 montre encore les
// parcelles. Le plan d'eau apparaît sur la série 2000–05.
site([124839],1980,5680,3430,6370,3810)
// Bassins de l'échangeur D107 et du lotissement du chemin de Provins.
// Respecter les petites mares et fossés voisins sans documentation.
site([2105],2000,-812,-3020,-765,-2910)
site([1300,347,241],2000,3828,-2687,3902,-2599)

export function avantBassin(s,x,y,an){
 const z=terres.get(s)
 return !!z&&an>0&&an<=z.fin&&x>=z.x0&&x<=z.x1&&y>=z.y0&&y<=z.y1
}

// Délaissés, talus plantés et îlots de l'échangeur de la D107. Délimiter
// les seules pièces du carrefour, pas le grand parc à l'est.
const ilotsD107=new Set([716,656,156,1204,1590,4271,3043,5078,2894,1777,2058,1348,539])
export function restituerChamps(F,an){
 if(!an||an>2000)return
 for(const couche of ['park','wood']){
  if(F[couche])F[couche]=F[couche].filter(({X:x,Y:y,p})=>
   x< -915||x> -480||y< -3030||y> -2735||!ilotsD107.has(p.s))
 }
}
