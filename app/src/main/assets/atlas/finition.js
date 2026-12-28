// Deux bandes de 512 Kio. Aucune croissance de mémoire avec le zoom.
const bloc=131072
let moteur,a,b,d,adresse,indices,sommets,resultat,coefficients,altitudes,fragments
let dalle,sourceMns,pointe,ids,bords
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
  // Pour une emprise, les 2 048 points occupent les premiers 32 Kio de
  // sommets. Le reste accueille 81 920 mesures en décimètres. Les arêtes
  // et intersections occupent les 80 premiers Kio des normales.
  dalle=new Int16Array(mem,sommets.byteOffset+32768,81920)
  pointe=new Float64Array(mem,resultat.byteOffset+81920,1)
  ids=new Uint32Array(mem,adresse,bloc)
  bords=new Uint32Array(mem,b.byteOffset,bloc)
  sourceMns=null
  moteur=e
  return true
 }catch{return false}
}
if(typeof document!=='undefined')preparerFinition()
export function ombresRapides(shad,z,w,t,drop){
 if(!moteur||!Number.isInteger(w)||!Number.isInteger(t)||w<1||w>8192||w*t!==shad.length||z.length!==shad.length)return false
 sourceMns=null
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
 sourceMns=null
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
 if(v.length>4096)sourceMns=null
 indices.set(q)
 sommets.set(v)
 return true
}
export function profilRapide(f,mesh){
 const {v,q}=mesh
 if(!saisir(v,q))return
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

// Une dalle est publiée entièrement et reste immuable. Invalider le cache
// quand une autre passe réutilise cette zone, même au sein d'une image.
function chargerMns(g){
 if(!moteur?.sondeMns||!(g.data instanceof Int16Array)||g.data.length>dalle.length||
    g.data.length!==g.width*g.height||!Number.isInteger(g.width)||!Number.isInteger(g.height)||
    g.width<2||g.height<2||!(g.step>0)||!Number.isFinite(g.step))return false
 if(g.data!==sourceMns){dalle.set(g.data);sourceMns=g.data}
 return true
}
export function sondeRapide(g,x,y){
 // Ne pas copier une dalle hors champ pour tester le centre du bâtiment.
 if(x<g.x||y<g.y||x>=g.x+g.width*g.step||y>=g.y+g.height*g.step)return NaN
 if(!chargerMns(g))return
 return moteur.sondeMns(dalle.byteOffset,g.width,g.height,g.x,g.y,g.step,x,y)
}

export function empriseRapide(view,lines,sh,fit,hip,code,eaves,candidate,ground,shift,f){
 if(!moteur?.rasterEmprise||lines.length>256)return false
 if(candidate&&(!f||!Number.isFinite(f.p?.h)||!chargerMns(candidate)))return false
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
   sh.a,sh.b,sh.l,sh.r,sh.t,sh.d,fit?fit.slope:sh.slope,sh.cap,suite,
   candidate?dalle.byteOffset:0,candidate?.width,candidate?.height,
   candidate?.x,candidate?.y,candidate?.step,ground,f?.p?.h,shift)
  if(n<=fragments.length){
   if(n<0)return false
   if(candidate){
    if(pointe[0]>=0)f.peak=pointe[0]
    else f.method=hip?'hip':'flat'
   }
   return fusion(view,n,code,false)
  }
  fusion(view,fragments.length,code,false)
 }
}

// Aucun parcours de tous les pixels côté JavaScript. Les contours et la
// palette sont produits dans le module, puis appliqués aux seules cases visées.
export function contoursRapides(pix,pick,w,h,d,fade){
 if(!moteur?.contours||(d!==1&&d!==2)||!Number.isInteger(w)||!Number.isInteger(h)||
    w<1||h<1||w>8192||w*h!==pix.length||pick.length!==pix.length||!(fade>=0&&fade<=1))return false
 if(w<=2*d||h<=2*d)return true
 sourceMns=null
 const halo=w*d,pas=Math.floor((bloc-768)/w)*w-2*halo
 for(let k=halo;k<pick.length-halo;k+=pas){
  const n=Math.min(pas,pick.length-halo-k)
  ids.set(pick.subarray(k-halo,k+n+halo))
  const end=moteur.contours(adresse+4*halo,b.byteOffset,w,n/w,d,fade,k===halo)
  for(let i=768;i<end;i++){
   const j=k+bords[i],c=pix[j]
   pix[j]=bords[c&255]|bords[256+((c>>8)&255)]|bords[512+((c>>16)&255)]
  }
 }
 return true
}
