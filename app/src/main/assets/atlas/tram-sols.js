import {dalles} from './tram-dalles.js'
// Les bordures sont calculées sur l'union des voies. Une emprise peut donc
// suivre un aiguillage, englober deux voies ou contenir un îlot sans raccord.
let surfaces
function prepare(){
 return dalles.map(([type,...rings])=>{
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(let i=0;i<rings[0].length;i+=2){
   const x=rings[0][i]/100,y=rings[0][i+1]/100
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  return {type,rings,l,r,t,b}
 })
}
function path(part){
 if(part.p)return part.p
 const p=new Path2D()
 for(const a of part.rings){
  p.moveTo(a[0]/100,a[1]/100)
  for(let j=2;j<a.length;j+=2)p.lineTo(a[j]/100,a[j+1]/100)
  p.closePath()
 }
 return part.p=p
}
const colors=['#b8b8b3','#9abd70','#bdafa1']
const tiles=[]
function material(k){
 if(tiles[k])return tiles[k]
 const tile=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(192,192):globalThis.document?.createElement('canvas')
 if(!tile)return
 tile.width=tile.height=192
 const c=tile.getContext('2d')
 c.fillStyle=colors[k];c.fillRect(0,0,192,192)
 let h=2307
 const f=()=>((h=Math.imul(1664525,h)+1013904223>>>0)>>>8)/16777216
 if(k===2){
  // Pavés en quinconce, petit chanfrein côté lumière et joints sable.
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
   const x=i*24+j%2*12,y=j*12
   c.fillStyle=['#bcad9e','#b9ac9d','#c3b4a4','#bfb09e'][f()*4|0];c.fillRect(x,y,24,12)
   c.fillStyle='#594d403b';c.fillRect(x,y,24,1);c.fillRect(x,y,1,12)
   c.fillStyle='#fff9da46';c.fillRect(x,y+1,24,1)
  }
 }
 for(let i=0;i<4300;i++){
  const x=f()*192,y=f()*192
  c.fillStyle=f()<.5?(k===1?'#41653536':'#46433722'):(k===1?'#def39853':'#fffee632')
  if(k===1){
   c.fillRect(x,y,1.3,1+f()*3)
   c.fillRect(x+1.15,y-.65,1.2,1.4)
  }else c.fillRect(x,y,.72+f()*1.25,1.3)
 }
 return tiles[k]=tile
}
export function solsTram(m,radius,rails){
 const {X,Y,c,s}=m
 if(!surfaces)surfaces=prepare()
 const local=surfaces.filter(o=>o.l<X+radius&&o.r>X-radius&&o.t<Y+radius&&o.b>Y-radius)
 if(!local.length)return
 c.save();c.lineJoin='round';c.setLineDash([])
 for(let k=0;k<3;k++){
  const members=local.filter(o=>o.type===k)
  if(!members.length)continue
  let paint=colors[k]
  if(s>3&&m.layers.textures!==false&&c.createPattern){
   const tile=material(k)
   if(tile){
    const p=c.createPattern(tile,'repeat'),scale=(k===2?3.2:5.25)/tile.width
    if(p){const a=Math.SQRT1_2*scale;p.setTransform({a,b:a,c:-a,d:a,e:0,f:0});paint=p}
   }
  }
  c.fillStyle=paint;c.strokeStyle='#756f659c';c.lineWidth=.25
  const area=new Path2D()
  for(const a of members){
   const p=path(a)
   if(!k)c.stroke(p)
   c.fill(p,'evenodd')
   if(!k&&s>=4)area.addPath(p)
  }
  // Les joints transversaux restent dans le béton et disparaissent sous
  // les pavés et le gazon. Le masque conserve la peinture des croisements.
  if(!k&&s>=4){
   c.save();c.clip(area,'evenodd');c.strokeStyle='#635e524e';c.lineCap='butt'
   c.setLineDash([.045,2.7]);c.lineWidth=3.16
   for(const a of rails)c.stroke(a.p)
   c.restore()
  }
 }
 c.restore()
}
