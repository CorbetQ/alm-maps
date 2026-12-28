// Les mesures BD TOPO d’origine restent accessibles dans p.h et p.e.
// Le plan et la promenade emploient les mêmes dimensions graphiques.
import {fronts} from './fronts-mns.js'
export function frontMns(id,p){
 let lo=0,hi=fronts.length/3
 while(lo<hi){
  const k=(lo+hi)>>1
  if(fronts[k*3]<id)lo=k+1
  else hi=k
 }
 if(fronts[lo*3]!==id)return
 if(fronts[lo*3+1])p.frontMns=fronts[lo*3+1]/10
 if(fronts[lo*3+2])p.niveauxMns=fronts[lo*3+2]
}
// Index trié, sans allocation par objet. Le flux ne contient que des écarts
// de Z, en décimètres. Les faces, le XY et les annotations sont inchangés.
export function indexMns(buffer){
 const d=new DataView(buffer),n=d.getUint32(0,true)
 if(!n||n>(buffer.byteLength-4)/9)throw Error('Nombre de toits incohérent')
 const ids=new Uint32Array(n),off=new Uint32Array(n+1)
 let pos=4
 for(let i=0;i<n;i++){
  const id=d.getUint32(pos,true),len=d.getUint16(pos+4,true)
  if(!len||i&&id<=ids[i-1])throw Error('Index MNS incohérent')
  ids[i]=id;off[i]=pos+6
  pos+=6+3*len
 }
 if(pos!==buffer.byteLength)throw Error('Taille de contrôle MNS incohérente')
 off[n]=pos+6
 return (id,mesh)=>{
  let lo=0,hi=n
  while(lo<hi){
   const i=(lo+hi)>>1
   if(ids[i]<id)lo=i+1
   else hi=i
  }
  if(ids[lo]!==id)return
  if(mesh.terrasse||mesh.recale)throw Error('Correction MNS incompatible')
  const v=mesh.v
  let last=-1,peak=-Infinity
  for(let k=off[lo],end=off[lo+1]-6;k<end;k+=3){
   const j=3*d.getUint16(k,true)+2,dz=d.getInt8(k+2)
   if(j<=last||j>=v.length||Math.abs(dz)>9)throw Error('Décalage MNS incohérent')
   v[j]+=dz;last=j
  }
  for(let k=2;k<v.length;k+=3)peak=Math.max(peak,v[k])
  mesh.peak=peak/10
  mesh.recale=true
 }
}
let pret
export function chargerControle(){
 return pret??=fetch('./hauteurs-mns.bin').then(async r=>{
  if(!r.ok)throw Error('Ajustements MNS indisponibles')
  return indexMns(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 }).catch(e=>{console.warn(e);return null})
}
