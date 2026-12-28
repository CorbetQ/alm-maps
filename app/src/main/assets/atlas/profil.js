import {profilRapide,lisserRapide} from './finition.js'
// Les profils sont uniquement destinés au rendu stylisé. Le relevé reste intact.
const cache=new WeakMap()
let samples=new Float64Array(2048)
const abs=Math.abs,min=Math.min,max=Math.max
const excluded=new Set(['Château','Eglise','Chapelle','Tour, donjon','Moulin à vent','Fort, blockhaus, casemate','Arc de triomphe','Tribune'])
export function profil(f,mesh){
 if(!mesh||mesh.terrasse||!f.shape||!f.lines||f.lines.length!==1)return null
 if(cache.has(mesh))return cache.get(mesh)
 const fit=calculProfil(f,mesh)
 cache.set(mesh,fit)
 return fit
}
export function calculProfil(f,mesh,rapide=profilRapide){
 const {a,b,l,r,t,d}=f.shape,p=f.p,{q,v}=mesh
 const w=r-l,h=d-t,short=min(w,h),area=w*h
 if(!Number.isFinite(area)||short<.8||p.u==='Religieux'||excluded.has(p.n)||!q.length)return null
 if(p.m2>30&&p.m2<area*.78)return null
 const direct=rapide?.(f,mesh)
 if(direct!==undefined)return direct
 // Trois points intérieurs par triangle, pondérés par sa surface horizontale.
 // Évite de favoriser les bords et les zones très subdivisées.
 if(samples.length<q.length*5)samples=new Float64Array(q.length*6)
 const z=samples
 let n=0,weight=0
 for(let j=0;j<q.length;j+=3){
  const A=q[j]*3,B=q[j+1]*3,C=q[j+2]*3
  const ar=abs((v[B]-v[A])*(v[C+1]-v[A+1])-(v[B+1]-v[A+1])*(v[C]-v[A]))*.005
  if(ar<.001)continue
  weight+=ar
  const x0=(v[A]+v[B]+v[C])*.015,y0=(v[A+1]+v[B+1]+v[C+1])*.015,h0=(v[A+2]+v[B+2]+v[C+2])*.015
  for(let k=j;k<j+3;k++){
   const off=3*q[k],x=x0+.055*v[off],y=y0+.055*v[off+1]
   const u=a*x+b*y,s=a*y-b*x,du=max(0,min(u-l,r-u)),dv=max(0,min(s-t,d-s))
   z[n++]=du;z[n++]=dv;z[n++]=min(du,dv);z[n++]=h0+.055*v[off+2];z[n++]=ar
  }
 }
 if(!weight||weight<area*.825||weight>area*1.08)return null
 const ground=mesh.floor??p.a??0
 // Deux passes de régression robuste limitent l'effet des cheminées et des arbres.
 function fit(axis,run,kind){
  let e=0,m=0
  for(let pass=0;pass<2;pass++){
   let sw=0,sx=0,sy=0,sxy=0,sxx=0
   for(let j=0;j<n;j+=5){
    const x=z[j+axis],y=z[j+3],w=z[j+4]*(pass?min(1,.48/(abs(y-e-m*x)+1e-8)):1)
    sw+=w;sx+=w*x;sy+=w*y;sxx+=w*x*x;sxy+=w*x*y
   }
   m=run?max(0,min(1.45,7/run,(sw*sxy-sx*sy)/max(1e-9,sw*sxx-sx*sx))):0
   e=(sy-m*sx)/sw
  }
  let loss=0
  for(let j=0;j<n;j+=5)loss+=z[j+4]*min(2.4,abs(z[j+3]-e-m*z[j+axis]))
  return {kind,eave:e,slope:m,rise:m*run,error:loss/(weight*3)}
 }
 const flat=fit(0,0,'flat')
 if(flat.eave<ground+.35||flat.eave>ground+p.h+max(8,p.h*.8))return null
 if(flat.error<.135||area<9||short<2.1)return flat
 let best=flat
 function consider(axis,run,kind){
  const q=fit(axis,run,kind)
  if(q.rise<.70||q.slope<.10||q.eave<ground+.55||q.eave+q.rise>mesh.peak+.85)return
  if(q.error>flat.error-.105||q.error>flat.error*.79)return
  if(q.error+(kind==='hip'?.025:0)<best.error)best=q
 }
 if(w<=h*1.85)consider(0,w*.5,'u')
 if(h<=w*1.85)consider(1,h*.5,'v')
 consider(2,short*.5,'hip')
 // Une toiture décalée ou à étages conserve ses mesures si le profil est inadapté.
 if(best.error>max(.78,best.rise*.26)&&area>35)return null
 // Les fronts et pentes asymétriques recalés ne doivent pas être aplanis.
 if(mesh.recale&&best.error>.26)return null
 return best
}

// Preserve ridges on complicated footprints. For the illustrated style only,
// reduce noise within the same roof face, with a bound on each displacement.
const softened=new WeakMap()
export function soften(mesh){
 if(mesh.terrasse)return null
 if(softened.has(mesh))return softened.get(mesh)
 const heights=lisserRapide(mesh)||lisserReference(mesh)
 softened.set(mesh,heights)
 return heights
}
export function lisserReference(mesh){
 const {v,q}=mesh,n=v.length/3,heights=new Float32Array(n)
 const sum=new Float32Array(n),wt=new Float32Array(n)
 for(let i=0;i<n;i++)heights[i]=v[3*i+2]
 function join(i,j){
  const a=3*i,b=3*j,dh=heights[j]-heights[i]
  const sq=(v[a]-v[b])**2+(v[a+1]-v[b+1])**2
  if(sq>3600||Math.abs(dh)>22)return
  const w=1/(1+sq*.0015+dh*dh*.003)
  sum[i]+=w*dh;sum[j]-=w*dh
  wt[i]+=w;wt[j]+=w
 }
 for(let pass=0;pass<2;pass++){
  sum.fill(0);wt.fill(0)
  for(let k=0;k<q.length;k+=3){
   join(q[k],q[k+1]);join(q[k+1],q[k+2]);join(q[k+2],q[k])
  }
  for(let i=0;i<n;i++)if(wt[i]>0){
   const h=v[3*i+2],bound=mesh.recale?1:4.5
   heights[i]=max(h-bound,min(h+bound,heights[i]+sum[i]*.54/wt[i]))
  }
 }
 return heights
}

// Un seul repère de couverture pour le survol et la rue.
export function orientation(f){
 const p=f.p
 let length=0,a=1,b=0
 for(let r of f.lines)for(let i=1;i<r.length;i++){
  const dx=r[i].x-r[i-1].x,dy=r[i].y-r[i-1].y,len=Math.hypot(dx,dy)
  if(len>length){a=dx/len;b=dy/len;length=len}
 }
 let l=Infinity,r=-Infinity,t=Infinity,d=-Infinity
 for(let ring of f.lines)for(let o of ring){
  let x=o.x*a+o.y*b,y=o.y*a-o.x*b
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y)
 }
 const flat=p.u==='Industriel'||p.n==='Serre'||p.u==='Sportif'||p.m2>640||p.h>17||p.m2<12
 const width=Math.min(r-l,d-t)
 return {a,b,l,r,t,d,flat,cap:Math.min(5.2,width*.38),slope:p.n==='Eglise'?.93:.72}
}
