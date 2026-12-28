// Géométrie des rives et fréquence d'eau JRC. Le dégradé n'est pas une bathymétrie.
import {fonds} from './lits/tuiles.js'
const cache=new Map()
function change(m){
 m.hydroRevision=(m.hydroRevision||0)+1
 m.redraw()
}
function charger(m,f){
 const key=f.lit
 if(!key||!fonds.has(key))return
 let r=cache.get(key)
 if(r){cache.delete(key);cache.set(key,r);return r}
 if(m.moving)return
 const img=new Image()
 r={};cache.set(key,r)
 img.src='./lits/'+key+'.webp'
 r.pending=img.decode().then(()=>{
  // Système de coordonnées du sol identique en plan, en survol et en promenade.
  const unit=f.side/(img.width-12)
  r.matrix=new DOMMatrix([unit,0,0,unit,f.west-6*unit,f.north-6*unit])
  r.img=img
  if(!m.eye&&!m.waterTimer)m.waterTimer=setTimeout(()=>{m.waterTimer=null;change(m)},65)
 }).catch(()=>{}) // L'aplat de secours et le tracé vectoriel restent utilisables.
 if(cache.size>12)cache.delete(cache.keys().next().value)
 return r
}
export function localiserLit(f,z,x,y,size,left,top){
 const level=z===14?12:10,n=2**(z-level)
 f.lit=level+'-'+Math.floor(x/n)+'-'+Math.floor(y/n)
 f.west=left-(x%n)*size;f.north=top-(y%n)*size;f.side=n*size
}
export function attendreLit(m,F){
 return Promise.all((F.water||[]).map(f=>charger(m,f)?.pending))
}
export function peindreLit(m,c,water){
 if(!water?.length)return
 c.save()
 c.lineWidth=.55/m.s
 let last
 for(const f of water){
  const r=charger(m,f)
  if(last!==r||!last){
   if(r?.img&&!r.pattern){
    r.pattern=c.createPattern(r.img,'no-repeat')
    r.pattern?.setTransform(r.matrix)
   }
   c.fillStyle=c.strokeStyle=r?.pattern||'#56b5ce'
   last=r
  }
  c.fill(f.path,'evenodd')
  if(f.p.s>6000)c.stroke(f.path)
 }
 c.restore()
}
export function ruisseaux(m,c,F){
 if(!F.river?.length)return
 c.save()
 c.lineCap=c.lineJoin='round'
 for(const f of F.river){
  // L'axe d'un cours d'eau déjà surfacique sert aux libellés, pas de trait médian.
  const w=f.p.k?Math.max(1.6/m.s,3):Math.max(.7/m.s,1.4)
  c.lineWidth=w
  c.strokeStyle=F.water?.length?'#54b7ce4d':'#65c3d6'
  c.stroke(f.path)
  if(w*m.s>=3){
   c.lineWidth=.45*w;c.strokeStyle='#329bc54d';c.stroke(f.path)
  }
 }
 c.restore()
}
async function emprise(id){
 if(!Number.isSafeInteger(id)||id<1)throw Error('Scénario incorrect')
 const r=await fetch('./crues/'+id+'.bin')
 if(!r.ok)throw Error('Scénario absent')
 const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
 return data.map(({bounds,rings})=>{
  const path=new Path2D()
  for(const a of rings){
   path.moveTo(a[0],a[1])
   for(let i=2;i<a.length;i+=2)path.lineTo(a[i],a[i+1])
   path.closePath()
  }
  return {bounds,path}
 })
}
export async function hydro(m,v,plane,send){
 const [ids,preview,gauge,revision]=v
 m.gauge=gauge?.length?{pt:plane(gauge),label:gauge[2]}:null
 const key=ids.join(',')+':'+preview
 m.hydroRequest=revision
 if(key===m.hydroKey){send('hydro',[revision,true]);return}
 // Masquer aussitôt les anciennes zones. Une réponse tardive ne peut pas les rétablir.
 m.hydroKey=null
 if(m.zones?.length){m.zones=[];change(m);m.crueModifiee?.()}
 try{
  const zones=(await Promise.all(ids.map(emprise))).flat()
  if(m.hydroRequest!==revision)return
  m.zones=zones;m.hydroKey=key;m.preview=preview
  if(zones.length){change(m);m.crueModifiee?.()}
  send('hydro',[revision,true])
 }catch(_){if(m.hydroRequest===revision)send('hydro',[revision,false])}
}
export function crue(m,c){
 if(!m.zones?.length)return
 const inv=c.getTransform().inverse()
 const pts=[[0,0],[c.canvas.width,0],[0,c.canvas.height],[c.canvas.width,c.canvas.height]]
 const xy=pts.map(([x,y])=>inv.transformPoint({x,y})),xs=xy.map(p=>p.x),ys=xy.map(p=>p.y)
 const l=Math.min(...xs),t=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys)
 c.save()
 c.fillStyle=m.preview?'rgba(75,97,209,.39)':'rgba(0,132,205,.43)'
 c.strokeStyle=m.preview?'#4144ad':'#005a9e'
 c.lineWidth=1.35/m.s
 c.lineJoin='round'
 for(const {bounds:[x,y,u,v],path} of m.zones){
  if(x>r||u<l||y>b||v<t)continue
  c.fill(path,'evenodd');c.stroke(path)
 }
 c.restore()
}
export function echelle(m,c,xy){
 if(!m.gauge)return
 const {pt,label}=m.gauge,[x,y]=xy(pt)
 if(!Number.isFinite(x+y)||x<-70||y<-70||x>m.w+70||y>m.h+70)return
 c.save()
 c.translate(x,y)
 c.fillStyle='#063c5b';c.strokeStyle='#ffffff';c.lineWidth=2.3
 c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.stroke()
 c.beginPath();c.moveTo(0,-6);c.lineTo(0,-18);c.stroke()
 c.font='bold 14px sans-serif';c.textAlign='center'
 const w=c.measureText(label).width+24
 c.beginPath();c.roundRect(-w/2,-48,w,31,11);c.fill();c.stroke()
 c.fillStyle='#ffffff';c.fillText(label,0,-27)
 c.restore()
}
