import {color} from './formes.js'

// Saint-Léger-des-Bois • IGN BD ORTHO (-0.70934, 47.45933), MNS 8159/5731.
// Le MNS relie la pointe du clocher à des retours au sol sur le portail.
// Restitution de la première travée selon le profil de la travée voisine.
// Tour carrée, cadran, baies et flèche d'après la photographie
// https://commons.wikimedia.org/wiki/File:Stl%C3%A9ger03.JPG
// Dimensions intermédiaires estimées. Les coordonnées du sommet sont mesurées.
const x=-11624.7,y=1179.1,haut=84.7
const l=Math.hypot(.731,.683),u=.731/l,v=.683/l
function travee(mesh){
 const pts=new Float64Array(mesh.v)
 for(let i=0;i<pts.length;i+=3){
  const dx=pts[i]/10-x,dy=pts[i+1]/10-y
  if(dx*u+dy*v<5)pts[i+2]=10*(73.5-.92*Math.abs(dy*u-dx*v+.27))
 }
 return {...mesh,v:pts}
}

export function clocher(z,f,mesh,ground,ref){
 // Ne pas plaquer cette restitution sur un nouveau levé ou une extrusion.
 if(f.id!==44499817||mesh?.v?.length!==591||mesh.v[192]!==-116247||
    mesh.v[193]!==11791||mesh.v[194]!==847||!Number.isFinite(ref))return mesh
 const P=(a,b,h)=>[x+a*u-b*v,y+a*v+b*u,h-ref]
 const pointe=P(0,0,haut),detail=!z.aerial||z.m.s>=6
 const faces=[[1,0],[0,1],[-1,0],[0,-1]]
 for(const [a,b] of faces){
  // Coordonnée horizontale sur la face, distance à l'axe, altitude IGN.
  const pt=(s,r,h)=>P(a*r-b*s,b*r+a*s,h)
  const light=.94-.1*a+.09*b
  const panneau=(r,s,t,h,H,k)=>z.quad(pt(s,r,h),pt(t,r,h),pt(t,r,H),pt(s,r,H),color(k,light))
  const tour=(r,h,H,k)=>panneau(r,-r,r,h,H,k)
  const bord=(r,t,h,k)=>z.quad(pt(-r,r,h),pt(r,r,h),pt(t,t,h),pt(-t,t,h),color(k,light))
  tour(1.95,69,76.68,0xe3ceae)
  if(detail){
   bord(2.01,1.95,73.63,0x897463)
   bord(1.95,2.01,73.79,0xbba68c)
  }
  tour(2.01,73.63,73.79,0xa08c76)
  bord(2.05,1.95,76.68,0x9d8b7b)
  tour(2.05,76.68,76.82,0xe8dbc4)
  bord(2.15,2.05,76.82,0x3c4656)
  // Brisis sur plan carré passant à huit pans. Deux demi-pans adjacents
  // se rejoignent sur la diagonale, sans trou au pied de la flèche.
  const A=pt(-2.15,2.15,76.82),B=pt(2.15,2.15,76.82)
  const C=pt(.65,1.56,77.45),D=pt(-.65,1.56,77.45)
  const E=pt(1.56,.65,77.45)
  z.quad(A,B,C,D,color(0x536279,light))
  z.tri(B,E,C,color(0x536279,light*.91))
  z.tri(D,C,pointe,color(0x43536c,light))
  z.tri(C,E,pointe,color(0x43536c,.95-.12*a))
  if(z.aerial&&z.m.s<1.6)continue
  const baie=(r,h,H,w)=>{
   panneau(r,-w,w,h,H,0x443832)
   const M=pt(0,r,H)
   for(let i=0;i<6;i++){
    const arc=j=>pt(Math.cos(j*Math.PI/6)*w,r,H+Math.sin(j*Math.PI/6)*w)
    z.tri(M,arc(i),arc(i+1),color(0x443832,light))
   }
   if(detail)for(let t=h+.12;t<H;t+=.19)panneau(r+.018,-w,w,t,t+.055,0x875646)
  }
  baie(1.98,73.89,75.72,.38)
  if(!detail)continue
  for(const s of [-1.94,1.68])panneau(1.961,s,s+.26,71.35,76.66,0xeedec4)
  // Petite lucarne sur chaque pan cardinal, adossée à l'ardoise.
  for(const sign of [-1,1]){
   const A=pt(.42*sign,1.58,77.28),B=pt(.42*sign,1.58,78.52)
   const C=pt(0,1.58,78.96),D=pt(.42*sign,1.04,78.52)
   z.quad(A,B,D,pt(.42*sign,1.04,77.28),color(0x465269,light))
   z.quad(B,C,pt(0,1.04,78.96),D,color(0x596880,light))
   z.tri(B,C,pt(0,1.58,78.52),color(0x596880,light))
  }
  panneau(1.58,-.42,.42,77.28,78.52,0x536279)
  baie(1.61,77.53,78.33,.29)
  if(b===-1){
   const centre=pt(0,1.98,72.8)
   const cadran=(i,r)=>pt(Math.cos(i*Math.PI/12)*r,1.98,72.8+Math.sin(i*Math.PI/12)*r)
   for(let i=0;i<24;i++){
    z.tri(centre,cadran(i,.51),cadran(i+1,.51),color(0xf4edda))
    z.quad(cadran(i,.51),cadran(i,.59),cadran(i+1,.59),cadran(i+1,.51),color(0x403e40))
   }
   panneau(2,-.032,.032,72.8,73.26,0x403e40)
   panneau(2,0,.32,72.77,72.83,0x403e40)
  }
 }
 return travee(mesh)
}
