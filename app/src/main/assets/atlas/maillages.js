// Compact triangular meshes, unsigned counts and signed heights, in decimetres.
// Decoding happens one tile at a time as the camera moves.
export function readMeshes(buffer){
 const reader=new DataView(buffer)
 let pos=0
 const u32=()=>{pos+=4;return reader.getUint32(pos-4,true)}
 const i32=()=>{pos+=4;return reader.getInt32(pos-4,true)}
 const u16=()=>{pos+=2;return reader.getUint16(pos-2,true)}
 const i16=()=>{pos+=2;return reader.getInt16(pos-2,true)}
 const n=u32(),tile=new Map()
 for(let i=0;i<n;i++){
  const id=u32(),x=i32(),y=i32(),floor=i16()/10,nv=u16(),nf=u16()
  if(nv<3||!nf||pos+6*(nv+nf)>buffer.byteLength)throw Error('Maillage incomplet')
  let peak=-Infinity
  const v=new Int32Array(nv*3),q=new Uint16Array(nf*3)
  for(let j=0;j<v.length;j+=3){
   v[j]=x+i16();v[j+1]=y+i16();v[j+2]=i16()
   peak=Math.max(peak,v[j+2])
  }
  for(let j=0;j<q.length;j++){
   q[j]=u16()
   if(q[j]>=nv)throw Error('Sommet absent')
  }
  tile.set(id,{v,q,floor,peak:peak/10,regional:true})
 }
 if(pos!==buffer.byteLength||tile.size!==n)throw Error('Tuile incohérente')
 return tile
}

export async function fetchMeshes(key){
 const r=await fetch('./data/mns/'+key+'.bin')
 if(!r.ok)throw Error(key)
 return readMeshes(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
