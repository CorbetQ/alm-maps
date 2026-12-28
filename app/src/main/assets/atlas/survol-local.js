import {paquetSurvol,lireSurvol} from './paquet-survol.js'

// Le worker détient une seule mémoire réutilisable. Aucune coordonnée ni
// image n'est envoyée à Android. Le module est fourni avec l'application.
const absent=Object.freeze({disponible:false,projeter(){return false}})
let instance
export async function preparerLocal(bytes){
 return instance??=ouvrir(bytes)
}

async function ouvrir(bytes){
 try{
  if(typeof WebAssembly!=='object')return absent
  if(bytes===undefined){
   const r=await fetch(new URL('./survol.wasm',import.meta.url))
   if(!r.ok)return absent
   bytes=await r.arrayBuffer()
  }
  if(!bytes)return absent
  const {instance}=await WebAssembly.instantiate(bytes,{})
  const {memory,__heap_base,survol_cpu}=instance.exports
  const start=__heap_base.value
  if(!Number.isInteger(start)||start<1||start%4||start>65536||
     !(memory instanceof WebAssembly.Memory)||typeof survol_cpu!=='function')return absent
  function reserve(words){
   const needed=start+4*words-memory.buffer.byteLength
   if(needed>0)memory.grow(Math.ceil(needed/65536))
   return new Uint32Array(memory.buffer,start,words)
  }
  return {
   disponible:true,
   projeter(detail,W,H,pix,pick,front,night=0,silhouettes=null){
    if(!detail?.v?.length)return true
    try{
     const input=paquetSurvol(detail,W,H,pix,pick,front,night,silhouettes,reserve)
     const length=12*W*H+(silhouettes?4*Math.ceil(W*H/32):0)
     if(!survol_cpu(start,input.byteLength,start+32,length))return false
     // Ne jamais copier une scène partiellement calculée : les plans du
     // worker restent valides jusqu'à l'acceptation de la sortie complète.
     lireSurvol(input.subarray(32,32+length),pix,pick,front,silhouettes)
     return true
    }catch{return false}
   }
  }
 }catch{return absent}
}
