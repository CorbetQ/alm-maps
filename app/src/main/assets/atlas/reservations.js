const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
// Recherche métrique par grille de 7 m, partagée par les voies rapides et urbaines.
export function measured(items){
 const index=new Map()
 for(const r of items){
  const [l,t,w,h]=r.bounds||[
   Math.min(...r.xy.map(a=>a[0])),Math.min(...r.xy.map(a=>a[1])),
   Math.max(...r.xy.map(a=>a[0])),Math.max(...r.xy.map(a=>a[1]))]
  for(let i=Math.floor(l/7);i<=Math.floor(w/7);i++)for(let j=Math.floor(t/7);j<=Math.floor(h/7);j++){
   const k=i*100000+j
   if(!index.has(k))index.set(k,[])
   index.get(k).push(r)
  }
 }
 return (x,y,d,kind)=>{
  for(let i=Math.floor((x-d)/7);i<=Math.floor((x+d)/7);i++)for(let j=Math.floor((y-d)/7);j<=Math.floor((y+d)/7);j++){
   const items=index.get(i*100000+j)
   if(!items)continue
   for(const r of items){
    if(kind&&kind!=='any'&&!kind.has(r.type))continue
    for(let n=1;n<r.xy.length;n++){
     const [a,b]=r.xy[n-1],dx=r.xy[n][0]-a,dy=r.xy[n][1]-b
     const f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1)
     if((a+dx*f-x)**2+(b+dy*f-y)**2<d*d)return true
    }
   }
  }
  return false
 }
}

// Les tirets photographiés réservent leur intervalle, y compris le vide entre
// deux tirets. Une seule marque ne suffit pas pour bloquer tout un tronçon.
export function reserver(ranges,last,d,garde,intervalle){
 if(last&&d-garde<=last[1]+intervalle){last[1]=Math.max(last[1],d+garde);return last}
 const pair=[d-garde,d+garde]
 ranges.push(pair)
 return pair
}
