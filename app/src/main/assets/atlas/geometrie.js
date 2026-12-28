// Module C++ local pour les mêmes tuiles dans le plan, le survol et la rue.
// En cas de CSP restrictive ou de format inconnu, utiliser le lecteur d'origine.
let wasm,chargement
export function preparerGeometrie(){
 return chargement??=fetch(new URL('./geometrie.wasm',import.meta.url))
  .then(r=>r.arrayBuffer()).then(ouvrirGeometrie).catch(()=>false)
}
export async function ouvrirGeometrie(bytes){
 const {instance}=await WebAssembly.instantiate(bytes,{math:Math})
 wasm=instance.exports
 return true
}
export function geometries(layer,unit,left,top){
 if(!wasm||!layer?.length||layer.length>100000)return null
 const bytes=layer._pbf?.buf
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>8*1024*1024)return null
 const {memory,projeter}=wasm,n=layer.length,base=wasm.__heap_base.value
 const table=(base+bytes.length+3)&~3
 const out=(table+(n+1)*4+7)&~7
 const capacity=Math.min(3*1024*1024,2*bytes.length+4*n)
 const required=out+8*capacity
 if(required>32*1024*1024)return null
 try{
  if(required>memory.buffer.byteLength)memory.grow(Math.ceil((required-memory.buffer.byteLength)/65536))
  new Uint8Array(memory.buffer,base,bytes.length).set(bytes)
  const offsets=new Uint32Array(memory.buffer,table,n+1)
  const items=new Array(n)
  for(let i=0;i<n;i++){
   const item=items[i]=layer.feature(i)
   if(item.extent!==layer.extent||!Number.isInteger(item._geometry))return null
   offsets[i]=item._geometry
  }
  const len=projeter(base,bytes.length,table,n,out,capacity,unit,left,top)
  if(!len)return null
  return {items,indices:offsets.slice(),points:new Float64Array(memory.buffer,out,len).slice()}
 }catch{return null}
}
export function lignes(points,begin,end){
 const rings=[]
 for(let i=begin+4;i<end;){
  const n=points[i++],ring=new Array(n)
  for(let j=0;j<n;j++)ring[j]={x:points[i++],y:points[i++]}
  rings.push(ring)
 }
 return rings
}

// Une croissance mémoire lors du décodage MVT invalide les anciennes vues.
let pose
function appliquer(m,ptr){
 if(!ptr)return false
 if(pose?.buffer!==wasm.memory.buffer||pose.byteOffset!==ptr)
  pose=new Float64Array(wasm.memory.buffer,ptr,5)
 if(!Number.isFinite(pose[0]+pose[1]+pose[2]+pose[3]+pose[4]))return false
 m.X=pose[0];m.Y=pose[1];m.s=pose[2];m.angle=pose[3];m.pitch=pose[4]
 return true
}
export function gesteNatif(m,op,x,y,u,v,rapport=1,angle=0){
 if(!wasm?.mouvement)return false
 return appliquer(m,wasm.mouvement(op,m.X,m.Y,m.s,m.angle,m.pitch,m.minScale,
  x-m.w/2,y-m.h/2,u-m.w/2,v-m.h/2,rapport,angle))
}
export function transitionNative(m,x,y,s,a,p,X,Y,S,A,P,bas,f,loin){
 return !!wasm?.transition&&appliquer(m,wasm.transition(x,y,s,a,p,X,Y,S,A,P,bas,f,loin))
}
