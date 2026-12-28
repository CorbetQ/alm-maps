// Format binaire ALV1, mots de 32 bits little-endian comme les canaux RGBA du
// raster. Les tables de texture et de géométrie suivent les tampons d’origine.
// La préparation est sans effet de bord pour autoriser la reprise en JavaScript.
const magic=0x31564c41,header=8
const raw=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
const length=(n,mask)=>3*n+(mask?Math.ceil(n/32):0)
function check(n,pix,pick,front,silhouettes){
 if(!(pix instanceof Uint32Array&&pick instanceof Uint32Array&&front instanceof Float32Array)||
    pix.length!==n||pick.length!==n||front.length!==n||
    (silhouettes!=null&&(!(silhouettes instanceof Uint8Array)||silhouettes.length!==Math.ceil(n/8))))
  throw RangeError('Dimensions du survol')
}
export function paquetSurvol(detail,W,H,pix,pick,front,night=0,silhouettes=null,reserve=null){
 const n=W*H,sz=length(n,silhouettes),{v,list}=detail
 check(n,pix,pick,front,silhouettes)
 if(!Number.isInteger(W)||!Number.isInteger(H)||Math.min(W,H)<1||Math.max(W,H)>8192||
    sz>8*1024*1024||!(v instanceof Float32Array)||v.length%18||list.length>65535||
    !Number.isFinite(night)||night<0||night>1)throw RangeError('Scène de survol')
 const tex=header+sz+v.length
 let offset=tex+list.length*3
 const words=offset+list.reduce((s,t)=>s+t.W*t.H,0)
 if(words>16*1024*1024)throw RangeError('Survol trop volumineux')
 // Le worker peut remplir les plans directement dans la mémoire Wasm.
 // Le chemin Android reçoit toujours un paquet autonome transférable.
 const a=reserve?reserve(words):new Uint32Array(words)
 if(!(a instanceof Uint32Array)||a.length!==words)throw RangeError('Capacité de survol')
 const b=raw(a)
 if(reserve&&silhouettes)a[header+sz-1]=0
 a.set([magic,W,H,v.length/18,list.length,silhouettes?1:0,0,words])
 new Float32Array(a.buffer,a.byteOffset+24,1)[0]=night
 a.set(pix,header);a.set(pick,header+n);b.set(raw(front),4*(header+2*n))
 if(silhouettes)b.set(silhouettes,4*(header+3*n))
 b.set(raw(v),4*(header+sz))
 for(let i=0;i<list.length;i++){
  const {W,H,data}=list[i]
  if(!Number.isInteger(W)||!Number.isInteger(H)||Math.min(W,H)<1||Math.max(W,H)>8192||
     data.byteLength!==4*W*H)throw RangeError('Texture de survol')
  a.set([W,H,offset],tex+i*3)
  b.set(raw(data),4*offset);offset+=W*H
 }
 return b
}
export function lireSurvol(bytes,pix,pick,front,silhouettes=null){
 const n=pix.length
 check(n,pix,pick,front,silhouettes)
 const b=bytes instanceof ArrayBuffer?new Uint8Array(bytes):bytes
 if(!(b instanceof Uint8Array)||b.byteLength!==4*length(n,silhouettes))
  throw RangeError('Réponse de survol incomplète')
 raw(pix).set(b.subarray(0,n*4))
 raw(pick).set(b.subarray(n*4,n*8))
 raw(front).set(b.subarray(n*8,n*12))
 if(silhouettes)silhouettes.set(b.subarray(n*12,n*12+silhouettes.length))
}
