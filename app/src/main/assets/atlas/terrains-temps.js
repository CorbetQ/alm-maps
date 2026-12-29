// Les grandes emprises ont changé d'affectation. Le contrôle par la date de
// l'immeuble voisin ne suffit pas pour l'aire de vol et les cours industrielles.
function polygone(points,fin,usage){
 const xx=points.map(p=>p[0]),yy=points.map(p=>p[1])
 const l=Math.min(...xx),t=Math.min(...yy),r=Math.max(...xx),b=Math.max(...yy)
 return {fin,usage,points,dans(x,y){
  if(x<l||x>r||y<t||y>b)return false
  let ok=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [u,v]=points[i],[X,Y]=points[j]
   if((v>y)!==(Y>y)&&x<u+(y-v)*(X-u)/(Y-v))ok=!ok
  }
  return ok
 }}
}
export function terrains(plan,an){
 const zones=[]
 function cour(point,degres,points,fin,usage){
  const [x,y]=plan(point),a=degres*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
  zones.push(polygone(points.map(([X,Y])=>[x+X*u-Y*v,y+X*v+Y*u]),fin,usage))
 }
 if(an&&an<=2000)zones.push(polygone([
  [-.5830479,47.4995322],[-.58249,47.5000975],[-.5815029,47.4999091],[-.5804086,47.5018661],
  [-.5794215,47.5025184],[-.5757523,47.5010978],[-.5742073,47.5004455],[-.5713964,47.4994452],
  [-.5714607,47.4981695],[-.5698943,47.49772],[-.5688858,47.4966472],[-.5647874,47.4946755],
  [-.5655169,47.4938926],[-.5678129,47.4940231],[-.5694437,47.4943856],[-.5706453,47.4933127],
  [-.5717826,47.4929067],[-.5746794,47.4928922],[-.576632,47.4938346],[-.5776834,47.4939941],
  [-.5818677,47.4990103]
 ].map(p=>plan(p)),2000,'herbe'))
 // L'emprise du parc du végétal est traitée au sol par solAviation.
 if(an&&an<=2000)zones.push(polygone([
  [-.575,47.496],[-.575,47.504],[-.566,47.504],[-.566,47.496]
 ].map(p=>plan(p)),2000,'perriere'))
 if(an&&an<=1990) cour([-.56636238,47.4715605],-42.7,an<=1965?
  [[-73,-69],[60,-69],[60,84],[-73,84]]:
  [[-73,-69],[60,-69],[60,38],[30,61],[1,84],[-73,84]],1990,an<1910?'herbe':'paves')
 if(an&&an<=1965)cour([-.537549,47.4696111],31,[[-115,-138],[130,-138],[121,131],[-110,147]],1965,'paves')
 const contient=(x,y)=>zones.some(z=>z.dans(x,y))
 function garder(f){
  if(f.bounds){
   const [x,y,X,Y]=f.bounds
   return !contient((x+X)/2,(y+Y)/2)
  }
  if(f.xy?.length){
   const [x,y]=f.xy[0],[X,Y]=f.xy[f.xy.length-1]
   return !contient((x+X)/2,(y+Y)/2)
  }
  return !contient(f.X,f.Y)
 }
 function nettoyer(F){
  if(!zones.length)return
  for(const k of ['road','parking','square','urban','public','sport','industrial','landmark','tree','alley','stop']){
   if(F[k])F[k]=F[k].filter(garder)
  }
  if(F.highways)for(const k of ['flat','model'])if(F.highways[k])F.highways[k]=F.highways[k].filter(garder)
  const rue=F.street
  if(rue)for(const k of ['all','roads','paths','sidewalks','plazas','medians','refuges','signs','cross','parking','paved','extra','equipment']){
   if(rue[k])rue[k]=rue[k].filter(garder)
  }
 }
 function sol(c){
  if(!zones.length)return
  c.save()
  for(const z of zones){
   if(z.usage==='perriere')continue
   c.fillStyle=z.usage==='herbe'?'#adca85':'#d6c6ab'
   c.beginPath()
   for(let i=0;i<z.points.length;i++){
    const [x,y]=z.points[i]
    if(i===0)c.moveTo(x,y)
    else c.lineTo(x,y)
   }
   c.closePath()
   c.fill()
  }
  c.restore()
 }
 return {contient,nettoyer,sol}
}
