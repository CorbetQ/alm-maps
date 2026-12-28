import {clamp} from './formes.js'
export const stride=18
// Draw in the same scanline depth metric as Paysage. At a given screen
// pixel the nearest surface has the largest unprojected north-south index.
export function projeterSurvol(batch,W,H,pix,pick,front,night=0,silhouettes=null){
 const {v:a,list}=batch
 for(let j=0;j<a.length;j+=stride){
  // Native terrain floors Y and retains the furthest scanline per pixel.
  // Sample near that edge to keep the feet of objects on the same row.
  const x=a[j],y=a[j+1]-.92,d=a[j+2],x1=a[j+3],y1=a[j+4]-.92,x2=a[j+6],y2=a[j+7]-.92
  const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-uy*vx
  if(Math.abs(det)<.001)continue
  const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(W-1,Math.floor(Math.max(x,x1,x2)))
  const t=Math.max(0,Math.ceil(Math.min(y,y1,y2))),b=Math.min(H-1,Math.floor(Math.max(y,y1,y2)))
  if(t>b||l>r)continue
  const du=vy/det,dv=-uy/det,hu=a[j+5]-d,hv=a[j+8]-d,code=Math.max(0,a[j+10]),masque=silhouettes&&a[j+10]<0
  const col=a[j+9],red=col>>16,green=(col>>8)&255,blue=col&255
  const flat=0xff000000|(blue<<16)|(green<<8)|red
  const tex=list[a[j+11]-1],s0=a[j+12],t0=a[j+13],su=a[j+14]-s0,tu=a[j+15]-t0,sv=a[j+16]-s0,tv=a[j+17]-t0
  for(let Y=t;Y<=b;Y++){
   let u=((l-x)*vy-(Y-y)*vx)/det,v=(ux*(Y-y)-uy*(l-x))/det
   for(let X=l,k=Y*W+l;X<=r;X++,k++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const depth=d+hu*u+hv*v
    if(depth+.012<front[k])continue
    if(a[j+11]<0){
     if(masque)silhouettes[k>>3]|=1<<(k&7)
     const u=-a[j+11],v=1-u,p=pix[k]
     pix[k]=0xff000000|((blue*u+(p>>16&255)*v)<<16)|((green*u+(p>>8&255)*v)<<8)|((red*u+(p&255)*v)|0)
     continue
    }
    if(!tex)pix[k]=flat
    else{
     const i=clamp((s0+u*su+v*sv)*tex.W|0,0,tex.W-1)
     const h=clamp((t0+u*tu+v*tv)*tex.H|0,0,tex.H-1)
     const off=(i+h*tex.W)*4,c=tex.data
     if(c[off+3]<120)continue
     pix[k]=0xff000000|((c[off+2]*blue/255)<<16)|((c[off+1]*green/255)<<8)|(c[off]*red/255|0)
    }
    if(night&&tex&&code){
     const i=(s0+u*su+v*sv)*tex.W,h=(t0+u*tu+v*tv)*tex.H
     const n=pix[k],r=n&255,g=n>>8&255,b=n>>16&255
     if(b-r>22&&g-r>10&&r<125&&b>68&&b<182&&((i*4/tex.W|0)+5*(h*4/tex.H|0)+a[j+11]*3)%7<4)
      pix[k]=0xfe000000|Math.floor(r+(253-r)*night)|Math.floor(g+(209-g)*night)<<8|Math.floor(b+(117-b)*night)<<16
    }
    if(masque)silhouettes[k>>3]|=1<<(k&7)
    front[k]=depth
    if(code||!pick[k])pick[k]=code
   }
  }
 }
}

// Inverse projection gives an elevation for each vertex on the native
// ground grid. Feed the same shadow sweep as the rest of the city.
export function ombresSurvol({v:a},W,T,base,proj,cp,field){
 if(proj<.01)return
 for(let j=0;j<a.length;j+=stride){
  if(a[j+11]<0)continue
  const x=a[j],y=a[j+2],x1=a[j+3],y1=a[j+5],x2=a[j+6],y2=a[j+8]
  const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-uy*vx
  if(Math.abs(det)<.5)continue
  const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(W-1,Math.floor(Math.max(x,x1,x2)))
  const t=Math.max(0,Math.ceil(Math.min(y,y1,y2))),b=Math.min(T-1,Math.floor(Math.max(y,y1,y2)))
  if(t>b||l>r)continue
  const du=vy/det,dv=-uy/det,z=(base+y*cp-a[j+1])/proj+200
  const hu=(uy*cp+a[j+1]-a[j+4])/proj,hv=(vy*cp+a[j+1]-a[j+7])/proj
  for(let Y=t;Y<=b;Y++){
   let u=((l-x)*vy-(Y-y)*vx)/det,v=(ux*(Y-y)-uy*(l-x))/det
   for(let X=l,k=Y*W+l;X<=r;X++,k++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    field[k]=Math.max(field[k],z+u*hu+v*hv)
   }
  }
 }
}
