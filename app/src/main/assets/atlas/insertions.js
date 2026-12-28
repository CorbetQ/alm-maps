// Raccord à trois files du nord d’Angers. D’après BD ORTHO, les deux
// branches sont côte à côte bien avant le nœud routable. Une même coupe
// métrique fournit les points au débouché et les tangentes de chaque voie.
const profils=new Map([[772907705,[-1.85,7.67]],[23578173,[3.64,3.98]],[533262561,[0,11.37]]])
const courbe=u=>-2281.96-.284*u+.00198*u*u
const lisse=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function insertionMaine(r,line){
 const profil=profils.get(r.id)
 if(!profil)return line
 const [ecart,w]=profil
 return line.map(q=>{
  const u=q.x-933.18
  const p=lisse((u+54)/27)*lisse((65-u)/34)
  if(!p||q.y>-2240)return q
  const pente=-.284+.00396*u,h=Math.hypot(1,pente)
  const nx=-pente/h,ny=1/h
  const x=q.x+nx*ecart,y=courbe(u)+ny*ecart
  const a=q.nx*(1-p)+p*nx,b=q.ny*(1-p)+p*ny,n=Math.hypot(a,b)||1
  return {...q,x:q.x+(x-q.x)*p,y:q.y+(y-q.y)*p,nx:a/n,ny:b/n,w:q.w+(w-q.w)*p,insertion:true}
 })
}
