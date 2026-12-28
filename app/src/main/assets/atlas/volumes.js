// Les chaînes restent encodées tant que l'emprise n'est pas à l'écran.
// Pas de requête réseau. Le cache suit la durée de vie de l'objet de tuile.
import {profils} from './profils-estimes.js'
const cache=new WeakMap()
export function estDeduit(id){return Object.hasOwn(profils,id)}
// Couverture à croupes pour les maisons du quartier disparu des Halles.
// Les quatre pans rejoignent une même faîtière orientée suivant les longs murs.
// Les parcelles non quadrangulaires restent sur le générateur de l'atlas.
function combles(f){
 const ring=f.lines[0]
 if(ring.length!==5)return null
 const v=[],q=[]
 for(let k=0;k<4;k++)v.push(ring[k].x*10,ring[k].y*10,f.p.h*10)
 const long=i=>Math.hypot(ring[i+1].x-ring[i].x,ring[i+1].y-ring[i].y)
 const debut=long(0)+long(2)<long(1)+long(3)?0:1
 const largeur=(long(debut)+long(debut+2))/2
 const hauteur=f.p.h+Math.min(3.9,largeur*.38)
 const a=debut,b=(a+1)%4,c=(a+2)%4,d=(a+3)%4
 for(const [i,j,k,l] of [[a,b,c,d],[c,d,a,b]]){
  for(const t of ['x','y'])v.push(5*(.86*(ring[i][t]+ring[j][t])+.14*(ring[k][t]+ring[l][t])))
  v.push(hauteur*10)
 }
 q.push(a,b,4, b,c,5, b,5,4, c,d,5, d,a,4, d,4,5)
 const toit={v:Float64Array.from(v),q:Uint16Array.from(q),floor:0,peak:hauteur,estime:true}
 cache.set(f,toit)
 return toit
}
export function volumeEstime(f){
 if(f.p?.ilot)return cache.get(f)||combles(f)
 if(!estDeduit(f.id))return null
 const old=cache.get(f)
 if(old)return old
 const raw=atob(profils[f.id]),data=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i)
 const r=new DataView(data.buffer),floor=r.getInt16(0,true)*.01,n=r.getUint16(2,true),m=r.getUint16(4,true)
 if(n<3||m<1||raw.length!==6+10*n+6*m)throw new Error('Profil estimé incomplet '+f.id)
 // Le raster emploie les décimètres. Garder la précision millimétrique des
 // coordonnées locales aux jointures, sans assimiler les cotes à un relevé.
 const v=new Float64Array(3*n),q=new Uint16Array(3*m)
 let j=6,peak=-Infinity
 for(let k=0;k<v.length;k+=3,j+=10){
  v[k]=r.getInt32(j,true)/100
  v[k+1]=r.getInt32(j+4,true)/100
  const h=r.getInt16(j+8,true)
  v[k+2]=h/10
  peak=Math.max(peak,h)
 }
 for(let k=0;k<q.length;k++,j+=2)q[k]=r.getUint16(j,true)
 const mesh={v,q,floor,peak:floor+peak/100,estime:true,terrasse:true}
 cache.set(f,mesh)
 return mesh
}

// Ne pas inventer une façade sous un changement de pente. Un décrochement
// n'a qu'une paroi verticale entre les altitudes adjacentes, même en biais.
export function bordsEstimes(mesh,tops){
 if(!mesh.bords){
  const {q,v}=mesh,map=new Map(),edges=[]
  const xy=i=>v[i*3]+','+v[i*3+1]
  for(let j=0;j<q.length;j+=3)for(let k=0;k<3;k++){
   const a=q[j+k],b=q[j+(k+1)%3]
   const key=xy(b)+'/'+xy(a),other=map.get(key)
   if(!other)map.set(xy(a)+'/'+xy(b),[a,b])
   else{
    map.delete(key)
    const [c,d]=other
    if(a===d&&b===c)continue
    edges.push(v[a*3+2]+v[b*3+2]>v[c*3+2]+v[d*3+2]?[a,b,d,c]:[c,d,b,a])
   }
  }
  mesh.bords=edges.concat([...map.values()])
 }
 const result=[]
 for(const [a,b,c,d] of mesh.bords){
  const A=tops[a],B=tops[b],dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)
  if(len>.001)result.push({A,B,u:dx/len,v:dy/len,len,seuil:tops[c]?.[2],seuilB:tops[d]?.[2]})
 }
 return result
}
