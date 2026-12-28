// Rue des Bleuets à Écouflant. Cadrage IGN c07 de docs/maine/cadrages.csv.
// Points relevés dans l'image 1 000 × 646. La limite sud de la cellule
// de chaussée reste inchangée pour garder le raccord à la rue voisine.
const repere=([u,v])=>[1735.23+(u-500)*.131476,-6774.97+(v-323)*.131476]
const [X,Y]=repere([397,303])
const rayon=1.28
const cercle=Array.from({length:24},(_,i)=>[X+rayon*Math.cos(i*Math.PI/12),Y-rayon*Math.sin(i*Math.PI/12)])
const bounds=[X-rayon,Y-rayon,X+rayon,Y+rayon]
const fosse={id:'bleuets-fosse',uid:70000001,kind:'plaza',type:'planter',bed:'grass',material:'grass',xy:cercle,bounds}
const arbre={id:'bleuets-2',uid:70000002,kind:'detail',type:'tree',xy:[[X,Y]],h:7,bounds}
const cache=new WeakMap()
function emprise(r){
 if(!cache.has(r)){
  const nord=[[280,212],[293,232],[298,238],[305,238],[313,235],[434,175],[440,175],[446,181],[524,300],[550,338],[578,379]]
  const sud=[[541,392],[528,378],[516,371],[503,369],[492,373],[406,422],[392,424],[381,419],[367,401],[302,297],[277,256]]
  const xy=[...r.xy.slice(0,8),...nord.map(repere),...r.xy.slice(22,24),...sud.map(repere),...r.xy.slice(42)]
  cache.set(r,{...r,xy,holes:[cercle]})
 }
 return cache.get(r)
}
export function placetteBleuets(r,f,F,arbres){
 f.surfaces.push(emprise(r))
 f.plazas.push(fosse)
 if(!arbres)return
 if(F)(F.tree??=[]).push({X,Y,id:70000002})
 else f.extra.push(arbre)
}
