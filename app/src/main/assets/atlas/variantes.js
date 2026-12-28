// Les 41 emprises IGN restent dans leurs tuiles. Seuls les 26 contours OSM
// complètent la collecte, avec l'identifiant entier du chemin d'origine.
import {modeles} from './variantes-blender.js'

const table=new Map(modeles.map(v=>[v.id,v]))
const ajouts=modeles.filter(v=>v.osm)
const noms={'Atoll':'Pavillon de l’Atoll','Halles':'Halle','Châteaux d’eau':'Château d’eau','Cuves et réservoirs':'Cuve ou réservoir'}
export const variante=id=>table.get(id)

export function ajouterEmprises(atlas,rect,F,Trace){
 const [x0,y0,x1,y1]=rect
 for(const o of ajouts){
  if(o.x<x0-28||o.x>x1+28||o.y<y0-28||o.y>y1+28)continue
  const cache=atlas._emprises??=new Map()
  let f=cache.get(o.id)
  if(!f){
   const ring=o.ring.map(([x,y])=>({x,y}))
   ring.push({...ring[0]})
   const xx=ring.map(p=>p.x),yy=ring.map(p=>p.y)
   const b=[Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)]
   const p={osm:o.osm,n:noms[o.kind],m2:o.m2,a:o.z,h:o.h,u:o.kind==='Atoll'?'Commercial':'Industriel'}
   if(o.key==='o474')p.rayonToit=14.05
   else if(['o427','o433','o434','o435','o439','o446'].includes(o.key))p.rayonToit=11.2
   f=new Trace(p,[ring],b,o.x,o.y,o.id,3)
   cache.set(o.id,f)
  }
  const [l,t,r,b]=f.b
  if(r+9>=x0&&l-9<=x1&&b+9>=y0&&t-9<=y1)(F.bati??=[]).push(f)
 }
}

// Lecture locale et synchrone. Tableau d'entiers 16 bits en petit-boutiste.
// Nombre de sommets, triplets xyz en cm, puis indices abc et mot de matériau.
// Le cache est borné pour les longues promenades sur les appareils modestes.
const cache=new Map()
function decode(o){
 if(cache.has(o.id))return cache.get(o.id)
 const raw=atob(o.mesh),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 const a=new Int16Array(bytes.buffer),end=1+3*a[0],colors=[]
 for(let i=end+3;i<a.length;i+=4){
  const k=a[i]&2047
  if(colors[k]!==undefined)continue
  const c=o.palette[k&15],t=(k>>4)/100
  const component=b=>Math.min(255,Math.round((c>>b&255)*t))
  colors[k]=component(16)<<16|component(8)<<8|component(0)
 }
 const v={a,end,colors}
 if(cache.size>=20)cache.delete(cache.keys().next().value)
 cache.set(o.id,v)
 return v
}
const etroit=new Map([['o404',3.24],['o374',3.31],['o102',6.98],['o103',6.98],['o104',6.98],['o105',6.98]])
function socle(z,o,f){
 if(!z.footprint)return
 const r=etroit.get(o.key)
 if(r)z.footprint(Array.from({length:36},(_,j)=>[o.x+r*Math.cos(j*Math.PI/18),o.y+r*Math.sin(j*Math.PI/18)]))
 else z.footprint(...f.lines.map(ring=>ring.map(p=>[p.x,p.y])))
}
export function variantes(z){
 const done=[],old=z.code
 if(!z.m.layers.buildings||z.m.layers.roofs===false)return done
 for(const f of z.F.bati||[]){
  const o=table.get(f.id)
  if(!o||done.includes(f.id))continue
  const b=f.b,r=Math.hypot(b[2]-b[0],b[3]-b[1])*.5+10
  if(z.aerial){
   if(!z.codes?.has(f.id)||!z.inView(f.X,f.Y,r,Math.max(46,f.p.h+15)))continue
   z.code=z.codes.get(f.id)
  }else if(!z.close(f.X,f.Y,(z.R||115)+r))continue
  const {a,end,colors}=decode(o)
  const base=z.level(o.x,o.y)
  const points=new Array(a[0])
  for(let i=1,j=0;i<end;i+=3,j++){
   const x=o.x+a[i]*.01,y=o.y+a[i+1]*.01
   // Les murs descendent jusqu'au sol même si le terrain est en pente.
   points[j]=[x,y,a[i+2]===0?Math.min(base,z.level(x,y))-.17:base+a[i+2]*.01]
  }
  const fin=!z.aerial||z.m.s>=2.1
  for(let j=end;j<a.length;j+=4){
   const flag=a[j+3]
   if(!fin&&flag&2048)continue
   z.tri(points[a[j]],points[a[j+1]],points[a[j+2]],colors[flag&2047])
  }
  if(!z.aerial)socle(z,o,f)
  done.push(f.id)
 }
 z.code=old
 return done
}

// Même projection des plans de toiture, triée de bas en haut. Les sommets
// du toit peuvent dépasser du socle, notamment sur les châteaux d'eau.
function toitures(o,detail){
 const mesh=decode(o),{a,end,colors}=mesh
 const key=detail?'fine':'simple'
 if(mesh[key])return mesh[key]
 const faces=[]
 for(let i=end;i<a.length;i+=4){
  const flag=a[i+3]
  if(!(flag&4096)||!detail&&(flag&2048))continue
  const p=1+3*a[i],q=1+3*a[i+1],r=1+3*a[i+2]
  faces.push([a[p+2]+a[q+2]+a[r+2],flag&2047,p,q,r])
 }
 faces.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const groups=[],cover=new Path2D()
 let last=-1,path
 for(const [,k,p,q,r] of faces){
  if(last!==k){
   last=k;path=new Path2D()
   groups.push(['#'+colors[k].toString(16).padStart(6,'0'),path])
  }
  for(const item of [path,cover]){
   item.moveTo(o.x+a[p]*.01,o.y+a[p+1]*.01)
   item.lineTo(o.x+a[q]*.01,o.y+a[q+1]*.01)
   item.lineTo(o.x+a[r]*.01,o.y+a[r+1]*.01)
   item.closePath()
  }
 }
 return mesh[key]={groups,cover}
}
export function variantesPlan(m,features){
 const c=m.c
 if(m.pitch||m.s<.48||m.moving||!m.layers.roofs||!m.layers.buildings||m.layers.heights||m.layers.light||m.layers.groundPhoto||m.layers.recorded)return
 for(const f of features){
  const o=table.get(f.id)
  if(!o)continue
  const {groups,cover}=toitures(o,m.s>=2.1)
  c.save();c.lineWidth=.4/m.s
  for(const [color,path] of groups){
   c.fillStyle=c.strokeStyle=color
   c.fill(path);c.stroke(path)
  }
  if(m.selected===f.id){
   c.fillStyle='rgba(12,155,134,.42)';c.fill(cover)
   c.strokeStyle='#006457';c.lineWidth=2/m.s;c.stroke(f.path)
  }
  c.restore()
 }
}
