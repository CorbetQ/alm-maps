import {contourNatif} from './voirie-native.js'
import {grainRoute} from './enrobe.js'
import {rapide,sections} from './corridors.js'
import {floorKind,drawBlocks,layCourse} from './parvis.js'
// Tangent fillets and roundabout surfaces. Coordinates are atlas metres.
// One non-zero path preserves enclosed refuges, medians and covered entrances.
const outlines=new WeakMap()
const asphaltTables=new WeakMap()
// Même courbe pour le remplissage et pour les deux rives, y compris les îlots.
// Les découpes des cellules sont immuables pour ne jamais ouvrir de fente.
export function contour(p,r,ring,bord){
 const n=ring.length-(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?1:0)
 if(n<3||contourNatif(p,r,ring,bord,n))return
 contourClassique(p,r,ring,bord,n)
}
export function contourClassique(p,r,ring,bord,n){
 const [x,y,u,v]=r.cell||[]
 const seam=(a,b)=>a[0]===b[0]&&(b[0]===x||b[0]===u)||a[1]===b[1]&&(b[1]===y||b[1]===v)
 let start
 for(let i=0;i<n;i++){
  const a=ring[(i+n-1)%n],b=ring[i],c=ring[(i+1)%n]
  const cut=seam(a,b),dx=a[0]-b[0],dy=a[1]-b[1],ex=c[0]-b[0],ey=c[1]-b[1]
  const l=Math.hypot(dx,dy),h=Math.hypot(ex,ey)
  // Le retrait du sommet au milieu du raccord de Bézier vaut
  // d * sqrt((1 + cos(angle intérieur)) / 8).
  // Les deux réglages limitent le retrait à 20 cm et laissent au
  // moins 14 % du segment rectiligne. Aucun congé sur un joint de tuile.
  let d=0
  if(!r.raccord&&!cut&&!seam(b,c)&&l>.05&&h>.05){
   const cos=(dx*ex+dy*ey)/(l*h)
   if(cos<=.65&&cos>-.99998)d=Math.min(.43*l,.43*h,2.4,.2*Math.sqrt(8/(1+cos)))
  }
  const X=b[0]+(d?dx*d/l:0),Y=b[1]+(d?dy*d/l:0)
  if(!i){p.moveTo(X,Y);start=[X,Y]}
  else if(bord&&cut)p.moveTo(X,Y)
  else p.lineTo(X,Y)
  if(d)p.quadraticCurveTo(b[0],b[1],b[0]+ex*d/h,b[1]+ey*d/h)
 }
 if(!bord)p.closePath()
 else if(!seam(ring[n-1],ring[0]))p.lineTo(...start)
}
function edgeOf(r){
 let p=outlines.get(r)
 if(p)return p
 p=new Path2D()
 for(const ring of [r.xy,...r.holes||[]])if(ring.length>2)contour(p,r,ring,true)
 outlines.set(r,p)
 return p
}
export function asphaltPath(surfaces){
 let path=asphaltTables.get(surfaces)
 if(path)return path
 path=new Path2D()
 for(const r of surfaces||[])for(const xy of [r.xy,...r.holes||[]])if(xy.length>2)contour(path,r,xy,false)
 if(surfaces)asphaltTables.set(surfaces,path)
 return path
}
function line(c,p,w,col){
 c.lineWidth=w;c.strokeStyle=col;c.stroke(p)
}
// Dominant materials and distinctive concentric features reviewed against
// the IGN crops. Widened running aprons remain at street level.
const paving=new Set([45,84,87,133,144,148,174,178,179,225,263,324,332,336,353,357,364,365,381,384,393,400,415,416,417,424,426,428,434,452])
const planted=new Set([0,12,17,19,21,53,57,74,79,85,93,97,101,104,108,109,118,121,138,184,187,193,194,204,217,221,229,232,234,236,252,259,268,274,280,282,291,296,301,312,314,325,338,347,356,387,389,390,397,403,405,406,425,429,431,442])
const hardApron={12:.75,17:.75,97:.76,109:.75,138:.66,184:.87,219:.735,232:.83,234:.8,259:.73,280:.66,296:.86,325:.77,338:.86,387:.77,405:.88,406:.68,429:.78,442:.79}
const mini={66:[2.55,'#ac8a7b',1.8],435:[0,null,0],437:[2.25,'#f5f2e7',.66],454:[1.65,'#efeee7',2.4]}
function disc(c,z,col){
 c.beginPath();c.arc(0,0,z,0,Math.PI*2);c.fillStyle=col;c.fill()
}
function pattern(c,id,z,s){
 if(id===31){
  disc(c,z-.42,'#b1afb0');disc(c,z*.785,'#99999d')
  for(const [a,b,t]of [[-11,-12,1.8],[-7,-9,2],[-13,-5,2],[-11,8,2],[-7,12,1.8],[11,10,2.1],[14,7,1.2]]){
   c.beginPath();c.arc(a,b,t,0,Math.PI*2);c.fillStyle='#779861';c.fill()
  }
  for(const [a,b]of [[1,14],[-7,6],[7,10],[-5,1]]){
   c.beginPath();c.moveTo(-2,-2);c.lineTo(a,b);c.lineWidth=.82;c.strokeStyle='#606778';c.stroke()
   c.lineWidth=.48;c.strokeStyle='#f0f3f6';c.stroke()
  }
 }
 if(id===74){
  for(const [m,a,b]of [[.55,.88,1.5],[.82,1.02,1.65],[.74,.61,1.15],[.59,3.8,4.4],[.76,3.8,4.4]]){
   c.beginPath();c.arc(0,0,z*m,a,b);c.lineWidth=.89;c.strokeStyle='#e7d9bb';c.stroke()
  }
 }
 if(id===11||id===418)disc(c,z-.18,'#ae8078')
 if(id===411||id===320||id===321||id===379)disc(c,z,'#f3f2e8')
 const ratio=hardApron[id]
 if(ratio){
  c.beginPath();c.arc(0,0,z*(1+ratio)/2,0,Math.PI*2)
  c.lineWidth=z*(1-ratio);c.strokeStyle='#c9c1b6';c.stroke()
  if(s>3){c.setLineDash([.045,.76]);c.strokeStyle='#9f998e';c.stroke();c.setLineDash([])}
 }
 if(id===140||id===219){
  // Stylised clustered planting on the heavily wooded centres.
  const scale=z*(ratio||.94)
  for(const [a,b,r]of [[.04,-.55,.38],[-.42,-.19,.41],[.38,-.16,.41],[-.3,.44,.37],[.27,.45,.39],[.04,.02,.4]]){
   c.beginPath();c.arc(a*scale,b*scale,r*scale,0,Math.PI*2);c.fillStyle=b>.2?'#669757':'#78a962';c.fill()
   c.lineWidth=.12;c.strokeStyle='#699659';c.stroke()
  }
 }
}

function center(c,r,s,level){
 const [x,y]=r.center,z=r.radius,id=Number(r.id.slice(1)),grass=r.material==='grass'||planted.has(id),stone=r.material==='stone'||paving.has(id)
 c.save();c.translate(x,y)
 c.beginPath();c.arc(0,0,z,0,Math.PI*2)
 if(mini[id]){
  const [radius,color,dash]=mini[id]
  if(level){
   disc(c,z,level.startsWith('rgb')?'rgb(0,0,0)':level)
   if(radius)disc(c,radius,level.startsWith('rgb')?'rgb(3,3,3)':level)

  }else{
   disc(c,z+.02,'#9aa8b0')
   if(radius)disc(c,radius,color)
   c.beginPath();c.arc(0,0,z-.08,0,Math.PI*2)
   c.strokeStyle='#faf9e9';c.lineWidth=dash ? .14 : .24
   if(dash)c.setLineDash([dash,dash*.69])
   c.stroke();c.setLineDash([])
   if(id===66){c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke()}
  }
  c.restore();return
 }
 if(level){
  c.fillStyle=level;c.fill();c.restore();return
 }
 const tone=grass?['#a8c96e','#8dba6d']:stone?['#e3dace','#cbbeb1']:r.material==='earth'?['#c5ad84','#b29c71']:['#c2bb9d','#acb58c']
 const g=c.createLinearGradient(-z,-z,z,z)
 g.addColorStop(0,tone[0]);g.addColorStop(1,tone[1])
 c.fillStyle=g;c.fill()
 c.clip()
 if(s>3){
  let seed=Math.floor((x*x+y*y)%4294967296)
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const n=Math.min(2500,Math.floor(z*z*9))
  for(let i=0;i<n;i++){
   const a=rand()*6.2832,u=Math.sqrt(rand())*z,v=.04+rand()*.16
   c.fillStyle=rand()<.5?'rgba(246,247,205,.18)':'rgba(48,49,26,.1)'
   c.fillRect(Math.cos(a)*u,Math.sin(a)*u,v,.094)
  }
  if(stone){
   c.beginPath();c.lineWidth=.038;c.strokeStyle='#a79e91'
   for(let b=.4;b<z;b+=.48){
    c.moveTo(b,0);c.arc(0,0,b,0,Math.PI*2)
   }
   c.stroke()
  }
 }
 pattern(c,id,z,s)
 c.beginPath();c.arc(0,0,z,0,Math.PI*2)
 c.strokeStyle='#746f67';c.lineWidth=.56;c.stroke()
 c.strokeStyle='#ece3d1';c.lineWidth=.43;c.stroke()
 if(s>3.9){
  c.setLineDash([.038,.78]);c.strokeStyle='#9d978b';c.stroke();c.setLineDash([])
 }
 c.restore()
}
export function drapeAsphalt(c,f,grade){
 const tone=n=>grade?'rgb('+n+','+n+','+n+')':'#fff'
 c.save();c.fillStyle=tone(0);c.fill(asphaltPath(f.surfaces),'nonzero')
 for(const r of f.medians||[])center(c,r,0,tone(14))
 c.restore()
}
function surface(c,p,s,ink,items,couloirs,grain){
 c.save();c.lineCap='butt';c.fillStyle='#9aa8b0';c.fill(p,'nonzero')
 c.clip(p,'nonzero')
 const exceptions=[]
 for(const a of items){
  const r=a.r
  if(r.rail)continue
  if(r.surface&&r.surface!=='asphalt'&&r.surface!=='paved'){
   const mat=floorKind(r.surface)
   if(mat!=='mineral')exceptions.push([a,mat])
  }
  // Un même enrobé se prolonge à travers les changements de classement.
  // Seules les chaussées rapides conservent leur teinte cartographique.
  if(a.k>=7&&!(couloirs&&rapide(a.r)&&sections(a.r)))line(c,a.path,a.w+.1,a.k===8?'#63768a':'#72879a')
 }
 if(grain)grain(p)
 else if(ink&&s>1.8){
  const tile=ink('enrobe')
  if(tile){
   c.globalAlpha=.155*Math.max(0,Math.min(1,(s-1.8)/2))
   c.fillStyle=tile;c.fill(p,'nonzero')
   c.globalAlpha=1
  }
 }
 if(s>4){
  c.lineCap='round'
  for(const a of items){
   if(a.w<3.4||a.k<7||a.r.round||a.r.surface&&a.r.surface!=='asphalt'||a.r.rail)continue
   line(c,a.path,a.w*.7,'rgba(64,72,76,.028)')
  }
 }
 // Les matériaux cartographiés sont posés après l’enrobé, jamais
 // recouverts par celui-ci. Le masque commun garde la forme des carrefours.
 if(!grain&&ink&&s>3.5)drawBlocks(c,p,'asphalt',0,s,'nonzero')
 if(exceptions.length){
  const palette={ground:'#cebda1',gravel:'#d5c7ae',grass:'#abc680',grass_paver:'#bbc392',slabs:'#c4c2b9',wood:'#c9ae89',cobble:'#b7afa9',pavers:'#c7bcb0'}
  c.save();c.lineCap='round'
  // Un seul sens de pose par point au raccord de deux voies. Le fond
  // opaque de la branche qui continue masque les joints de la précédente.
  exceptions.sort((a,b)=>a[0].w-b[0].w||a[0].r.uid-b[0].r.uid)
  for(const [a,mat] of exceptions){
   line(c,a.path,a.w+.44,palette[mat]||'#c3bdb3')
   if(ink&&s>3)layCourse(c,a.r,a.path,a.w+.44,s,mat)
  }
  c.restore()
 }
 c.restore()
}
const rims=new WeakMap()
function exposed(r){
 if(rims.has(r))return rims.get(r)
 const p=new Path2D()
 for(const a of r.lisiere||[]){
  if(a.length<2)continue
  p.moveTo(...a[0])
  for(let i=1;i<a.length;i++)p.lineTo(...a[i])
 }
 rims.set(r,p)
 return p
}
function curb(c,edge,s){
 // Profil entièrement découpé par le domaine routier. À courte
 // distance, lire successivement la rigole et le chanfrein de la rive.
 if(s>3)line(c,edge,1.12,'rgba(43,56,66,.13)')
 line(c,edge,Math.max(.76,1.26/s),'rgba(56,70,80,.51)')
 line(c,edge,Math.max(.62,1.05/s),'#b2b8b8')
 if(s>4.5){
  line(c,edge,.415,'#777e7e')
  line(c,edge,.34,'#e6decb')
  if(s>7){
   // La longueur de pose reste métrique, le filet est adouci au zoom.
   const j=Math.max(.034,.49/s)
   c.setLineDash([j,1.04-j]);line(c,edge,.59,'rgba(66,78,83,.51)');c.setLineDash([])
  }
 }
 line(c,edge,Math.max(.095,.58/s),'#737f83')
}
export function drawAsphalt(c,f,s,ink,items,couloirs=false){
 const p=asphaltPath(f.surfaces),grain=grainRoute(c,s,ink)
 c.save();c.lineCap='butt';c.lineJoin='round'
 surface(c,p,s,ink,items,couloirs,grain)
 c.save();c.clip(p,'nonzero')
 const anciens=[],nouveaux=[]
 for(const r of f.surfaces)if(r.appui)(r.raccord?nouveaux:anciens).push(r)
 // Les nouveaux ajouts sont mutuellement disjoints. Un masque inverse
 // efface la bordure intérieure sans repasser la texture du raccord.
 c.save()
 if(nouveaux.length){
  const outside=new Path2D()
  outside.rect(-65536,-65536,131072,131072)
  outside.addPath(asphaltPath(nouveaux))
  c.clip(outside,'evenodd')
 }
 for(const r of f.surfaces)if(!r.appui)curb(c,edgeOf(r),s)
 // Les retouches des traversées antérieures peuvent se chevaucher.
 // Leur remplissage commun conserve les revêtements spéciaux.
 if(anciens.length){
  surface(c,asphaltPath(anciens),s,ink,items,couloirs,grain)
  for(const r of anciens)if(r.lisiere?.length)curb(c,exposed(r),s)
 }
 c.restore()
 for(const r of nouveaux)if(r.lisiere.length)curb(c,exposed(r),s)
 c.restore()
 for(const r of f.medians||[])center(c,r,s)
 c.restore()
}
export {raccordsPlan} from './raccords-chaussee.js'
