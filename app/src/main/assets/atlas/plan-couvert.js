// Déterminer si la dernière image détaillée couvre tout le nouvel écran.
// Le quadrilatère projeté est convexe. Tester ses quatre sommets suffit.
export function couvreEcran(m,old){
 if(!old||m.s<=old.s||m.s/old.s>3.1)return false
 const a=Math.cos(old.a),b=Math.sin(old.a)
 const ox=m.X-old.x,oy=m.Y-old.y
 // Marge d'un pixel CSS contre les arrondis de bord du canevas.
 const xMax=old.w*.5-1,yMax=old.h*.5-1
 for(const x of [-m.w*.5,m.w*.5])for(const y of [-m.h*.5,m.h*.5]){
  const X=ox+(x*m.ca+y*m.sa/m.cp)/m.s,Y=oy+(y*m.ca/m.cp-x*m.sa)/m.s
  if(Math.abs(X*a-Y*b)*old.s>xMax||Math.abs(X*b+Y*a)*old.s*old.cp>yMax)return false
 }
 return true
}
