// Le survol évalue la couverture au pixel. En promenade on doit obtenir
// des triangles, des rives et des pignons avec exactement les mêmes plans.
// Les mesures (décimètres, IGN69) restent disponibles et inchangées.
import {decoupeRapide} from './finition.js'
import {orientation,profil} from './profil.js'
import {color} from './formes.js'

const memo=new WeakMap()
export function versants(f,mesh){
 if(!mesh||mesh.terrasse||!f.lines||f.lines.length!==1)return null
 if(memo.has(mesh))return memo.get(mesh)
 const shape=f.shape||orientation(f)
 const fit=profil({shape,p:f.p,lines:f.lines},mesh)
 let result=null
 if(fit&&fit.kind!=='flat'&&fit.error<=.24&&fit.rise>=.85&&fit.slope>=.16){
  result=decoupeRapide(f.lines[0],shape,fit)
  if(result===undefined)result=decouper(f.lines[0],shape,fit)
 }
 memo.set(mesh,result)
 return result
}

// Intersection de quatre demi-plans au maximum par pan. Les profils
// asymétriques, cours et retours en L gardent le maillage d'origine.
export function decouper(line,shape,fit){
 const {a,b,l,r,t,d}=shape
 const ring=[]
 let surface=0,sign=0
 for(let i=0,n=line.length-1;i<n;i++){
  const A=line[i],B=line[i+1],C=line[(i+2)%n]
  const x=B.x-A.x,y=B.y-A.y
  const turn=x*(C.y-B.y)-y*(C.x-B.x)
  if(x*x+y*y<.01||turn*sign<0)return null
  if(turn)sign=Math.sign(turn)
  surface+=A.x*B.y-A.y*B.x
  ring.push([a*A.x+b*A.y,a*A.y-b*A.x])
 }
 if(!sign||Math.abs(surface)<1.86*(r-l)*(d-t))return null
 const planes=[]
 if(fit.kind!=='v')planes.push([1,0,-l],[-1,0,r])
 if(fit.kind!=='u')planes.push([0,1,-t],[0,-1,d])
 const distance=(P,U)=>P[0]*U[0]+P[1]*U[1]+P[2]
 const pts=[],q=[],ridges=[],edges=new Map()
 function node(p,u){
  const x=a*u[0]-b*u[1],y=b*u[0]+a*u[1]
  for(let i=0;i<pts.length;i+=3)if((x-pts[i])**2+(y-pts[i+1])**2<1e-10)return i/3
  pts.push(x,y,fit.eave+Math.max(0,distance(p,u))*fit.slope)
  return pts.length/3-1
 }
 for(const p of planes){
  let part=ring
  for(const s of planes){
   if(s===p)continue
   const clipped=[]
   for(let i=0;i<part.length;i++){
    const A=part[i],B=part[(i+1)%part.length]
    const x=distance(p,A)-distance(s,A),y=distance(p,B)-distance(s,B)
    if(x<=0)clipped.push(A)
    if(x*y<0){
     const u=x/(x-y)
     clipped.push([A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u])
    }
   }
   part=clipped
  }
  const face=[...new Set(part.map(U=>node(p,U)))]
  if(face.length<3)return null
  for(let i=1;i<face.length-1;i++){
   const j=3*face[0],k=3*face[i],m=3*face[i+1]
   if(((pts[k]-pts[j])*(pts[m+1]-pts[j+1])-(pts[k+1]-pts[j+1])*(pts[m]-pts[j]))*sign<.0001)return null
   q.push(face[0],face[i],face[i+1])
  }
  for(let i=0;i<face.length;i++){
   const j=face[i],k=face[(i+1)%face.length]
   const key=Math.min(j,k)*256+Math.max(j,k)
   if(edges.has(key))ridges.push([j,k])
   else edges.set(key,1)
  }
 }
 if(!ridges.length)return null
 return {v:Float64Array.from(pts,x=>10*x),q:Uint16Array.from(q),shape,fit,ridges}
}

// Coiffe à deux pans. Seules les limites communes de deux plans reçoivent
// une coiffe, jamais les diagonales de triangulation ni les murs mitoyens.
export function faitages(z,mesh,offset,roof){
 const {v,ridges}=mesh
 const P=i=>[v[i*3]*.1,v[i*3+1]*.1,v[i*3+2]*.1-offset]
 const warm=(roof>>16)>(roof&255)+32
 const k=warm?0xb86848:0x758495
 for(const [j,l] of ridges){
  const A=P(j),B=P(l),dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)
  if(len<.34)continue
  const width=Math.abs(A[2]-B[2])<.03?.135:.097
  // La jupe entre dans le versant, même à la pente limite de 1,45.
  const point=([x,y,h],side)=>[x+side*width*dy/len,y-side*width*dx/len,h+(side?-1.45*width:.105)]
  const light=(.3*dx-.55*dy)/len
  for(const s of [-1,1])z.quad(point(A,s),point(B,s),point(B,0),point(A,0),color(k,1+s*light*.35))
 }
}
