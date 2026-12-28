// Un espace de travail réutilisé par tous les anneaux. Les appels dessin
// sont synchrones : Path2D copie les coordonnées, jamais le tampon partagé.
const limite=8192
let moteur,entree,sortie,drapeaux,pixels
export async function preparerVoirie(bytes){
 try{
  if(!bytes){
   const reponse=await fetch(new URL('./voirie.wasm',import.meta.url))
   if(!reponse.ok)return false
   bytes=await reponse.arrayBuffer()
  }
  const {instance}=await WebAssembly.instantiate(bytes)
  const e=instance.exports,buf=e.memory.buffer
  if(buf.byteLength!==458752||typeof e.contour!=='function'||typeof e.axe!=='function')return false
  entree=new Float64Array(buf,e.entree(),2*limite)
  sortie=new Float64Array(buf,e.sortie(),4*limite)
  drapeaux=new Uint8Array(buf,e.drapeaux(),limite)
  pixels=new Uint8ClampedArray(buf,entree.byteOffset,entree.byteLength)
  moteur=e
  return true
 }catch{return false}
}
if(typeof document!=='undefined')preparerVoirie()

function copier(xy,n){
 const a=entree
 for(let i=0;i<n;i++){
  const p=xy[i]
  a[i*2]=p[0];a[i*2+1]=p[1]
 }
}

export function contourNatif(path,r,xy,bord,n){
 if(!moteur||n<3||n>limite)return false
 copier(xy,n)
 const c=r.cell
 if(!moteur.contour(n,+!!r.raccord,c?.[0],c?.[1],c?.[2],c?.[3]))return false
 const a=entree,b=sortie,flags=drapeaux
 for(let i=0;i<n;i++){
  const j=i*4,t=flags[i]
  if(!i||bord&&(t&1))path.moveTo(b[j],b[j+1])
  else path.lineTo(b[j],b[j+1])
  if(t&2)path.quadraticCurveTo(a[i*2],a[i*2+1],b[j+2],b[j+3])
 }
 if(!bord)path.closePath()
 else if(!(flags[0]&1))path.lineTo(b[0],b[1])
 return true
}

export function axeNatif(path,r){
 const xy=r.xy,n=xy.length
 if(!moteur||n<3||n>limite||r.rail||r.kind==='crossing'||r.kind==='bridge'||r.kind==='steps')return false
 copier(xy,n)
 const a=entree,b=sortie,flags=drapeaux
 flags.fill(0,0,n)
 if(r.junctions)for(const k of r.junctions)if(k>0&&k<n-1)flags[k]=1
 if(!moteur.axe(n,+!!r.round))return false
 path.moveTo(a[0],a[1])
 for(let i=1;i<n;i++){
  if(!flags[i]){path.lineTo(a[i*2],a[i*2+1]);continue}
  const j=i*4
  path.lineTo(b[j],b[j+1])
  path.quadraticCurveTo(a[i*2],a[i*2+1],b[j+2],b[j+3])
 }
 return true
}

// Même espace de 128 Kio, même si la trame dépasse la taille de l'écran.
export function eclairageNatif(rgba,nuit){
 if(!moteur?.eclairage||!(rgba instanceof Uint8ClampedArray)||rgba.length%4||
    !Number.isFinite(nuit)||nuit<0||nuit>1)return false
 for(let i=0;i<rgba.length;i+=pixels.length){
  const n=Math.min(rgba.length-i,pixels.length)
  pixels.set(rgba.subarray(i,i+n))
  moteur.eclairage(n/4,nuit)
  rgba.set(pixels.subarray(0,n),i)
 }
 return true
}
