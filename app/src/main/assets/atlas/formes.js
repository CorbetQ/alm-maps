// Géométries partagées par la promenade et la vue en survol.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const color=(k,l=1)=>[l*(k>>16)/255,l*((k>>8)&255)/255,l*(k&255)/255]
export const unit=[1,1,1],blank=[0,0]
export class Formes {
 quad(a,b,c,d,k=unit,uv=null,t=2){
  if(!uv){this.tri(a,b,c,k);this.tri(c,d,a,k);return}
  const [u,v,U,V]=uv,A=[u,V],B=[U,V],C=[U,v],D=[u,v]
  this.tri(a,b,c,k,t,A,B,C);this.tri(c,d,a,k,t,C,D,A)
 }
 box(x,y,z,w,d,h,k,angle=0){
  const u=Math.cos(angle),v=Math.sin(angle)
  const pt=(a,b,t)=>[x+w*a*u-d*b*v,y+w*a*v+d*b*u,z+t*h]
  const p=[pt(-.5,-.5,0),pt(.5,-.5,0),pt(.5,.5,0),pt(-.5,.5,0)]
  const q=p.map(([x,y,z])=>[x,y,z+h])
  const aerial=this.aerial&&h>0&&w>0&&d>0
  if(aerial){
   // Aerial orthographic camera. Only the two near sides and top can be visible.
   const i=u*this.ca-v*this.sa>0?2:0,j=u*this.sa+v*this.ca>0?1:3
   this.quad(p[i],p[i+1],q[i+1],q[i],color(k,i?.99:.79))
   this.quad(p[j],p[(j+1)%4],q[(j+1)%4],q[j],color(k,j===1?.92:.8))
  }else for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(p[i],p[j],q[j],q[i],color(k,[.79,.92,.99,.8][i]))}
  this.quad(...q,color(k,1.08))
  if(!aerial)this.quad(...p,color(k,.68))
 }
 bar(p,q,w,k,n=5,r=w){
  const a=q[0]-p[0],b=q[1]-p[1],z=q[2]-p[2],d=Math.hypot(a,b),l=Math.hypot(d,z)
  if(l<.001)return
  const ux=d?b/d:1,uy=d?-a/d:0,vx=-uy*z/l,vy=ux*z/l,vz=-d/l
  let P,Q
  for(let j=0;j<=n;j++){
   const h=Math.PI*2*j/n,S=Math.sin(h),C=Math.cos(h),x=ux*C+vx*S,y=uy*C+vy*S
   const A=[p[0]+x*w,p[1]+y*w,p[2]+vz*S*w],B=[q[0]+x*r,q[1]+y*r,q[2]+vz*S*r]
   if(j){this.quad(P,A,B,Q,color(k,.87+.11*x+.12*vz*S-.12*y));if(w>.06)this.tri(q,B,Q,k)}
   P=A;Q=B
  }
 }
}
