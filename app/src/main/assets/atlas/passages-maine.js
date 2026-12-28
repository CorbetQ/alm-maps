// Orthophotographies IGN, Licence Ouverte 2.0. Cadrages de docs/maine/cadrages.csv
// à 1000 × 646 px. Un centre et une longueur en pixels par bande discernable,
// sans extrapolation des intervalles dans l’ombre ou sous les véhicules.
const centres={7:[1735.23,-6774.97],14:[2017.95,4399.55],16:[-14366.99,-6116.17],17:[-212.86,5229.55],21:[17743.97,6803.28]}
const releves=[
 [7,'bleuets',-51,[[722,582,6],[728,586,10],[735,590,16],[741,594,23],[747,600,23],[752,606,23],[757,612,23],[762,618,23],[768,624,22]]],
 [14,6853831860,-14,[[537,297,23],[539,305,21],[542,312,21],[544,320,21],[545,327,22],[546,335,15],[547,343,13]]],
 [14,6853831861,-14,[[456,317,10],[452,325,23],[453,332,24],[455,340,25],[457,347,26],[459,355,25]]],
 [16,'poste',15,[[405,263,10],[404,268,10],[402,274,10],[401,280,10],[399,285,10],[397,291,10],[396,296,10]]],
 [16,7282935327,-22,[[395,371,22],[399,382,22],[402,390,22]]],
 [17,1495638630,15,[[406,288,11],[404,293,11],[403,299,11],[401,304,11],[400,309,11],[398,315,11],[397,320,11]]],
 [17,'eglise',-80,[[788,459,12],[793,460,12],[798,461,12],[804,462,12],[810,463,12],[815,464,12],[820,465,12]]],
 [21,7212586136,19,[[626,355,21],[622,361,20],[620,368,20],[619,376,21],[617,384,21]]]
]
export const passagesMaine=releves.map(([site,id,degres,lignes])=>{
 const [x,y]=centres[site],angle=degres*Math.PI/180,u=Math.cos(angle),v=Math.sin(angle)
 const centresBandes=lignes.map(([a,b])=>[x+(a-500)*756/5750,y+(b-323)*488/(646*5.75)])
 const stripes=lignes.map(([,,l],i)=>{
  const [a,b]=centresBandes[i],w=l*.06574,h=site===17||id==='poste'?.17:.235
  return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([p,q])=>[a+p*u-q*v,b+p*v+q*u])
 })
 return {site,id,stripes,xy:[centresBandes[0],centresBandes.at(-1)],type:'crosswalk'}
})
export const remplaces=new Set(passagesMaine.map(q=>String(q.id)))
