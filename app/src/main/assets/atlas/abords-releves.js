// Emprises boisées de l’état récent, relevées sur les vignettes BD ORTHO
// des fiches 115, 177, 181, 221 et 224. Les centres des houppiers sont
// indicatifs. Les alignements laissent les allées et les belvédères libres.
function bosquet(cle,x,y,lignes){
 const trees=[]
 let l=Infinity,r=-l,t=l,b=-l
 for(const [x0,y0,x1,y1,n,d]of lignes)for(let i=0;i<n;i++){
  const a=i/Math.max(1,n-1),k=trees.length
  const u=x+x0+a*(x1-x0)+d*.18*Math.sin(k*14.9)
  const v=y+y0+a*(y1-y0)+d*.22*Math.cos(k*10.94)
  const rayon=d*(.87+.16*Math.cos(k*1.78))
  trees.push([u,v,rayon*(2.15+.37*Math.sin(k)),rayon])
  l=Math.min(l,u-rayon);r=Math.max(r,u+rayon);t=Math.min(t,v-rayon);b=Math.max(b,v+rayon)
 }
 return ['releve-'+cle,[l,t,r,b],[],[],trees]
}
export const bosquets=[
 bosquet('cesée',12102.42,-11032.37,[
  // La pointe boisée suit la patte d'oie, le dolmen est sur la lisière.
  [8,-29,42,33,8,5],[9,-44,50,24,9,5.6],[11,-58,54,9,9,5.1],
  [-25,-72,9,-35,7,5.8],[-29,-82,11,-46,7,5.9],[-21,-90,22,-54,8,6],
  [21,-65,63,0,9,5.6],[17,-84,73,-15,11,5.7],[29,-90,87,-42,10,5.9],
  [4,7,22,32,4,4.6],[-8,-5,-13,5,3,3.8]
 ]),
 bosquet('roche',812.92,7400.29,[
  [-132,-47,-70,-41,8,5.4],[-126,-39,-69,-33,8,5.3],[-59,-43,35,-39,12,5.5],
  [-63,-33,34,-30,13,5.1],[-69,-23,-10,-15,8,5.4],
  [17,-17,69,-4,8,5.4],[37,-29,96,-18,8,5.7],[45,-43,108,-34,8,5.7]
 ]),
 bosquet('muffat',-4654.92,-7318.16,[
  [-25,-47,-28,43,12,4.9],[-19,-26,-20,32,9,4.2],[32,-64,15,66,16,5.5],
  [45,-59,28,69,14,5.8],[54,-49,48,74,13,5.7],[-26,62,7,76,6,4.3]
 ]),
 bosquet('baleine',5223.58,-364.81,[
  [-19,27,-37,55,6,4.6],[-57,48,-91,30,7,4.2],[-84,-2,-56,-19,5,4.4],
  [32,-7,42,30,6,4.1]
 ]),
 bosquet('blanchoin',498.6,2716.12,[
  [-72,67,-13,51,8,3.9],[-3,49,61,33,9,3.6],[62,21,49,-37,8,4.2]
 ])
]
