import {riveMaine} from './quai.js'
import {drawRoads} from './voirie.js'
// The additional OSM linework is in the same local metre grid as the terrain.
// A failed or unsupported decompression leaves the vector tile roads available.
export class Roads {
 constructor(m){
  this.m=m;this.tram=[];this.index=new Map();this.tracks=new Map()
  if(!m.light)this.init()
 }
 init(){
  const m=this.m
  if(this.ready)return
  this.pending=true
  this.ready=this.load().catch(error=>{
   console.warn('Ouvrages',error)
   m.notice('Détail des ouvrages indisponible. Le plan de base reste accessible.')
  }).finally(()=>{this.pending=false;m.redraw()})
 }
 async load(){
  const req=await fetch('./data/ouvrages.bin')
  if(!req.ok)throw Error('ouvrages.bin')
  const rows=await new Response(req.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const bank=rows.findIndex(r=>r.kind==='wall'&&r.id===733654337)
  if(bank>=0)rows.splice(bank,1,...riveMaine(rows[bank]))
  const spans=new Map()
  for(const r of rows)if(r.kind==='bridge'){
   let len=0
   for(let i=1;i<r.xy.length;i++)len+=Math.hypot(r.xy[i][0]-r.xy[i-1][0],r.xy[i][1]-r.xy[i-1][1])
   spans.set(r.id,len)
  }
  this.grass=new Path2D()
  for(const r of rows){
   if(r.kind==='grass'){
    this.grass.moveTo(...r.xy[0]);for(let j=1;j<r.xy.length;j++)this.grass.lineTo(...r.xy[j])
    this.grass.closePath();continue
   }
   if(r.kind==='apron')r.span=spans.get(r.id)
   let a=1e6,b=1e6,c=-1e6,d=-1e6
   for(const [x,y] of r.xy){
    a=Math.min(x,a);b=Math.min(y,b);c=Math.max(x,c);d=Math.max(y,d)
   }
   for(let i=Math.floor((a-24)/750);i<=Math.floor((c+24)/750);i++)
    for(let j=Math.floor((b-24)/750);j<=Math.floor((d+24)/750);j++){
     const tile=i*1024+j
     if(!this.index.has(tile))this.index.set(tile,[])
     this.index.get(tile).push(r)
    }
   if(r.rail==='tram'&&r.z)this.tram.push(r)
   // Une recherche de hauteur ne retient que les segments à moins de 4 m.
   // Les cellules de 64 m se recouvrent de 4 m pour ne manquer aucun bord.
   // Conserver l’ordre du fichier départage les distances égales comme avant.
   if(r.rail&&r.z)for(let k=1;k<r.xy.length;k++){
    const [x,y]=r.xy[k-1],[u,v]=r.xy[k]
    const segment={r,k,x,y,dx:u-x,dy:v-y}
    for(let i=Math.floor((Math.min(x,u)-4)/64);i<=Math.floor((Math.max(x,u)+4)/64);i++)
     for(let j=Math.floor((Math.min(y,v)-4)/64);j<=Math.floor((Math.max(y,v)+4)/64);j++){
      const key=i*65536+j
      if(!this.tracks.has(key))this.tracks.set(key,[])
      this.tracks.get(key).push(segment)
     }
   }
  }
  this.loaded=true;this.m.tileVersion++;this.m.redraw()
 }
 select([a,b,c,d]){
  if(!this.loaded||this.m.s<.045||this.m.layers.light)return null
  const lines=new Set()
  for(let i=Math.floor(a/750);i<=Math.floor(c/750);i++)
   for(let j=Math.floor(b/750);j<=Math.floor(d/750);j++)
    for(const r of this.index.get(i*1024+j)||[])lines.add(r)
  const list=[...lines]
  return {
   flat:list.filter(r=>!['wall','deck','apron'].includes(r.kind)),
   model:list.filter(r=>r.kind==='bridge'||r.kind==='deck'||r.kind==='wall'||r.kind==='apron'||r.kind==='tunnel'||r.kind==='covered'||r.z)
  }
 }
 draw(ctx,F,volume){
  if(!F.highways)return
  const m=this.m
  if(F.street)m.streets.base(ctx,F.street)
  drawRoads(ctx,F.highways.flat,m.s,volume,{tramDetails:!!(m.layers.trams&&!m.layers.photo&&m.s>=.92&&(m.tramGround||m.transit?.sim?.rails?.length)),model:F.highways.model,street:F.street,recorded:m.layers.recorded&&!!F.street,after:F.street?()=>m.streets.paint(ctx,F.street,volume):null,cut:m.layers.cutaway,bridges:F.bridge||[],moving:m.moving,materials:m.layers.textures&&m.model.materials})
 }
 // A tram car samples its own position at each articulation. Use the same
 // vertical datum as the bridge renderer, fading to the track at either end.
 track(x,y,all=false){
  let best=16,value,weight
  const close=this.tracks.get(Math.floor(x/64)*65536+Math.floor(y/64))
  if(!close)return null
  for(const {r,k:j,x:a,y:b,dx,dy} of close){
   if(!all&&r.rail!=='tram')continue
   const f=((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),t=Math.max(0,Math.min(1,f))
   const d=(x-a-dx*t)**2+(y-b-dy*t)**2
   if(d<best){
    best=d;value=r.z[j-1]+t*(r.z[j]-r.z[j-1]);weight=Math.min(1,(16-d)/9)
    if(r.blend&&!r.graded)weight*=1-r.blend[j-1]-t*(r.blend[j]-r.blend[j-1])
   }
  }
  if(value==null)return null
  const m=this.m
  if(weight<.003)return null
  return (m.layers.relief?(value-m.model.get(x,y))*m.exaggeration:5.5)*weight+.14
 }
}
