// Géométrie illustrée en mètres. L'écartement se mesure entre faces internes.
// Les traits sombres débordent à petite échelle pour rester lisibles.
export const profil=Object.freeze({ecartement:1.435,axe:.754,tete:.073,gorge:.04,creux:.6975,central:.246})
export const lacPas=6
export const apsPont=r=>r.rail==='tram'&&(Number(r.id)===692845111||Number(r.id)===692845115)
// Joint bissecteur. Chaque sommet est partagé par les deux segments voisins.
export function files(line,rails,gorges){
 let first=true
 for(const d of [profil.axe,-profil.axe,profil.creux,-profil.creux]){
  const path=Math.abs(d)===profil.axe?rails:gorges
  first=true
  let u,v
  for(let i=0;i<line.length;i++){
   const [x,y]=line[i],b=line[i+1]
   let dx=u,dy=v
   if(b){
    const l=Math.hypot(b[0]-x,b[1]-y)
    if(l<1e-6)continue
    dx=(b[0]-x)/l;dy=(b[1]-y)/l
   }
   if(dx==null)continue
   const D=d/Math.max(.7,1+dx*(u??dx)+dy*(v??dy))
   const a=x-D*(dy+(v??dy)),b0=y+D*(dx+(u??dx))
   if(first)path.moveTo(a,b0);else path.lineTo(a,b0)
   first=false;u=dx;v=dy
  }
 }
}
