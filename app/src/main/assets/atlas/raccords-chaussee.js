import {emprises} from './emprises-chaussee.js'

// Déplier uniquement les contours proches de l'écran. Les coordonnées sont
// encodées par rapport à un sommet et restent identiques de part et d'autre
// d'une cellule de sols. Une emprise est déclarée une seule fois.
const cache=new WeakMap()
function lire(lot){
 if(cache.has(lot))return cache.get(lot)
 const groupe=lot.map(([x,y,anneaux,bords])=>{
  const points=octets=>{
   const xy=[]
   for(let i=0;i<octets.length;i+=2)xy.push([(x+octets[i])/100,(y+octets[i+1])/100])
   return xy
  }
  const [xy,...holes]=anneaux.map(points),lisiere=bords.map(points)
  let a=Infinity,b=Infinity,u=-Infinity,v=-Infinity
  for(const [x,y]of xy){a=Math.min(a,x);b=Math.min(b,y);u=Math.max(u,x);v=Math.max(v,y)}
  return {kind:'asphalte',appui:true,raccord:true,xy,holes,lisiere,bounds:[a-.5,b-.5,u+.5,v+.5]}
 })
 cache.set(lot,groupe)
 return groupe
}
export function ajouterRaccords(surfaces,[x,y,u,v]){
 // Le plus grand ajout mesure 20,26 m. Inclure ses deux rives.
 for(let i=Math.floor((x-24)/300);i<=Math.floor((u+24)/300);i++){
  for(let j=Math.floor((y-24)/300);j<=Math.floor((v+24)/300);j++){
   const lot=emprises[i*1000+j]
   if(!lot)continue
   for(const r of lire(lot)){
    const [a,b,c,d]=r.bounds
    if(a<u&&c>x&&b<v&&d>y)surfaces.push(r)
   }
  }
 }
}

// En plan éloigné la largeur affichée dépend de la classe et du zoom.
// Construire les amorces à partir de cette largeur à chaque changement
// d'échelle. Éviter les sauts de niveau, les tunnels et les voies ferrées.
function demiVoie(a,i,j){
 const [x,y]=a.p[i],sens=j-i
 while(j>=0&&j<a.p.length){
  const u=a.p[j][0]-x,v=a.p[j][1]-y,d=Math.hypot(u,v)
  if(d>.15)return {u:u/d,v:v/d,d,w:a.width/2,k:a.k}
  j+=sens
 }
}
function liaison(c,s,col,x,y,a,b){
 if(!a||!b||a.w<b.w||a.d<1||b.d<1||a.u*b.u+a.v*b.v>-.85)return
 const gap=a.w-b.w
 if(gap*s<.24&&a.k===b.k)return
 const h=Math.min(a.w,b.w*1.72,b.w+b.d*.23)
 const L=Math.min(b.d*.9,Math.max(3,3.8*gap+2.25)),R=Math.min(a.d*.35,.7)
 const X=x+b.u*L,Y=y+b.v*L
 c.beginPath()
 for(const sign of [-1,1]){
  const U=-b.v*sign,V=b.u*sign
  if(sign<0){
   c.moveTo(x-R*b.u+U*h,y-R*b.v+V*h)
   c.lineTo(x+U*h,y+V*h)
   c.bezierCurveTo(x+b.u*L*.4+U*h,y+b.v*L*.4+V*h,X-b.u*L*.4+U*b.w,Y-b.v*L*.4+V*b.w,X+U*b.w,Y+V*b.w)
  }else{
   c.lineTo(X+U*b.w,Y+V*b.w)
   c.bezierCurveTo(X-b.u*L*.4+U*b.w,Y-b.v*L*.4+V*b.w,x+b.u*L*.4+U*h,y+b.v*L*.4+V*h,x+U*h,y+V*h)
   c.lineTo(x-R*b.u+U*h,y-R*b.v+V*h)
  }
 }
 c.closePath()
 if(a.k===b.k)c.fillStyle=col.fill[a.k]
 else{
  const g=c.createLinearGradient(x,y,X,Y)
  g.addColorStop(0,col.fill[a.k]);g.addColorStop(1,col.fill[b.k]);c.fillStyle=g
 }
 c.fill()
}
export function raccordsPlan(c,items,s,col){
 if(s<.085||!items.length)return
 // Un seul parcours des extrémités. Les branches qui se rencontrent
 // à plus de deux restent traitées par la superposition globale du plan.
 const joints=new Map()
 for(const a of items){
  if(a.r.rail||a.r.round||a.r.link||a.flush||a.k>=7||a.k<1||a.p.length<2)continue
  for(const end of [0,a.p.length-1]){
   const [x,y]=a.p[end],key=x+','+y
   if(!joints.has(key))joints.set(key,[a,end])
   else joints.get(key).push(a,end)
  }
 }
 c.save()
 for(const pair of joints.values()){
  if(pair.length!==4)continue
  const [a,j,b,k]=pair
  if(a===b||a.width===b.width&&a.k===b.k)continue
  const [x,y]=a.p[j],p=demiVoie(a,j,j?j-1:1),q=demiVoie(b,k,k?k-1:1)
  if(!p||!q)continue
  if(p.w>q.w)liaison(c,s,col,x,y,p,q)
  else liaison(c,s,col,x,y,q,p)
 }
 c.restore()
}
