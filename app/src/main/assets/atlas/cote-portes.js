import {network} from './quais-irigo.js'
const stops=new Map(network.map(s=>[s.c,s]))
function bord(d,x,n){
 if(!d.edges)return n*d.w/2
 const i=n<0?1:2
 for(let j=1;j<d.edges.length;j++){
  const a=d.edges[j-1],b=d.edges[j]
  if(x<=b[0])return a[i]+(b[i]-a[i])*Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])))
 }
 return d.edges.at(-1)[i]
}
// Repère est-sud. +1 à droite du sens de marche, -1 à gauche.
// Une correspondance ambiguë, une manœuvre ou un mouvement éteint le liseré.
export function cotePortes(t){
 if(t.status!=='stop'||t.speed!==0||typeof t.platform!=='string')return 0
 const st=stops.get(t.platform.slice(1))
 if(!st)return 0
 let result=0
 for(const d of st.d){
  const co=Math.cos(d.a),si=Math.sin(d.a),dx=t.x-d.x,dy=t.y-d.y
  const x=dx*co+dy*si,y=dy*co-dx*si
  const sense=Math.cos(t.angle-d.a)
  if(Math.abs(x)>d.l/2||!(Math.abs(sense)>.85))continue
  for(const n of d.n?[-d.n]:[-1,1]){
   if(!(Math.abs(n*(y-bord(d,x,n))-1.34)<.2))continue
   const side=-n*Math.sign(sense)
   if(result&&side!==result)return 0
   result=side
  }
 }
 return result
}
