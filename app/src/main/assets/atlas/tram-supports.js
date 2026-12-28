// Silhouette à console ajourée et haubans d'après les panoramas de Roseraie.
// Les coordonnées des mâts et des attaches proviennent du jeu LAC de l'atlas.
// Aucune prolongation des fils dans les sections à alimentation par le sol.
const grey=0x576473,light=0x859299,ivory=0xc6cab9,black=0x26373e
export function supportTram(r,b,level,bar,detail){
 const [x,y]=r.xy[0],h=r.h||7
 const gun=r.metal==='argent'?0x657785:r.metal==='graphite'?0x30414d:0x384553
 const shaft=(a,t,d,color)=>bar([x,y,b+a],[x,y,b+t],d,color)
 shaft(-.165,.19,.201,grey)
 shaft(.14,.28,.172,black)
 shaft(.26,h-.03,.123,gun)
 shaft(h-.036,h,.133,light)
 if(detail){
  if(r.metal){
   const u=Math.cos(r.angle),v=Math.sin(r.angle)
   // Platine au pied, nervure du profilé et écrou de tension.
   shaft(.022,.071,.245,black)
   bar([x+.112*u,y+.112*v,b+.38],[x+.112*u,y+.112*v,b+h-.77],.018,light)
   bar([x-.17*u,y-.17*v,b+h-.73],[x+.17*u,y+.17*v,b+h-.73],.048,black)
  }
  shaft(.31,.38,.136,grey)
  shaft(h-.77,h-.69,.14,grey)
  shaft(h-.28,h-.215,.135,black)
 }
 // Chaque demi-traverse rejoint exactement le même centre, même en pente.
 if(r.span){
  const [u,v]=r.span,Z=level(u,v)+6.65,center=[u,v,Z]
  for(const [a,d,w] of r.attach){
   const z=level(a,d)+(w||5.8),top=[x,y,b+h-.73]
   const saddle=[a,d,Math.max(Z+.12,z+.42)]
   bar(top,saddle,.029,black)
   bar(saddle,center,.029,black)
   bar(saddle,[a,d,z],.032,black)
   if(detail){
    const t=f=>top.map((c,i)=>c+(saddle[i]-c)*f)
    bar(t(.1),t(.19),.055,grey)
    for(const f of [.11,.14,.17])bar(t(f),t(f+.011),.084,ivory)
    bar([a,d,z+.17],[a,d,z],.056,gun)
    bar([a,d,z+.49],[a,d,z+.23],.059,ivory)
   }
  }
  return
 }
 // Réunir les deux suspensions portées par la même console latérale.
 // Un support central reçoit au contraire deux consoles opposées.
 const arms=[]
 for(const [a,d,w] of r.attach||[]){
  const D=Math.hypot(a-x,d-y)
  if(D<.35)continue
  const p={a,d,w:level(a,d)+(w||5.8),D,u:(a-x)/D,v:(d-y)/D}
  let group=arms.find(g=>g[0].u*p.u+g[0].v*p.v>.974)
  if(group)group.push(p)
  else arms.push([p])
 }
 for(const arm of arms){
  arm.sort((a,b)=>a.D-b.D)
  const {D,u,v,w}=arm[arm.length-1],long=D>3.65
  const Z=Math.max(b+h-.73,w+.43),end=D+.21
  const pt=(t,a=0,dz=0)=>[x+end*u*t-v*a,y+end*v*t+u*a,Z+(w+.22-Z)*t+.27*t*(1-t)+dz]
  const wide=t=>(long?.177:.119)*(1-.37*t)
  const n=detail?(long?4:2):1
  for(const side of detail?[-1,1]:[0]){
   for(let j=1;j<=n;j++){
    const t=j/n,q=(j-1)/n
    bar(pt(q,side*wide(q)),pt(t,side*wide(t)),detail?.022:.039,gun)
   }
  }
  bar([x,y,b+h-.11],pt(.84),.016,black)
  if(detail){
   if(long)bar([x,y,b+h-.21],pt(.47),.017,gun)
   const count=Math.max(3,Math.min(11,Math.floor(D/.53)))
   for(let j=1;j<=count;j++){
    const t=j/count,a=wide(t)+.046
    bar(pt(t,-a),pt(t,a),.022,grey)
   }
  }
  for(const p of arm){
   const t=p.D/end,a=pt(t),z=p.w
   const c=[p.a,p.d,z+.095]
   bar(a,c,.033,black)
   bar([p.a,p.d,z+.105],[p.a,p.d,z-.013],.044,gun)
   if(detail){
    const q=s=>[a[0]+(c[0]-a[0])*s,a[1]+(c[1]-a[1])*s,a[2]+(c[2]-a[2])*s]
    bar(q(.18),q(.78),.049,light)
    for(const f of [.21,.45,.69])bar(q(f),q(f+.08),.071,ivory)
    bar([p.a+.18*v,p.d-.18*u,z+.025],[p.a-.18*v,p.d+.18*u,z+.025],.021,black)
   }
  }
 }
}
