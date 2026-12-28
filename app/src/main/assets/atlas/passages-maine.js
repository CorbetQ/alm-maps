// Orthophotographies IGN, Licence Ouverte 2.0. Cadrages de docs/maine/cadrages.csv
// à 1000 × 646 px. Un centre et une longueur en pixels par bande discernable,
// sans extrapolation des intervalles dans l’ombre ou sous les véhicules.
const centres={7:[1735.23,-6774.97],14:[2017.95,4399.55],16:[-14366.99,-6116.17],17:[-212.86,5229.55],21:[17743.97,6803.28]}
// Contrôle complémentaire, même format WMS. Échelle en pixels par mètre
// dans le cadre de référence de 756 × 488 pixels, nord en haut.
Object.assign(centres,{
 a21:[-1677.023,-1509.819,7.2],
 a34:[2037.74709677,-6687.21419355,7.2],
 a37:[4334.19,1848.07,9]
})
const releves=[
 [7,'bleuets',-51,[[722,582,6],[728,586,10],[735,590,16],[741,594,23],[747,600,23],[752,606,23],[757,612,23],[762,618,23],[768,624,22]]],
 [14,6853831860,-14,[[537,297,23],[539,305,21],[542,312,21],[544,320,21],[545,327,22],[546,335,15],[547,343,13]]],
 [14,6853831861,-14,[[456,317,10],[452,325,23],[453,332,24],[455,340,25],[457,347,26],[459,355,25]]],
 [16,'poste',15,[[405,263,10],[404,268,10],[402,274,10],[401,280,10],[399,285,10],[397,291,10],[396,296,10]]],
 [16,7282935327,-22,[[395,371,22],[399,382,22],[402,390,22]]],
 [17,1495638630,15,[[406,288,11],[404,293,11],[403,299,11],[401,304,11],[400,309,11],[398,315,11],[397,320,11]]],
 [17,'eglise',-80,[[788,459,12],[793,460,12],[798,461,12],[804,462,12],[810,463,12],[815,464,12],[820,465,12]]],
 [21,7212586136,19,[[626,355,21],[622,361,20],[620,368,20],[619,376,21],[617,384,21]]],
 // Rue de Nazareth. La voiture sur la branche est masque une partie
 // du passage existant, laissé tel quel. Les extrémités sont plus courtes.
 ['a21',993409928,12,[[370,133,19],[367,145,28],[365,157,28],[362,169,28],[360,180,28]]],
 ['a21',993409922,-34,[[678,89,31],[684,99,31],[690,109,31],[696,118,31],[703,130,17]]],
 ['a21',993409926,-73,[[456,373,32],[465,376,32],[475,379,32],[484,382,32],[493,384,32],[502,387,32],[514,392,17]]],
 // Place Rivière. Les deux demi-chaussées suivent des directions différentes.
 // La quatrième valeur facultative donne l’angle de chaque bande.
 ['a34',603267040,73,[[338,32,24,80],[351,27,28],[360,24,28],[370,20,27],[378,16,24],[392,6,32,53],[401,0,32,53],[408,-6,32,53]]],
 ['a34',4380557788,-45,[[265,259,22],[274,269,32],[280,276,32],[287,283,32],[294,290,32],[302,302,29,-41],[308,309,29,-41],[314,316,29,-41],[321,323,29,-41],[327,329,25,-41],[339,333,10,-41]]],
 ['a34',11935642144,5,[[699,116,24],[698,129,29],[697,139,29],[697,149,29],[697,158,29],[697,179,29,-17],[697,189,29,-17],[697,199,29,-17],[697,209,29,-17],[698,221,24,-17]]],
 ['a34',603266867,66,[[602,580,19],[617,572,26],[626,568,26],[635,565,26],[644,561,26],[653,557,26],[667,549,19]]],
 // Traversées dédoublées, avec les bandes courtes devant les refuges.
 ['a37',1502000587,23,[[517,274,27],[512,291,48],[506,302,48],[502,313,48],[497,324,48],[487,336,29]]],
 ['a37',1442165637,9,[[481,347,29],[483,361,49],[481,373,49],[479,385,49],[477,397,49],[472,415,30]]],
 ['a37',1442165636,78,[[166,583,30],[186,580,55],[198,578,55],[209,576,55],[221,573,55],[233,566,30]]],
 ['a37',1502000595,99,[[252,564,30],[264,569,54],[276,571,54],[287,573,54],[299,575,54],[318,570,30]]]
]
function local(site,a,b){
 const [x,y,s=5.75]=centres[site]
 return [x+(a-500)*756/(1000*s),y+(b-323)*488/(646*s)]
}
function rect([a,b],angle,w,h){
 const u=Math.cos(angle),v=Math.sin(angle)
 return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([p,q])=>[a+p*u-q*v,b+p*v+q*u])
}
export const traverseesMaine=releves.map(([site,id,degres,lignes])=>{
 const centresBandes=lignes.map(([a,b])=>local(site,a,b))
 const stripes=lignes.map(([,,l,d=degres],i)=>{
  const w=l*.378/(centres[site][2]||5.75),h=(site===17||id==='poste')?.17:.235
  return rect(centresBandes[i],d*Math.PI/180,w,h)
 })
 return {site,id,stripes,xy:[centresBandes[0],centresBandes.at(-1)],type:'crosswalk'}
})
export const remplaces=new Set(traverseesMaine.map(q=>String(q.id)))

// Contours de séparateurs peints et barrettes de priorité de la place
// Rivière. Le sommet est au croisement des deux branches des traits blancs.
// Les tracés ouverts évitent de remplir l’intérieur de l’îlot.
function trait(site,id,largeur,points){
 const xy=points.map(([x,y])=>local(site,x,y))
 const stripes=xy.slice(1).map(([x,y],i)=>{
  const [u,v]=xy[i]
  return rect([(x+u)/2,(y+v)/2],Math.atan2(y-v,x-u),Math.hypot(x-u,y-v)/2+.04,largeur/2)
 })
 return {site,id,xy,stripes,type:'hatch'}
}
function priorite(site,id,points){
 const xy=points.map(([x,y])=>local(site,x,y))
 const [x,y]=xy[0],[u,v]=xy.at(-1),angle=Math.atan2(v-y,u-x)
 return {site,id,xy,type:'yield',stripes:xy.map(p=>rect(p,angle,.235,.235))}
}
const contour=(id,points)=>trait('a34',id,.18,points)
export const separationsMaine=[
 contour('riviere-nord',[[385,15],[386,50],[414,36],[390,13]]),
 contour('riviere-est',[[646,154],[650,185],[674,178],[706,170],[646,154]]),
 contour('riviere-sud',[[526,363],[554,353],[568,426],[541,385],[526,363]]),
 contour('riviere-ouest',[[308,280],[320,264],[341,300],[382,335]]),
 trait('a34','est-chevron',.43,[[646,154],[673,178]]),
 trait('a34','sud-chevron',.43,[[542,385],[554,353]])
]
// Seulement les pavés de priorité lisibles sur l’orthophoto.
export const prioritesMaine=[
 priorite('a21','nazareth-nord',[[497,63],[507,62],[517,61]]),
 priorite('a21','nazareth-ouest',[[384,181],[382,190]]),
 priorite('a21','nazareth-est',[[644,106],[651,113]]),
 priorite('a21','nazareth-sud',[[499,358],[510,360],[519,361]]),
 priorite('a34','place-nord',[[352,79],[358,72],[366,65],[373,59],[380,53]]),
 priorite('a34','place-est',[[629,111],[634,119],[638,129],[642,138],[645,148]]),
 priorite('a34','place-sud',[[561,350],[569,345],[577,340],[585,334],[593,328],[599,322]])
]
export const passagesMaine=[...traverseesMaine,...separationsMaine,...prioritesMaine]
