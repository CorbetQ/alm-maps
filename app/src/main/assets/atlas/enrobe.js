import {enrobe,plaque,tuileCanvas} from './parements.js'
// Un seul repère métrique pour la chaussée, les bretelles et les tabliers.
// Arrivée progressive du grain au zoom de quartier, sans modifier la peinture.
export const opacite=s=>Math.min(.46,Math.max(0,(s-1.8)*.16))
export const bitume=r=>!r.rail&&r.k>=3&&(!r.surface||r.surface==='asphalt'||r.surface==='paved')
export function grainRoute(c,s,actif){
 const alpha=opacite(s)
 if(!actif||!alpha||typeof document==='undefined'&&!globalThis.OffscreenCanvas)return
 const tile=enrobe(c)
 if(!tile)return
 return p=>{
  const opacity=c.globalAlpha
  c.globalAlpha=opacity*alpha;c.fillStyle=tile
  if(p)c.fill(p,'nonzero');else c.fill()
  c.globalAlpha=opacity
 }
}
// Table par teinte de support, commune à toutes les faces d'une projection.
// Le raster de survol est en ABGR, les couleurs des ouvrages en RVB.
export function grainTablier(s,hex){
 const alpha=opacite(s)
 if(!alpha)return
 const t=plaque('enrobe',Math.max(2.8,s))
 if(!t)return
 const cache=new Map()
 return base=>{
  if(cache.has(base))return cache.get(base)
  const couleurs=new Uint32Array(256)
  const canal=(v,d)=>Math.min(255,Math.max(0,Math.round(v+(d-v)*alpha)))
  for(let i=0;i<256;i++){
   const k=i-128
   const c=canal(base>>16,132+k)<<16|canal(base>>8&255,147+k)<<8|canal(base&255,159+k)
   couleurs[i]=hex(c,1)
  }
  const {data,facteur,taille,masque}=t
  const lookup=(x,y)=>couleurs[data[(Math.floor(x*facteur)&masque)+(Math.floor(y*facteur)&masque)*taille]]
  cache.set(base,lookup)
  return lookup
 }
}

// Une seule case de 200 × 200 px dans la page de textures de la promenade.
// Le fragment doit moduler sa couleur de base, d'où cette version neutre.
export function plaqueTablier(page){
 return page.piece('ouvrage-enrobe',192,192,(c,w,h)=>{
  c.fillStyle='#c8c8c8';c.fillRect(0,0,w,h)
  c.globalAlpha=.62;c.drawImage(tuileCanvas('enrobe',0xc8c8c8),0,0,w,h)
 })
}
function coupe(points,k,bord,sens){
 const out=[]
 let a=points.at(-1),d=(a[k]-bord)*sens
 for(const b of points){
  const e=(b[k]-bord)*sens
  if(d*e<0){
   const f=d/(d-e)
   const p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
   p[k]=bord
   out.push(p)
  }
  if(e>=0)out.push(b)
  a=b;d=e
 }
 return out
}
// La page de textures contient aussi des façades et ne doit pas boucler.
// Fractionner seulement les triangles qui traversent la limite d'un motif.
// Chaque triangle reste dans son plan, même sur une rampe oblique.
export function dalleRoutiere(z,a,b,c,d,base,uv){
 const [u,v,U,V]=uv,s=(U-u)/12,t=(V-v)/12
 const ton=[((base>>16)*.54+132*.46)/200,((base>>8&255)*.54+147*.46)/200,((base&255)*.54+159*.46)/200]
 for(const face of [[a,b,c],[c,d,a]]){
  const x0=Math.floor(Math.min(face[0][0],face[1][0],face[2][0])/12)*12
  const y0=Math.floor(Math.min(face[0][1],face[1][1],face[2][1])/12)*12
  const x1=Math.max(face[0][0],face[1][0],face[2][0]),y1=Math.max(face[0][1],face[1][1],face[2][1])
  for(let x=x0;x<x1;x+=12){
   let band=x>x0?coupe(face,0,x,1):face
   if(x1>x+12)band=coupe(band,0,x+12,-1)
   if(band.length<3)continue
   for(let y=y0;y<y1;y+=12){
    let ring=y>y0?coupe(band,1,y,1):band
    if(ring.length>=3&&y1>y+12)ring=coupe(ring,1,y+12,-1)
    if(ring.length<3)continue
    const coords=ring.map(p=>[u+(p[0]-x)*s,v+(p[1]-y)*t])
    for(let i=2;i<ring.length;i++)z.tri(ring[0],ring[i-1],ring[i],ton,2,coords[0],coords[i-1],coords[i])
   }
  }
 }
}

// Les reprises d'échangeurs sont tracées dans des repères locaux tournés
// ou mis à l'échelle. Reporter uniquement le chemin d'enrobé dans le repère
// de la carte. La matrice du motif partagé ne change jamais.
export function grainLocal(c,s,actif){
 const alpha=opacite(s)
 if(!actif||!alpha)return
 const tile=enrobe(c)
 if(!tile||!c.getTransform)return
 const world=c.getTransform()
 let local
 return (path,trait=false)=>{
  local??=world.inverse().multiply(c.getTransform())
  const p=new Path2D()
  p.addPath(path,local)
  c.save();c.setTransform(world);c.globalAlpha*=alpha
  if(trait){
   c.lineWidth*=Math.hypot(local.a,local.b)
   c.strokeStyle=tile;c.stroke(p)
  }else{
   c.fillStyle=tile;c.fill(p)
  }
  c.restore()
 }
}
