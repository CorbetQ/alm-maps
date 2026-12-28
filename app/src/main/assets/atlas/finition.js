// Deux bandes de 512 Kio. Aucune croissance de mémoire avec le zoom.
const bloc=131072
let moteur,a,b,d,adresse,indices,sommets,resultat,coefficients,altitudes,fragments
export async function preparerFinition(bytes){
 try{
  if(!bytes)bytes=await (await fetch(new URL('./finition.wasm',import.meta.url))).arrayBuffer()
  const {instance}=await WebAssembly.instantiate(bytes)
  const e=instance.exports,mem=e.memory.buffer
  if(mem.byteLength!==1114112||typeof e.propager!=='function'||typeof e.profondeur!=='function')return false
  adresse=e.__heap_base.value
  a=new Float32Array(mem,adresse,bloc)
  b=new Float32Array(mem,adresse+4*bloc,bloc)
  d=new Int16Array(mem,b.byteOffset,bloc)
  // Les toits sont évalués entre deux balayages. Les mêmes 1 024 Kio
  // accueillent les indices (64), sommets (192) et résultats (768).
  indices=new Uint16Array(mem,adresse,32768)
  sommets=new Float64Array(mem,adresse+65536,24576)
  resultat=new Float32Array(mem,adresse+262144,196608)
  coefficients=new Float64Array(mem,resultat.byteOffset,768)
  // Après les 96 Kio de normales, deux plages de 57 344 fragments.
  altitudes=new Float64Array(mem,resultat.byteOffset+98304,57344)
  fragments=new Uint32Array(mem,altitudes.byteOffset+altitudes.byteLength,57344)
  moteur=e
  return true
 }catch{return false}
}
if(typeof document!=='undefined')preparerFinition()
export function ombresRapides(shad,z,w,t,drop){
 if(!moteur||!Number.isInteger(w)||!Number.isInteger(t)||w<1||w>8192||w*t!==shad.length||z.length!==shad.length)return false
 const pas=(Math.floor(bloc/w)-1)*w
 for(let k=0;k<shad.length;k+=pas){
  const n=Math.min(pas,shad.length-k)
  a.set(shad.subarray(k?k-w:0,k+n),k?0:w)
  b.set(z.subarray(k,k+n))
  moteur.propager(adresse+w*4,b.byteOffset,w,n/w,k===0,drop)
  shad.set(a.subarray(w,n+w),k)
 }
 return true
}
export function profondeurRapide(front,depth,t){
 if(!moteur||!Number.isInteger(t)||t<1||t>65536||front.length!==depth.length)return false
 for(let k=0;k<front.length;k+=bloc){
  const n=Math.min(bloc,front.length-k)
  a.set(front.subarray(k,k+n))
  moteur.profondeur(adresse,d.byteOffset,n,t)
  depth.set(d.subarray(0,n),k)
 }
 return true
}

// Tous les appels sont synchrones. Aucun tableau de la mémoire partagée
// ne s'échappe dans le cache d'un bâtiment ou d'une trame ultérieure.
const formes=[null,'flat','u','v','hip']
function saisir(v,q){
 if(!moteur?.toitProfil||!(q instanceof Uint16Array)||q.length>indices.length||q.length%3||
    !ArrayBuffer.isView(v)||v.length>sommets.length||v.length%3)return false
 indices.set(q)
 sommets.set(v)
 return true
}
export function profilRapide(f,mesh){
 const {v,q}=mesh
 if(q.length>19660||!saisir(v,q))return
 const {a,b,l,r,t,d}=f.shape
 const kind=moteur.toitProfil(sommets.byteOffset,adresse,v.length/3,q.length,resultat.byteOffset,
   a,b,l,r,t,d,mesh.floor??f.p.a??0,f.p.h,mesh.peak,!!mesh.recale)
 // null maintient le maillage irrégulier. undefined demande le calcul JS.
 if(kind<0)return
 return kind?{kind:formes[kind],eave:coefficients[0],slope:coefficients[1],
              rise:coefficients[2],error:coefficients[3]}:null
}
export function lisserRapide(mesh){
 const {v,q}=mesh
 if(!saisir(v,q))return null
 const n=v.length/3
 if(!moteur.toitLisser(sommets.byteOffset,adresse,n,q.length,resultat.byteOffset,!!mesh.recale))return null
 return resultat.slice(0,n)
}
export function lumiereRapide(v,q,s){
 if(!saisir(v,q))return null
 if(!moteur.toitLumiere(sommets.byteOffset,adresse,v.length/3,q.length,resultat.byteOffset,s))return null
 return resultat.slice(0,v.length)
}

// L'anneau est fermé. Le résultat est indépendant du tampon de calcul pour
// que les sommets et les faîtages survivent aux changements de caméra.
export function decoupeRapide(line,shape,fit){
 const n=line.length-1
 if(!moteur?.toitDecouper||n<3||n>250)return
 for(let i=0;i<=n;i++){
  sommets[2*i]=line[i].x
  sommets[2*i+1]=line[i].y
 }
 const {a,b,l,r,t,d}=shape
 const ok=moteur.toitDecouper(sommets.byteOffset,n,formes.indexOf(fit.kind),a,b,l,r,t,d,
    fit.eave,fit.slope,resultat.byteOffset,adresse)
 if(ok<0)return
 if(!ok)return null
 const ridges=[]
 for(let i=0;i<indices[2];i++)ridges.push([indices[3075+2*i],indices[3076+2*i]])
 return {v:coefficients.slice(0,indices[0]),q:indices.slice(3,3+indices[1]),shape,fit,ridges}
}

// Fusion dans l'ordre des faces. Le Z de comparaison est un double, la
// hauteur retenue est arrondie en float32 uniquement après le test de vue.
// Ni copie de toute la grille par bâtiment, ni modification en cas de repli.
export function batiRapide(view,mesh,adjusted,shift,extra,code,smooth,hall){
 if(!moteur?.rasterBati||!saisir(mesh.v,mesh.q))return false
 const {W,T,s,sca,ssa,sx,sy,cut}=view
 if(adjusted){
  if(adjusted.length*3!==mesh.v.length)return false
  resultat.set(adjusted)
 }
 // Toutes les tranches sont consommées avant de laisser le tampon au
 // prochain bâtiment. Un lot plein ne signale pas forcément une reprise.
 for(let suite=0;;suite=1){
  const n=moteur.rasterBati(sommets.byteOffset,adresse,mesh.v.length/3,mesh.q.length,
   resultat.byteOffset,altitudes.byteOffset,fragments.byteOffset,
   (adjusted?1:0)|(smooth?2:0),sca,ssa,sx,sy,shift,extra,s,W,T,cut||0,suite)
  if(n<=fragments.length)return fusion(view,n,code,hall)
  fusion(view,fragments.length,code,hall)
 }
}
function fusion({Z,id,shade},n,code,hall){
 if(n<0)return false
 for(let j=0;j<n;j++){
  const p=fragments[j],k=p&0xffffff,z=altitudes[j]
  if(z>Z[k]||hall&&!id[k]){
   Z[k]=z;id[k]=code;shade[k]=p>>>24
  }
 }
 return true
}

export function empriseRapide(view,lines,sh,fit,hip,code,eaves){
 if(!moteur?.rasterEmprise||lines.length>256)return false
 let p=0
 for(let i=0;i<lines.length;i++){
  const ring=lines[i]
  if(p+ring.length>2048)return false
  for(let j=0;j<ring.length;j++,p++){
   sommets[p*2]=ring[j].x
   sommets[p*2+1]=ring[j].y
  }
  indices[i]=p
 }
 const {W,T,sca,ssa,sx,sy,ca,sa,da,db}=view
 const kind=!hip?0:fit?formes.indexOf(fit.kind):1
 for(let suite=0;;suite=1){
  const n=moteur.rasterEmprise(sommets.byteOffset,adresse,lines.length,resultat.byteOffset,
   altitudes.byteOffset,fragments.byteOffset,W,T,sca,ssa,sx,sy,ca,sa,da,db,eaves,kind,
   sh.a,sh.b,sh.l,sh.r,sh.t,sh.d,fit?fit.slope:sh.slope,sh.cap,suite)
  if(n<=fragments.length)return fusion(view,n,code,false)
  fusion(view,fragments.length,code,false)
 }
}
