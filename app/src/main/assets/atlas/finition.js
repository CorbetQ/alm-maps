// Deux bandes de 512 Kio. Aucune croissance de mémoire avec le zoom.
const bloc=131072
let moteur,a,b,d,adresse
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
