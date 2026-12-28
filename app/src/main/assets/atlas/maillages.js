import {chargerControle} from './controle-mns.js'
import {paquet} from './corrections-blender.js'
// Table compacte commune au survol et au piéton. Un enregistrement contient
// soit les décalages de quelques hauteurs, soit les paliers issus de Blender.
const bytes=atob(paquet)
const u=k=>bytes.charCodeAt(k)+256*bytes.charCodeAt(k+1)
const s=k=>(u(k)<<16)>>16
const patch=new Map()
for(let k=0;k<bytes.length;){
 const id=u(k)+65536*u(k+2),n=u(k+4),t=u(k+6)
 patch.set(id,k+4)
 k+=8+(n?6*(n+t):3*t)
 if(k>bytes.length)throw Error('Données de toiture incomplètes')
}
// Compact triangular meshes, unsigned counts and signed heights, in decimetres.
// Decoding happens one tile at a time as the camera moves.
export function readMeshes(buffer,controle=null){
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
  const p=patch.get(id),n=p?u(p):0,t=p?u(p+2):0
  const v=new Int32Array((n||nv)*3),q=new Uint16Array((n?t:nf)*3)
  if(n){
   pos+=6*(nv+nf)
   let r=p+4
   for(let j=0;j<v.length;j+=3,r+=6){
    v[j]=x+s(r);v[j+1]=y+s(r+2);v[j+2]=s(r+4)
    peak=Math.max(peak,v[j+2])
   }
   for(let j=0;j<q.length;j++,r+=2){
    q[j]=u(r)
    if(q[j]>=n)throw Error('Palier incohérent')
   }
  }else{
   let k=(p||0)+4,end=k+3*t,hit=p?u(k):-1
   for(let j=0;j<v.length;j+=3){
    v[j]=x+i16();v[j+1]=y+i16();v[j+2]=i16()
    if(j===hit*3){
     v[j+2]+=bytes.charCodeAt(k+2)<<24>>24
     k+=3;hit=k<end?u(k):-1
    }
    peak=Math.max(peak,v[j+2])
   }
   if(k!==end)throw Error('Sommet corrigé absent')
   for(let j=0;j<q.length;j++){
    q[j]=u16()
    if(q[j]>=nv)throw Error('Sommet absent')
   }
  }
  const mesh={v,q,floor,peak:peak/10,regional:true,terrasse:n>0}
  controle?.(id,mesh)
  tile.set(id,mesh)
 }
 if(pos!==buffer.byteLength||tile.size!==n)throw Error('Tuile incohérente')
 return tile
}

export async function fetchMeshes(key){
 const r=await fetch('./data/mns/'+key+'.bin')
 // Le paquet régional est facultatif. Seul 204 est une absence normale.
 if(r.status===204)return new Map()
 if(!r.ok)throw Error(key)
 const controle=chargerControle()
 return readMeshes(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),await controle)
}
