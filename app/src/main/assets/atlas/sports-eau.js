// Bassin circulaire de Trélazé, emprise IGN 44640694. Hauteurs hors-sol
// et pente des panneaux estimées, arrondis vérifiés sur BD ORTHO.
const pi=Math.PI
export function tournesol(z,done){
 const X=4261,Y=2572.94,id=44640694
 if(z.m.selected===id||!(z.aerial?z.inView(X,Y,23,14):z.close(X,Y,136)))return
 done.add(id)
 if(z.aerial)z.code=z.codes.get(id)||0
 const base=z.level(X,Y),N=48,K=z.aerial&&z.m.s<2?3:6
 const at=(a,r,h)=>[X+Math.cos(a)*r,Y+Math.sin(a)*r,base+h]
 const roof=(a,t)=>at(a,18*t,8.35-6.17*t*t)
 for(let i=0;i<N;i++){
  const a=i*pi/24+.046,b=a+pi/24
  const west=i>10&&i<26
  z.quad(at(a,17.92,-1),at(b,17.92,-1),at(b,17.92,2.24),at(a,17.92,2.24),west?0x47899e:0xd9d8d1)
  z.bar(at(a,17.94,0),at(a,17.94,2.32),.072,0xe3e6dc,4)
  for(let j=0;j<K;j++){
   const h=j/K,k=(j+1)/K
   const c=Math.max(0,Math.sin(a+.8))
   const delta=Math.floor(6*(i%2)+9*k+16*k*c)
   z.quad(roof(a,h),roof(b,h),roof(b,k),roof(a,k),0xf5f4ed-delta*0x010100)
   if(!(i%2))z.bar(roof(a,h),roof(a,k),.067,i===16||i===28?0x8596a7:0xd4d8da,4)
  }
  if([1,2,38,39].includes(i))z.quad(roof(a+.016,.69),roof(b-.01,.69),roof(b-.01,.78),roof(a+.016,.78),0x637886)
 }
 z.bar(at(0,0,8.28),at(0,0,8.6),1.52,0xc3cdd1,20)
 z.box(X+17,Y-8,base-.5,5.6,7.7,4.2,0xe6e1d4,-.37)
 z.box(X+17,Y-8,base+3.68,6.1,8,.27,0xf5f3ed,-.37)
}
// Méandres entre les ailes du centre AquaVita. Les points sont mesurés
// sur le cliché référencé EX22 lors du premier passage.
const courbes=[
 [[-984,-2674],[-989,-2675],[-987,-2680],[-984,-2679],[-981,-2683],[-985,-2686],[-982,-2689],[-978,-2689],[-977,-2686],[-980,-2681],[-981,-2678],[-982,-2674]],
 [[-984,-2673],[-992,-2675],[-990,-2680],[-983,-2681],[-982,-2683],[-985,-2684],[-989,-2683],[-989,-2686],[-985,-2689],[-981,-2690],[-976,-2688],[-975,-2684],[-977,-2679],[-974,-2677],[-970,-2679],[-967,-2686],[-965,-2686],[-963,-2679],[-960,-2677],[-958,-2684],[-956,-2686],[-953,-2685],[-954,-2678],[-951,-2678],[-949,-2683],[-946,-2684],[-945,-2678],[-941,-2678]]
]
// Arrondir les raccords du relevé et fermer chaque section avec la suivante.
function lisser(trace){
 const out=[]
 for(let i=0;i+1<trace.length;i++){
  const a=trace[Math.max(0,i-1)],b=trace[i],d=trace[i+1],e=trace[Math.min(trace.length-1,i+2)]
  for(let j=0;j<4;j++){
   const t=j/4
   out.push(b.map((v,k)=>v+.5*t*(d[k]-a[k]+t*(2*a[k]-5*v+4*d[k]-e[k]+t*(3*v-3*d[k]+e[k]-a[k])))))
  }
 }
 return [...out,trace.at(-1)]
}
const tubes=courbes.map(lisser)
export function aquaPlan(c,m){
 if(Math.hypot(m.X+975,m.Y+2651)>Math.hypot(m.w,m.h)/m.s+120)return
 c.save();c.lineJoin='round';c.lineCap='round'
 c.fillStyle='#e3dace'
 c.fillRect(-1013.4,-2666,56,35)
 c.fillRect(-1011,-2631,71,2.5)
 c.fillStyle='#c9d1c6'
 for(let i=0;i<17;i++)c.fillRect(-1008+i*2,-2633,.78,1.48)
 c.fillStyle='#b8bec0';c.beginPath()
 for(const [x,y]of [[-995,-2671],[-995,-2684],[-982,-2691],[-940,-2692],[-940,-2671]])c.lineTo(x,y)
 c.closePath();c.fill()
 for(const path of tubes){
  c.beginPath();c.moveTo(...path[0])
  for(const [x,y]of path)c.lineTo(x,y)
  c.lineWidth=1.8;c.strokeStyle='#a5afba';c.stroke()
  c.lineWidth=1.24;c.strokeStyle='#fffced';c.stroke()
 }
 c.restore()
}
export function aqua(z){
 if(z.aerial?!z.inView(-965,-2681,34,10):!z.close(-965,-2681,146))return
 const b=z.level(-967,-2681)
 for(const line of tubes){
  let last
  for(const [i,[x,y]]of line.entries()){
   const h=b+1.6+i/(line.length-1)*3.5
   const prev=line[Math.max(0,i-1)],next=line[Math.min(i+1,line.length-1)]
   const a=Math.atan2(next[1]-prev[1],next[0]-prev[0])
   const ring=[]
   for(let j=0;j<8;j++){
    const r=Math.cos(j*Math.PI/4)*.68
    ring.push([x-Math.sin(a)*r,y+Math.cos(a)*r,h+Math.sin(j*Math.PI/4)*.68])
   }
   if(last)for(let j=0;j<8;j++){
    const n=(j+1)%8
    z.quad(last[j],last[n],ring[n],ring[j],[0xe9ebe5,0xfffcf1,0xf5f2ea,0xdedfdc,0xbec6ca,0xa3b0bb,0xacb9c3,0xc3cdd1][j])
   }
   if(i%12===0)z.bar([x,y,b-.34],[x,y,h],.12,0xa6b8bf,5)
   last=ring
  }
 }
}
