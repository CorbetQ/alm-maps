// Les empreintes et les deux pans de chaque travée sont pré-calculés en cm.
// Voir versions/controles/Epoques/Disparus.md pour les comparaisons par site.
import {lots} from './disparus-lots.js'
import {color} from './formes.js'

const materiaux={
 logis:[0xe6cfac,0x495d74],annexe:[0xd0b491,0x5b6374],
 barre:[0xe7dabe,0x536171],plat:[0xc0c0ab,0x8195a3],
 zinc:[0xceccba,0x86919a],rouille:[0xcbad8d,0xb36a4c],
 serre:[0x829695,0xa9d0d5],nef:[0xcac6b9,0x82949d],
 cuve:[0xf6f1dc,0xf6f0dc],bassin:[0xa0aaa6,0x365966]
}
const metre=pt=>pt.map(n=>n*.01)
const retraits=new Map()
for(const site of lots)for(const id of site.masque){
 if(!retraits.has(id))retraits.set(id,[])
 retraits.get(id).push(site)
}
export function recouvert(id,an){
 return retraits.get(id)?.some(s=>s.debut<=an&&an<s.fin)??false
}

function facade(g,A,B,h,type){
 const dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)
 if(l<1.6)return
 const angle=Math.atan2(dy,dx)
 const plaque=(u,z,w,t,k,d=.055)=>g.plaque(A[0]+u*dx+d*dy/l,A[1]+u*dy-d*dx/l,z,angle,w,t,k)
 if(type==='cuve'||type==='bassin'){
  plaque(.5,h-.24,l+.02,.21,0x899496)
  if(type==='cuve'){
   plaque(.5,h*.39,l+.02,.16,0xc0c6be)
   plaque(.5,.2,l+.02,.33,0x727d7b)
  }
  return
 }
 if(type==='serre'){
  for(let i=1;i<l/2;i++)plaque(2*i/l,.01,.067,h,0x738685)
  return
 }
 const habitat=type==='logis'||type==='barre'||type==='annexe'
 const nombre=Math.max(1,Math.round(l/(habitat?3.15:5.7)))
 const largeur=l/nombre
 if(habitat){
  plaque(.5,h-.32,l,.23,0xffebcc)
  const etages=Math.max(1,Math.round(h/3.03))
  for(let j=0;j<nombre;j++)for(let v=0;v<etages;v++){
   const u=(j+.5)/nombre,z=h/etages*v,porte=!v&&j===0
   const w=Math.min(1.48,largeur*.6),t=Math.min(1.75,h/etages-1.08)
   if(porte)plaque(u,-.28,w,2.52,0x5e4435)
   else{
    plaque(u,z+.71,w,t,0x344c5c)
    if(g.detail===2){
     plaque(u,z+.58,w+.21,.16,0xffebcc,.095)
     plaque(u,z+.71,.085,t,0xd3c5a9,.09)
    }
   }
  }
 }else{
  plaque(.5,.05,l,.57,0x838579)
  for(let j=0;j<nombre;j++){
   const u=(j+.5)/nombre
   if(j===0&&largeur>3.1)
    plaque(u,-.35,Math.min(4,largeur*.76),Math.min(4.5,h-.36),0x445861,.095)
   else plaque(u,h*.6,largeur*.79,Math.min(.95,h*.23),0x506c75)
   if(g.detail===2)plaque(j/nombre,0,.13,h,0xefe9d2,.085)
  }
 }
}

function construire(site,murs,g){
 const {z,p,detail}=g,{type,h}=site
 const [mur,couverture]=materiaux[type]
 g.socle(murs)
 if(!z.level)return
 const geo=murs.map(([u,v,t])=>p(u,v,t))
 for(let i=0;i<geo.length;i++){
  const j=(i+1)%geo.length,A=geo[i],B=geo[j]
  const angle=Math.atan2(B[1]-A[1],B[0]-A[0])
  z.quad(p(murs[i][0],murs[i][1],-3),p(murs[j][0],murs[j][1],-3),B,A,
   color(mur,.9+.14*Math.sin(angle-.68)))
  if(detail)facade(g,murs[i],murs[j],h,type)
 }
 const reflets=type==='serre'?[.81,.87,.96,1.08,1.14,1.11,1.02,.92]:[.86,1.1]
 const sommet=([x,y,t])=>p(x*.01,y*.01,t*.01)
 for(const [i,a,b,c] of site.toit){
  z.tri(sommet(a),sommet(b),sommet(c),color(couverture,reflets[i%reflets.length]))
 }
 if(detail===2&&(type==='serre'||type==='nef')){
  // Souligner les faîtages réellement découpés, y compris sur les ailes en L.
  for(const [,a,b,c] of site.toit){
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
    if(u[1]===v[1]&&u[0]<v[0]&&u[2]>.99*h*100)
     z.bar(sommet(u),sommet(v),.064,0xe6ede4,4)
   }
  }
 }
}

export function disparus(plan){
 return lots.map(site=>{
  const murs=site.murs.map(metre)
  const w=Math.max(...murs.map(p=>Math.abs(p[0])))*2
  const d=Math.max(...murs.map(p=>Math.abs(p[1])))*2
  const {id,a,debut,fin}=site
  return {id,a,debut,fin,xy:plan(site.centre),r:Math.ceil(.5*Math.hypot(w,d))+1,
   empreintes:[[0,0,w,d]],dessiner:g=>construire(site,murs,g)}
 })
}

// Dates fiscales de travaux postérieurs sur les églises déjà en place.
// Indices et contrôle des emprises dans versions/controles/Epoques/Bourgs1925.md.
const attestes1925=new Set([44502822,44502823,44502827,44502821,44804215,44927800,44646030,44139947,44499817,21319967,44186976,44649195,44599224,44384214,44604258,44620689,44501526,44317516,
 // Beaucouzé, aile et annexes au sud de Saint-Gilles, maison en retour.
 44502824,44502825,44502826,44502677,
 // Mûrs-Érigné, groupe à cour contre Saint-Pierre et petit corps à l'ouest.
 12252289,44621033,
 // Soulaines-sur-Aubance, dépendances au nord-ouest du sanctuaire.
 44317411,44317489,44317490,44317443,
 // Trélazé, couverture en équerre et annexe à l'ouest de l'église.
 44649138,44649250])
export function bati1925(id){
 return attestes1925.has(id)?true:undefined
}
export {bourgs1925} from './bourgs-1925.js'
