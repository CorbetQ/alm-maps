// Rue du Mail, Angers. Les mesures de rue sont des comptages, les longueurs
// viennent de l'emprise. Les pans ne correspondent pas tous à une adresse.
// Voir docs/mail/travees.md pour les vues et incertitudes.
import {color} from './formes.js'

// Longueur attendue, nombre de baies, nombre d'arcs, balcon filant, bois du RDC.
const pans={
 44279340:{0:[19.18,7,4,false,0xa7a7aa]},
 44279345:{4:[5.74,1,1,false]},
 44279355:{5:[11.16,2,2,false],6:[5.72,1,1,false]},
 44279601:{0:[8.89,2,2,true,0x5069b5]},
 44279603:{0:[13.46,3,3,true,0x9ca08b]},
 44279606:{3:[5.30,1,1,true,0x6a6760]},
 44279620:{1:[9.02,2,2,true,0x54514d]}
}
const profils=new WeakMap()
function fiche(id,pan,len){
 const valeurs=pans[id]?.[pan]
 if(valeurs&&Math.abs(valeurs[0]-len)<.12)return valeurs
}

export function facadeMesuree(id,pan,kit,len){
 if(!kit)return kit
 const v=fiche(id,pan,len)
 if(!v)return kit
 const saved=profils.get(v)
 if(saved?.source===kit)return saved.result
 const result={...kit,pas:v[0]/v[1],balcons:false,lucarnes:false,bandeaux:false,boisMail:v[4]}
 profils.set(v,{source:kit,result})
 return result
}

// Une seule ligne de balcon au-dessus du rang d'arcs. À l'opposé une
// simple corniche distingue la partie haute, sans balcons superposés.
export function arcadeMail(z,id,pan,A,u,v,len,base,top,levels){
 const obs=fiche(id,pan,len)
 if(!obs||levels<2||top-base<4.8)return
 const [,n,arcs,fer]=obs
 const dy=(top-base)/levels
 const angle=Math.atan2(v,u)
 const P=(d,r,h)=>[A[0]+u*d+v*r,A[1]+v*d-u*r,h]
 const box=(d,r,h,w,ep,H,k)=>z.box(...P(d,r,h),w,ep,H,k,angle)
 const proche=z.aerial?z.m.s>=6:z.close(A[0]+u*len/2,A[1]+v*len/2,36)
 const pan4=(a,b,c,d,k)=>{z.tri(a,b,c,k);z.tri(c,d,a,k)}
 const egout=base+2*dy
 // Rester sous le seuil de lumière émissive de la projection de nuit.
 const pierre=0xefe2c4,fonce=color(0x9c8668),clair=color(0xf4e7cd)
 const acier=0x354452
 const sommet=egout-.31
 const arrivee=sommet-Math.min(.49,dy*.15)
 // Sur le n° 29, trois paires et une travée simple se partagent
 // quatre couronnements. Partir de l'extrémité côté n° 31.
 const limite=j=>id===44279340?len*[0,2,4,5,7][j]/n:len*j/arcs
 for(let j=0;j<arcs;j++){
  const x0=limite(j),x1=limite(j+1),largeur=x1-x0
  const sections=proche?10:6
  const coord=(i,r,h)=>{
   const t=i/sections
   return P(x0+t*largeur,r,arrivee+(sommet-arrivee)*4*t*(1-t)+h)
  }
  for(let i=0;i<sections;i++){
   const a=coord(i,.184,0),b=coord(i+1,.184,0)
   pan4(a,b,coord(i+1,.184,.131),coord(i,.184,.131),clair)
   pan4(coord(i,0,0),coord(i+1,0,0),b,a,fonce)
   if(proche)pan4(coord(i,.184,.131),coord(i+1,.184,.131),coord(i+1,0,.131),coord(i,0,.131),clair)
  }
  for(const s of [-1,1]){
   const d=s<0?x0+.10:x1-.10
   box(d,.052,base+dy,.187,.134,arrivee-.055-base-dy,pierre)
   box(d,.097,arrivee-.065,.249,.211,.12,0xe5d0ac)
  }
 }
 if(id===44279601){
  // La devanture bleue continue d'un bout à l'autre de la façade,
  // au-dessus de la porte et de la baie. Pas de texte reconstitué.
  const k=obs[4]
  box(len*.5,.087,base+.862*dy,len-.03,.204,.128*dy,k)
  box(len*.5,.18,base+.855*dy,len-.03,.085,.057,0x334987)
 }
 if(!fer||levels<3)return
 box(len*.5,.295,egout-.139,len,.66,.146,pierre)
 box(len*.5,.595,egout-.024,len,.058,.068,acier)
 box(len*.5,.595,egout+.856,len,.058,.066,acier)
 const nombre=Math.ceil(len/1.26),pas=len/nombre
 for(let i=0;i<=nombre;i++){
  const d=i*pas
  box(d,.595,egout+.033,.043,.05,.844,acier)
  if(i===nombre||!proche)continue
  for(const s of [0,1]){
   const a=egout+.055+s*.751,b=egout+.806-s*.751
   pan4(P(d,.59,a),P(d+pas,.59,b),P(d+pas,.59,b+.044),P(d,.59,a+.044),color(0x4c5560))
  }
 }
 if(proche){
  const n=Math.round(len/.62)
  for(let i=0;i<n;i++)box((i+.5)*len/n,.215,egout-.367,.122,.465,.235,0xe5d3b3)
 }
}
