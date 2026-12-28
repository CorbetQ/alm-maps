// Grille dans le repère des relevés (décimètres). Les tableaux d'arbres
// sont immuables et partagés par les scènes. Une grille par tableau et par
// thread, collectée avec lui. Les indices préservent l'ordre des occultations.
const grilles=new WeakMap()
const pas=1280
const cle=(x,y)=>x*65536+y
export function arbresProches(arbres,x,y,dx,dy=dx){
 if(!arbres?.length)return []
 const L=(x-dx)*10,T=(y-dy)*10,R=(x+dx)*10,B=(y+dy)*10
 const l=Math.floor((L-.001)/pas),t=Math.floor((T-.001)/pas)
 const r=Math.floor((R+.001)/pas),b=Math.floor((B+.001)/pas)
 const dans=(a)=>a[0]>=L-.001&&a[0]<=R+.001&&a[1]>=T-.001&&a[1]<=B+.001
 // En vue d'ensemble, un parcours linéaire évite le coût d'un tri massif.
 if(arbres.length<100||(r-l+1)*(b-t+1)>64)return arbres.filter(dans)
 let cases=grilles.get(arbres)
 if(!cases){
  cases=new Map()
  for(let i=0;i<arbres.length;i++){
   const a=arbres[i],k=cle(Math.floor(a[0]/pas),Math.floor(a[1]/pas))
   if(!cases.has(k))cases.set(k,[])
   cases.get(k).push(i)
  }
  grilles.set(arbres,cases)
 }
 const indices=[]
 for(let i=l;i<=r;i++)for(let j=t;j<=b;j++){
  const liste=cases.get(cle(i,j))
  if(liste)for(const id of liste)if(dans(arbres[id]))indices.push(id)
 }
 return indices.sort((a,b)=>a-b).map(i=>arbres[i])
}
