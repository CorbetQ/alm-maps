import {pans} from './facades-blender.js'

export const entreeDediee=id=>pans[id]?.[0]
const coord=[]
const cache=new WeakMap()
const css=k=>'#'+k.toString(16).padStart(6,'0')
function lecture(row){
 if(cache.has(row))return cache.get(row)
 const data=atob(row[5])
 const u=i=>data.charCodeAt(i)+256*data.charCodeAt(i+1)
 const v=new Int16Array(3*u(0))
 let j=2
 for(let k=0;k<v.length;k++,j+=2)v[k]=u(j)
 const q=new Uint32Array((data.length-j)/9*4)
 for(let k=0;j<data.length;j+=9){
  q[k++]=u(j);q[k++]=u(j+2);q[k++]=u(j+4)
  q[k++]=data.charCodeAt(j+6)*65536+data.charCodeAt(j+7)*256+data.charCodeAt(j+8)
 }
 cache.set(row,{v,q})
 return {v,q}
}
export function frontons(z,id,base){
 const building=pans[id]
 if(!building)return
 for(const row of building[1]){
  const [X,Y,nx,ny,L]=row
  if(z.aerial?!z.inView(X,Y,L*.5+6,30):!z.close(X,Y,L*.5+131))continue
  const {v,q}=lecture(row)
  for(let i=0,k=0;i<v.length;i+=3,k++){
   const a=coord[k]??=[],x=v[i]*.01,y=v[i+1]*.01
   a[0]=X+ny*x+nx*y;a[1]=Y-nx*x+ny*y;a[2]=base+v[i+2]*.01
  }
  for(let i=0;i<q.length;i+=4)z.tri(coord[q[i]],coord[q[i+1]],coord[q[i+2]],q[i+3])
  for(const [x,y,t,w,h,nom,ink,bg] of row[6]){
   const uv=z.page.piece('BB/'+id+'/'+nom,Math.round(98*Math.min(4.5,w/h)),98,(c,W,H)=>{
    c.fillStyle=css(bg);c.fillRect(0,0,W,H)
    c.fillStyle=css(ink);c.font='bold 79px sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText(nom,W*.5,H*.525,W*.96)
   })
   const p=(u,a)=>[X+ny*u+nx*y,Y-nx*u+ny*y,base+a]
   if(uv)z.quad(p(x-w/2,t),p(x+w/2,t),p(x+w/2,t+h),p(x-w/2,t+h),undefined,uv)
  }
 }
}
