import {mouiller} from './saisons.js'
import {placetteBleuets} from './bleuets.js'
import {miniGiratoires} from './giratoires.js'
import {completerLimites} from './limites-voirie.js'
import {ajouterRaccords} from './raccords-chaussee.js'
import {implantations} from './tram-implantations.js'
import {nouveauxSupports} from './tram-releves.js'
import {nouvellesLampes} from './lampes-releves.js'
import {riveMaine} from './quai.js'
import {feuPont,dejaSurPont} from './carrefours-ponts.js'
import {bikeSlots} from './profil-voirie.js'
import {drapeAsphalt,asphaltPath} from './chaussees.js'
import {drawBlocks,floorKind,layCourse} from './parvis.js'
import {addDistrict} from './urban.js'
import {drawInk,drawMarkings} from './marques.js'
import {symbols,keepObject} from './mobilier.js'
import {linework,stroke,dash,offset,trace,texture} from './voirie.js'
import {drawSquares} from './parvis.js'
import {drawSigns} from './signalisation.js'
const ajouts=[...nouveauxSupports,...nouvellesLampes]
const base='./data/sols/',white='#fffcf0'
const fits=(b,r)=>b[0]<r[2]&&b[1]<r[3]&&b[2]>r[0]&&b[3]>r[1]
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const toRad=Math.PI/180,K=Math.cos(47.47*toRad),X0=6378137*(-.555)*toRad,Y0=6378137*Math.asinh(Math.tan(47.47*toRad))
function wms([x,y,u,v]){
 const box=[X0+x/K,Y0-v/K,X0+u/K,Y0-y/K].map(q=>q.toFixed(5)).join('%2C')
 return 'https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX='+box+'&WIDTH=1200&HEIGHT=1200&STYLES='
}
// Filtrer les cellules denses par blocs sans réordonner les couches.
const chunks=new WeakMap()
function localObjects(list,r,rows){
 let blocks=chunks.get(list)
 if(!blocks){
  blocks=[]
  for(let i=0;i<list.length;i+=160){
   const rec=list.slice(i,i+160),b=[Infinity,Infinity,-Infinity,-Infinity]
   for(const v of rec){const q=v.bounds
    b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[2]);b[3]=Math.max(b[3],q[3])
   }
   blocks.push([b,rec])
  }
  chunks.set(list,blocks)
 }
 for(const [b,group] of blocks)if(fits(b,r))for(const v of group)if(fits(v.bounds,r))rows.set(v.uid,v)
}
function grid(r,u){
 const a=[]
 for(let i=Math.floor(r[0]/u);i<=Math.floor(r[2]/u);i++)
  for(let j=Math.floor(r[1]/u);j<=Math.floor(r[3]/u);j++)a.push([i,j])
 return a
}
async function read(f){
 const r=await fetch(base+f)
 if(r.status===204&&f.endsWith('.bin'))return null
 if(!r.ok)throw Error('Ressource de voirie indisponible')
 return f.endsWith('.bin')?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json():r.json()
}
function photograph(url){
 return new Promise((ok,fail)=>{
  const im=new Image()
  const t=setTimeout(()=>{im.onload=null;im.onerror=null;fail()},12000)
  im.crossOrigin='anonymous'
  im.onload=()=>{clearTimeout(t);ok(im)}
  im.onerror=()=>{clearTimeout(t);fail()}
  try{im.src=url}catch(e){clearTimeout(t);fail(e)}
 })
}
function mask(W,T){
 const el=document.createElement('canvas');el.width=W;el.height=T
 return el.getContext('2d',{willReadFrequently:true})
}
const outline=new WeakMap()
function polygon(r){
 if(outline.has(r))return outline.get(r)
 const p=new Path2D()
 for(const d of r.visible?r.visible.flatMap(t=>[t.xy,...t.holes||[]]):[r.xy,...r.holes||[]]){
  if(!d.length)continue
  p.moveTo(...d[0])
  for(let i=1;i<d.length;i++)p.lineTo(...d[i])
  p.closePath()
 }
 outline.set(r,p)
 return p
}
function fill(c,r,color){
 c.fillStyle=color;c.fill(polygon(r),'evenodd')
}
function section(r,d,g=3.1){
 const p=new Path2D()
 offset(p,linework(r),d,g)
 return p
}
function surfaceColor(r){
 if(r.kind==='cycle')return '#a6bcb5'
 if(r.kind==='steps')return '#bcb6ae'
 if(r.surface==='grass')return '#b6ce91'
 if(/^(dirt|gravel|fine_gravel|compacted|ground|sand)$/.test(r.surface)||r.kind==='track'&&!r.surface)return '#decdb4'
 if(r.surface==='sett'||r.surface==='cobblestone'||r.surface==='unhewn_cobblestone')return '#c8c0b4'
 if(r.surface==='wood')return '#d6bb92'
 if(r.surface==='grass_paver')return '#b9c693'
 if(r.surface==='asphalt')return r.kind==='sidewalk'?'#d1cfca':'#c6c5be'
 return r.kind==='sidewalk'?'#e4dbcb':'#efe6d3'
}
function border(c,r,s){
 const {path,w}=linework(r)
 stroke(c,path,w+.22,r.kind==='sidewalk'?'#918b82':'#aaaba2')
}
function pathSkin(c,r,s,ink){
 const {path,w}=linework(r)
 const sidewalk=r.kind==='sidewalk'
 if(sidewalk||r.kind==='steps')stroke(c,path,w,'#fcf3dc')
 const width=Math.max(.4,w-(sidewalk?.25:0))
 stroke(c,path,width,surfaceColor(r))
 if(ink&&s>3.5){
  const key=r.surface==='asphalt'?'enrobe':r.surface==='paving_stones'?'pave-angers':r.surface==='sett'?'rue-voltaire':'trottoir'
  const mat=ink(key)
  if(mat){c.globalAlpha=.24;stroke(c,path,width,mat);c.globalAlpha=1}
 }
 if(ink&&s>3&&r.kind!=='steps')layCourse(c,r,path,width,s)
 if(r.kind==='steps'){
  c.lineCap='butt'
  const step=Math.max(.31,1.35/s),joint=Math.max(.041,.6/s)
  dash(c,path,width,'#887d70',joint,step-joint)
  c.lineDashOffset=-.06
  dash(c,path,width,'#faf1dd',joint,step-joint)
  c.lineDashOffset=0;c.lineCap='round'
 }
}
// L'extrémité d'une traversée et le refuge attenant partagent un nœud
// OSM. Les deux bandes podotactiles doivent tenir sur la même emprise.
const landingKey=p=>Math.round(p[0]*100)+':'+Math.round(p[1]*100)
function refugeEnds(rows){
 const map=new Map()
 for(const r of rows){
  const spine=r.spine||r.xy,first=spine[0],last=spine.at(-1)
  if(!first||!last)continue
  const depth=Math.hypot(first[0]-last[0],first[1]-last[1])
  const w=r.w||1.8
  const data={w,depth}
  map.set(landingKey(first),data);map.set(landingKey(last),data)
 }
 return map
}
function islands(c,f,s,ink){
 // Même extrémité que la réservation circulaire dans l'enrobé et le relief.
 c.save();c.lineJoin=c.lineCap='round'
 for(const r of f.refuges){
  const {path,w}=linework(r)
  if(r.area){
   fill(c,r,'#dfd7c8')
   if(ink)drawBlocks(c,polygon(r),floorKind(r.surface),r.bearing||0,s)
   stroke(c,polygon(r),.22,'#8e8a80');stroke(c,polygon(r),.14,'#fff5df')
  }else{
   stroke(c,path,w+.22,'#888780');stroke(c,path,w,'#fbf2df')
   stroke(c,path,Math.max(.35,w-.3),'#d9d1c5')
   if(ink)layCourse(c,r,path,Math.max(.35,w-.3),s)
  }
 }
 c.restore()
}
function tactile(c,r,s,mode,ends){
 const path=r.xy
 for(const end of [0,1]){
  const side=end?'End':'Start'
  const a=r['landing'+side]||path[end?path.length-1:0],b=path[end?path.length-2:1]
  if(!b)continue
  c.save();c.translate(...a);c.rotate(Math.atan2(a[1]-b[1],a[0]-b[0]))
  const ref=ends?.get(landingKey(path[end?path.length-1:0]))
  const w=Math.min(r.w||2.8,4,ref?.w||Infinity)
  if(ref&&ref.depth<1.78)c.scale(Math.max(.12,ref.depth/1.82),1)
  if(mode==='z'&&/^(lowered|flush|no)$/.test(r['kerb'+side])){
   const grad=c.createLinearGradient(-.35,0,1.08,0)
   grad.addColorStop(0,'#000');grad.addColorStop(1,'rgba(0,0,0,0)')
   c.fillStyle=grad;c.fillRect(-.35,-w/2,1.45,w)
  }
  if(mode==='view'&&r['tactile'+side]===true&&s>3.25){
   c.fillStyle='#938e81';c.fillRect(.31,-w*.45,.55,w*.9)
   c.fillStyle='#fff0c4';c.fillRect(.35,-w*.45+.05,.47,w*.9-.1)
   if(s>7){
    for(let i=0;i<5;i++)for(let j=-w*.45+.11;j<w*.45-.06;j+=.096){
     const u=.394+i*.094,v=j+(i%2)*.048
     c.beginPath();c.arc(u,v,.035,0,Math.PI*2);c.fillStyle='#978767';c.fill()
     c.beginPath();c.arc(u-.012,v-.012,.023,0,Math.PI*2);c.fillStyle='#fffcde';c.fill()
    }
   }
  }
  c.restore()
 }
}
function zebra(c,r,s){
 const a=linework(r),w=clamp(r.w||3,1,7)
 if(!r.marked)return
 if(r.style==='surface'){
  // A change of material, no evidence of a painted zebra.
  c.save();c.lineJoin='round'
  stroke(c,a.path,w,'#aba5a0')
  stroke(c,a.path,w-.16,'#bbb7b0')
  if(s>3)dash(c,a.path,w-.28,'#a49e99',Math.max(.052,.6/s),.37)
  c.restore();return
 }
 if(r.style==='dashes'||r.style==='lines'||r.style==='dots'){
  for(const sign of [-1,1]){
   const p=section(r,w*.46*sign,0)
   if(r.style==='lines')stroke(c,p,.17,white)
   else dash(c,p,.3,white,r.style==='dots'?.28:.65,.52)
  }
  return
 }
 trace(a)
 c.lineDashOffset=(.75-(a.length%1)*.5)%1
 dash(c,a.path,w,white,.5,.5);c.lineDashOffset=0
}
function lanes(c,r,s,color=c){
 const {w,k}=linework(r)
 if(r.round||w<2.6)return
 const n=clamp(r.n||1,1,8)
 let l=-w*.5,h=w*.5
 const high=k===8&&r.one&&!r.link&&w>n*3.35+1.4
 const thin=Math.max(.125,.74/s),heavy=Math.max(.2,.8/s)
 if(high){if(r.reverse)l+=2.05;else h-=2.05}
 for(const v of bikeSlots(r)){
  if(r.id!==31049380&&r.id!==704628643)stroke(color,section(r,v.offset,1.3),v.soft?.48:v.b-.08,'rgba(69,145,124,.38)')
  if(v.soft)continue
  if(v.side==='R')h=v.divider;else l=v.divider
  if(r.marking!==false)dash(c,section(r,v.divider,1.65),heavy,white,3,1.33)
 }
 if(r.busOnly)stroke(color,linework(r).path,w-.3,'rgba(187,103,88,.43)')
 else for(const [spec,reverse] of [[r.bus,!!r.reverse],[r.busF,false],[r.busB,true]]){
  if(!spec)continue
  const a=spec.split('|')
  if(a.length>n)continue
  a.forEach((lane,i)=>{
   if(lane!=='designated')return
   const gap=(h-l)/n,x=reverse?l+(a.length-i-.5)*gap:h-(a.length-i-.5)*gap
   stroke(color,section(r,x,1.1),gap-.19,'rgba(182,96,83,.52)')
  })
 }
 if(r.marking===false||k<3)return
 const g=clamp(w*.56,2,6)
 if(k>=6||k>=5&&r.link){
  for(const edge of [l+.18,h-.18]){
   const p=section(r,edge,g)
   if(high&&(r.reverse?edge<0:edge>0))dash(c,p,heavy,white,39,13)
   else stroke(c,p,thin,white)
  }
 }
 if(n>1&&(h-l)/n>=1.8&&(k>=5||r.marking===true||r.nn==='OSM'&&k>=4||r.turn||r.turnB||r.turnF)){
  for(let i=1;i<n;i++)dash(c,section(r,l+(h-l)*i/n,g),thin,white,3,k>=7?10:k===6?6:3.5)
 }
}
function footprints(c,f,grade){
 const tone=n=>grade?'rgb('+n+','+n+','+n+')':'#fff'
 c.lineJoin=c.lineCap='round'
 for(const r of f.parking)fill(c,r,tone(0))
 for(const r of f.sidewalks)fill(c,r,tone(12))
 for(const r of f.paths){
  const {path,w}=linework(r)
  stroke(c,path,w,tone(r.kind==='sidewalk'?12:r.kind==='steps'?6:0))
 }
 for(const r of f.plazas){
  if(!grade&&['planter','fountain'].includes(r.type))continue
  fill(c,r,tone(({platform:12,planter:16,fountain:22,steps:6,pedestal:32})[r.type]||7))
 }
 for(const r of f.paved)fill(c,r,tone(0))
 if(f.surfaces?.length)drapeAsphalt(c,f,grade)
 else for(const r of f.roads){
  if(r.kind==='tunnel')continue
  const {path,w}=linework(r);stroke(c,path,w,tone(0))
 }
 for(const r of f.refuges){
  if(r.area)fill(c,r,tone(12))
  else stroke(c,linework(r).path,r.w,tone(12))
 }
 monprofit(c,f,tone(0));busSurface(c,f,tone(0))
 if(grade)miniGiratoires(c,f,0,true)
 if(grade)for(const r of f.cross)tactile(c,r,0,'z',f.landings)
}
function composite(c,art){
 c.save();c.resetTransform();c.drawImage(art.canvas,0,0);c.restore()
}
function reset(c,copy){
 c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height)
 const {a,b,c:x,d,e,f}=copy.getTransform();c.setTransform(a,b,x,d,e,f)
 c.globalCompositeOperation='source-over';c.globalAlpha=1;c.lineCap='butt';c.lineJoin='round'
}
function centerInfo(m,f){
 let near=24,road
 for(const r of f.all){
  const v=r.xy
  for(let i=1;i<v.length;i++){
   const [x,y]=v[i-1],a=v[i][0]-x,b=v[i][1]-y
   const t=clamp(((m.X-x)*a+(m.Y-y)*b)/(a*a+b*b||1),0,1)
   const d=Math.hypot(m.X-x-t*a,m.Y-y-t*b)
   if(d<near){near=d;road=r}
  }
 }
 const center=b=>b[0]<=m.X&&m.X<=b[2]&&b[1]<=m.Y&&m.Y<=b[3]
 return {road,extracted:f.images.some(({bounds})=>center(bounds)),ortho:f.photos.some(p=>center(p.b))}
}

function wheelchair(c,r){
 const [x,y,a,b]=r.bounds,k=clamp(Math.min(a-x,b-y)/2.45,.42,1.08)
 c.save();c.translate((x+a)/2,(y+b)/2);c.scale(k,k)
 c.strokeStyle=c.fillStyle=white;c.lineWidth=.14;c.lineCap='round'
 c.beginPath();c.arc(-.16,-.77,.165,0,Math.PI*2);c.fill()
 c.beginPath();c.arc(-.19,.25,.53,.45,4.23);c.stroke()
 c.beginPath();c.moveTo(-.18,-.46);c.lineTo(-.10,.06);c.lineTo(.38,.06);c.lineTo(.57,.53);c.lineTo(.74,.48);c.moveTo(-.12,-.24);c.lineTo(.29,-.24);c.stroke()
 c.restore()
}

// En promenade, la texture de proximité est repeinte dans un carré de
// 16 ou 71 m. Ne pas traiter les petites emprises hors de cette fenêtre.
// Conserver le graphe complet pour les raccords et masques de chaussée.
function localRows(m,f){
 if(!m.eye||m.s<12)return f
 const h=m.w/(2*m.s)+8,b=[m.X-h,m.Y-h,m.X+h,m.Y+h]
 const local={...f}
 for(const key of ['parking','paths','sidewalks','plazas','refuges','cross','extra']){
  local[key]=f[key].filter(r=>!r.bounds||fits(r.bounds,b))
 }
 return local
}
export class Streets{
 constructor(m){
  this.m=m;this.cells=new Map();this.pics=new Map();this.net=0
 }
 get(bank,key,load){
  if(bank===this.pics)this.live.add(key)
  if(bank.has(key)){
   const hit=bank.get(key)
   bank.delete(key);bank.set(key,hit)
   if(!hit.failed||Date.now()-hit.failed<60000)return hit
  }
  const rec={busy:true}
  bank.set(key,rec)
  load().then(data=>{rec.data=data}).catch(()=>{rec.failed=Date.now()}).finally(()=>{rec.busy=false;this.m.model.update()})
  return rec
 }
 trim(bank,max){
  for(const [k,v] of bank){if(bank.size<=max)break;if(!v.busy&&(bank!==this.pics||!this.live.has(k)))bank.delete(k)}
 }
 photos(f,r){
  const m=this.m
  if(!m.layers.groundPhoto||m.s<2.8)return
  const idx=this.get(this.cells,'textures',()=>read('textures.json'))
  if(!idx.data){if(idx.busy)this.pending=true;return}
  const zones=idx.data.filter(q=>fits(q.b,r))
  for(const q of zones){
   const rec=this.get(this.pics,q.file,()=>photograph(base+q.file))
   if(rec.busy)this.pending=true
   if(rec.data)f.photos.push({...q,img:rec.data})
  }
  const tiles=grid(r,180).sort(([a,b],[x,y])=>(a+.5-m.X/180)**2+(b+.5-m.Y/180)**2-(x+.5-m.X/180)**2-(y+.5-m.Y/180)**2)
  for(const [i,j] of tiles.slice(0,12)){
   const b=[i*180,j*180,(i+1)*180,(j+1)*180],key='w/'+i+'/'+j
   const entire=zones.find(({b:v})=>v[0]<=Math.max(b[0],r[0])&&v[1]<=Math.max(b[1],r[1])&&v[2]>=Math.min(b[2],r[2])&&v[3]>=Math.min(b[3],r[3]))
   if(entire&&!this.pics.get(entire.file)?.failed)continue
   if(this.net>=3&&!this.pics.has(key)){this.online=true;continue}
   const rec=this.get(this.pics,key,()=>{
    this.net++
    return photograph(wms(b)).finally(()=>this.net--)
   })
   if(rec.data)f.photos.unshift({b,img:rec.data})
   if(rec.busy)this.online=true
  }
 }
 select(rect,roads,F){
  this.pending=false;this.online=false;this.info=null;this.live=new Set();this.absent=[]
  const m=this.m,L=m.layers
  if(!roads||m.s<(L.bikes?.76:1.16)||!L.streets||L.photo||m.moving)return null
  const index=this.get(this.cells,'atlas',()=>read('index.json'))
  if(!index.data){this.pending=index.busy;if(index.failed)this.absent.push('sols/index.json');return null}
  const {step,cells}=index.data
  const rows=new Map(),pad=120+16/m.s-Math.min(100,105*m.sp/m.cp)
  const r=[rect[0]+pad,rect[1]+pad,rect[2]-pad,rect[3]-pad]
  let absent=false
  for(const [x,y] of grid(r,step)){
   const key=x+'_'+y
   if(!cells.includes(key))continue
   const state=this.get(this.cells,key,()=>read(key+'.bin'))
   if(state.busy){this.pending=true;continue}
   if(state.failed){absent=true;this.absent.push('sols/'+key);continue}
   // Ne pas dessiner une demi-chaussée à la limite du paquet absent.
   // Le tracé vectoriel de base reste continu sur toute la fenêtre.
   if(state.data===null){absent=true;continue}
   localObjects(state.data,r,rows)
  }
  for(const item of ajouts)if(fits(item.bounds,r))rows.set(item.uid,item)
  localObjects(implantations,r,rows)
  this.trim(this.cells,26)
  if(absent||this.pending||!rows.size)return null
  const f={extra:[],surfaces:[],medians:[],equipment:[],sidewalks:[],paints:[],roads:[],parking:[],stripes:[],paths:[],plazas:[],paved:[],cross:[],signs:[],refuges:[],cycles:[],images:[],photos:[],all:[]}
  const paint=[],ponts=new Map()
  for(const v of rows.values()){
   if(v.id==='w733654337'||v.id==='w733654816'){f.extra.push(...riveMaine(v));continue}
   if(v.kind==='detail'){f.extra.push(v);continue}
   if(v.kind==='asphalte'){
    if(v.id==='a4_-19_3')placetteBleuets(v,f,F,L.trees)
    else f.surfaces.push(v)
    continue
   }
   if(v.kind==='terrePlein'){f.medians.push(v);continue}
   if(v.equipment){
    if(keepObject(v,L,m.s))f.equipment.push(v.kind==='pedLight'?feuPont(v):v)
    continue
   }
   if(v.kind==='apronWalk'){f.sidewalks.push(v);continue}
   if(v.kind==='ink'){f.paints.push(v);continue}
   if(v.poly)continue
   if(v.kind==='paint'){if(m.s>=1.8)paint.push(v);continue}
   if(v.kind==='bikeway'){if(L.bikes)f.cycles.push(v);continue}
   if(v.motor){
    if(v.kind==='bridge'&&dejaSurPont(ponts,v))continue
    f.all.push(v)
    if(v.kind!=='bridge'&&(!v.underground||v.kind==='tunnel'||v.underground==='building_passage'||L.cutaway))f.roads.push(v)
    continue
   }
   if((v.underground||v.d<0||v.tunnel)&&!L.cutaway||v.bridge)continue
   if(v.kind==='parking')f.parking.push(v)
   else if(v.kind==='stripe')f.stripes.push(v)
   else if(v.kind==='plaza')f.plazas.push(v)
   else if(['flare','carriageway','cycleArea'].includes(v.kind))f.paved.push(v)
   else if(v.kind==='island'){
    if(v.contours)for(const p of v.contours)f.refuges.push({...v,...p,area:true,spine:v.xy})
    else f.refuges.push(v)
   }
   else if(v.kind==='crossing'){f.cross.push(v);f.signs.push(v)}
   else if(v.kind==='stop'||v.kind==='yield')f.signs.push(v)
   else f.paths.push(v)
  }
  const ai=Math.abs(m.ca),aj=Math.abs(m.sa),hw=m.w/2/m.s,hh=(m.h/2/m.s+Math.min(96*m.sp,.47*m.h/m.s))/m.cp
  const dx=ai*hw+aj*hh+4,dy=aj*hw+ai*hh+4
  const screen=[m.X-dx,m.Y-dy,m.X+dx,m.Y+dy]
  const dist=v=>(v.x+v.width*v.step/2-m.X)**2+(v.y+v.height*v.step/2-m.Y)**2
  for(const v of paint.filter(v=>fits(v.bounds,screen)).sort((a,b)=>dist(a)-dist(b)).slice(0,10)){
   if(!L.recorded){f.images.push(v);continue}
   const pic=this.get(this.pics,v.file,()=>photograph(base+v.file))
   if(pic.data)f.images.push({...v,img:pic.data})
   if(pic.busy)this.pending=true
  }
  this.photos(f,screen)
  this.trim(this.pics,Math.max(11,f.images.length+f.photos.length+1))
  completerLimites(f,r)
  if(f.surfaces.length)ajouterRaccords(f.surfaces,r)
  f.landings=refugeEnds(f.refuges)
  f.paved.sort((a,b)=>a.k-b.k)
  const retain=roads.flat.filter(v=>v.kind==='bridge'||v.rail)
  roads.flat=f.roads.concat(retain)
  f.plazas.sort((a,b)=>a.uid-b.uid)
  this.info={...centerInfo(m,f),items:f.equipment.filter(v=>v.kind!=='wire'&&Math.hypot(m.X-v.xy[0][0],m.Y-v.xy[0][1])<=35).length}
  return f
 }
 base(c,f){
  const m=this.m,s=m.s,materials=m.layers.textures&&m.model.materials
  const ink=texture(c,materials)
  f=localRows(m,f)
  c.save();c.lineJoin=c.lineCap='round'
  f.parking.sort((a,b)=>a.uid-b.uid)
  for(const r of f.parking){
   fill(c,r,r.pmr&&!m.layers.recorded?'#609fbb':r.bay?'#b4bcbc':'#afbabd')
   if(!r.bay&&ink&&s>3.5)drawBlocks(c,polygon(r),'asphalt',0,s)
   if(r.bay&&s>=2.15&&!m.layers.recorded){
    stroke(c,polygon(r),Math.max(.09,.7/s),'#fffce9')
    if(r.pmr&&s>=4)wheelchair(c,r)
   }
  }
  if(!m.temps)addDistrict(c,f,m)
  pavement(c,f,s,ink)
  if(!f.surfaces.length)localDetail(c,m,'walk')
  for(const r of f.paths)border(c,r,s)
  for(const r of f.paths)pathSkin(c,r,s,ink)
  drawSquares(c,f.plazas,s,{materials,moving:false})
  for(const r of f.paved){
   if(f.surfaces?.length&&r.kind!=='cycleArea')continue
   fill(c,r,r.kind==='cycleArea'?'#9bbaae':['#cec7bd','#c7c4be','#c0bdb5','#a8b1b1','#99a6aa','#8897a0','#768895','#637589','#637589'][r.k]||'#a8b1b1')
   if(r.kind!=='flare')stroke(c,polygon(r),.17,'#757e80')
  }
  c.restore()
 }
 scratch(c){
  let a=this.art
  const W=c.canvas.width,H=c.canvas.height
  if(!a||a.canvas.width!==W||a.canvas.height!==H)this.art=a=mask(W,H)
  reset(a,c)
  return a
 }
 paint(c,f,volume){
  const m=this.m,s=m.s,L=m.layers
  c.save();c.lineJoin=c.lineCap='round'
  if(!f.surfaces?.length){
   localDetail(c,m,'road')
   monprofit(c,f,'#99a5aa')
  }
  const visible=localRows(m,f)
  // Le mouillage respecte les îlots et reste sous les marquages et le bus.
  if(m.humidite&&f.surfaces?.length)mouiller(m,c,asphaltPath(f.surfaces))
  islands(c,visible,s,L.textures)
  for(const r of visible.cross)tactile(c,r,s,'view',f.landings)
  if(!L.recorded)busSurface(c,f,'#987873')
  drawMarkings(c,f,m,()=>this.scratch(c))
  if(!L.recorded)miniGiratoires(c,f,s)
  if(!L.recorded&&!f.surfaces.length)localDetail(c,m,'signs')
  if(f.photos.length){
   const a=this.scratch(c)
   localDetail(a,m,'footprint');footprints(a,f,false)
   a.globalCompositeOperation='source-atop'
   for(const {b:[x,y,u,v],img} of f.photos)a.drawImage(img,x,y,u-x+.05,v-y+.05)
   // Keep the backdrop outside the orthophoto footprints transparent.
   const extent=new Path2D()
   for(const {b:[x,y,u,v]} of f.photos)extent.rect(x,y,u-x,v-y)
   a.globalCompositeOperation='destination-in';a.fillStyle='#fff';a.fill(extent)
   composite(c,a)
  }
  if(!m.eye)symbols(c,f.equipment,m,volume)
  if(L.bikes){
   c.lineCap='round'
   for(const r of f.cycles){
    const p=linework(r).path
    const width=Math.max(2.6/s,.75)
    stroke(c,p,width+.48,'#fff9e7')
    stroke(c,p,width,r.shared?'#97588f':/BANDE/.test(r.tag)?'#00749a':'#007455')
   }
  }
  c.restore()
 }
 heights(f,W,T,ca,sa,x,y){
  if(!f||this.m.s<1.85||this.m.layers.photo)return
  const a=this.art&&this.art.canvas.width===W&&this.art.canvas.height===T?this.art:mask(W,T)
  a.save();a.resetTransform();a.globalCompositeOperation='source-over';a.fillStyle='#000';a.fillRect(0,0,W,T)
  a.setTransform(ca,sa,-sa,ca,x,y);localDetail(a,this.m,'z');footprints(a,f,true);a.restore()
  const z=new Uint8Array(W*T),rgba=a.getImageData(0,0,W,T).data
  for(let i=0;i<z.length;i++)z[i]=rgba[4*i]
  return z
 }
}

function projectTraces(c,f,m,art){
 const photo=()=>{
  art.imageSmoothingEnabled=true
  for(const v of f.images)art.drawImage(v.img,v.x,v.y,v.width*v.step,v.height*v.step)
 }
 const tiles=new Set(f.images.map(v=>v.id))
 photo()
 if(!m.layers.recorded)drawInk(art,f.paints.filter(r=>tiles.has(r.tile)),m.s)
 if(!m.layers.recorded&&f.stripes.some(r=>tiles.has(r.tile))){
  art.save()
  const areas=new Path2D()
  for(const r of f.stripes){
   if(!tiles.has(r.tile))continue
   for(const corners of r.stripes){
    areas.moveTo(...corners[0])
    for(const p of corners.slice(1))areas.lineTo(...p)
    areas.closePath()
   }
  }
  art.globalCompositeOperation='destination-out'
  art.strokeStyle=art.fillStyle='#fff'
  art.lineWidth=.54;art.stroke(areas);art.fill(areas)
  art.globalCompositeOperation='source-over'
  art.fillStyle=white;art.fill(areas)
  art.restore()
 }
 composite(c,art)
}

// Orthophotographie IGN m004. Détails de Maine–Buffon reportés sur un extrait
// de contrôle à 8 px/m. Les raccords extérieurs sont indicatifs.
const buffonWalk=[
 [[53,0],[114,0],[418,192],[508,48],[529,52],[432,210],[412,231],[375,240],[310,199]],
 [[623,0],[662,0],[504,263],[504,292],[520,304],[800,478],[800,522],[462,315],[444,300],[450,273],[480,253],[505,213]],
 [[800,555],[800,585],[484,389],[459,389],[418,405],[270,640],[231,640],[381,405],[383,380],[404,347],[423,341],[443,353],[468,349]],
 [[196,640],[155,640],[321,376],[350,339],[345,321],[207,238],[0,107],[0,67],[253,220],[336,272],[372,299],[378,325],[360,380]]
]
const carSpace=[
 [[0,47],[335,253],[326,269],[0,67]],
 [[464,231],[609,0],[627,0],[482,233]],
 [[389,396],[234,640],[249,640],[403,403]],
 [[471,355],[800,555],[800,572],[464,368]]
]
const roadPlate=[[327,271],[348,245],[402,278],[411,274],[438,230],[466,248],[440,290],[445,302],[474,321],[454,353],[427,338],[409,343],[382,388],[353,370],[379,326],[373,302]]
const curbCuts=[
 [[337,254],[419,214],[431,236],[410,269],[401,268],[363,245]],
 [[465,239],[494,193],[482,236],[482,296],[531,325],[521,343],[448,300],[450,274]],
 [[423,339],[459,357],[439,384],[413,392],[397,416],[379,404],[380,383],[402,349]],
 [[348,283],[376,302],[382,323],[358,364],[334,350],[347,326],[321,310]]
]
function localDetail(c,m,which){
 if(m.temps)return
 if(m.s<1.55||Math.abs(m.X-452)>m.w/m.s+84||Math.abs(m.Y+683)>m.h/m.s/m.cp+84)return
 c.save();c.translate(402,-723);c.scale(1/8,1/8)
 const poly=(ring,color,w,edge='#8e8d87')=>{
  c.beginPath();c.moveTo(...ring[0])
  for(const a of ring.slice(1))c.lineTo(...a)
  c.closePath();c.fillStyle=color;c.fill()
  if(w){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 }
 if(which==='walk'){
  for(const r of buffonWalk)poly(r,'#d7d1c7',.55)
  for(const r of carSpace)poly(r,'#b1b8bb',.75)
  for(const r of curbCuts)poly(r,'#d2c8bc',1.25,'#f8f2e7')
 }else if(which==='road'){
  poly(roadPlate,'#99a5a9')
 }else if(which==='footprint'){
  for(const r of [...buffonWalk,...carSpace,...curbCuts,roadPlate])poly(r,'#fff')
 }else if(which==='z'){
  for(const r of [...buffonWalk,...curbCuts])poly(r,'#0c0c0c')
  for(const r of [...carSpace,roadPlate])poly(r,'#000')
 }else{
  poly([[380,303],[401,316],[391,330],[372,318]],'#c79886')
  // Stop bars directly adjacent to the zebra crossings.
  for(const line of [[[376,323],[414,344]],[[386,269],[410,282]]]){
   c.beginPath();c.moveTo(...line[0]);c.lineTo(...line[1]);c.lineWidth=2.8;c.lineCap='butt';c.strokeStyle=white;c.stroke()
  }
 }
 c.restore()
}
// Horizontal coordinates use metres, Y positive south. Cut lines of the
// spatial partition must never be outlined as kerbs.
const seams=new WeakMap()
function borderOf(row){
 let edge=seams.get(row)
 if(edge)return edge
 edge=new Path2D()
 const [l,t,w,h]=row.cell
 for(const ring of [row.xy,...row.holes||[]]){
  let a=ring[ring.length-1]
  edge.moveTo(...a)
  for(const b of ring){
   if(a[0]===b[0]&&(a[0]===l||a[0]===w)||a[1]===b[1]&&(a[1]===t||a[1]===h))edge.moveTo(...b)
   else edge.lineTo(...b)
   a=b
  }
 }
 seams.set(row,edge)
 return edge
}
function pavement(c,f,s,ink){
 c.save();c.lineJoin='round';c.lineCap='butt'
 // A tight texture and a fine bevel replace the outlines of the old axes.
 for(const r of f.sidewalks){
  const mat=r.surface,base=surfaceColor({...r,kind:'sidewalk'})
  fill(c,r,base)
  if(r.tint&&mat!=='grass'){
   c.globalAlpha=mat==='unknown'?.74:.49;fill(c,r,r.tint);c.globalAlpha=1
  }
  if(ink&&s>2.65){
   const key=mat==='asphalt'?'enrobe':mat==='paving_stones'?'pave-angers':mat==='sett'?'rue-voltaire':'trottoir'
   const tile=ink(key)
   if(tile){c.globalAlpha=.31;fill(c,r,tile);c.globalAlpha=1}
   const floor=floorKind(mat)
   drawBlocks(c,polygon(r),floor,r.bearing||0,s)
  }
 }
 for(const r of f.sidewalks){
  const edge=borderOf(r)
  c.save()
  c.clip(polygon(r),'evenodd')
  stroke(c,edge,Math.max(.4,1.3/s),'#958d80')
  stroke(c,edge,Math.max(.32,1.05/s),'#f8f2de')
  stroke(c,edge,.095,'#d7cdb9')
  if(s>5)dash(c,edge,.34,'rgba(77,73,64,.55)',Math.max(.036,.5/s),.985)
  c.restore()
 }
 c.restore()
}
// Lane symbols in drawing mode only. Their positions are illustrative,
// subordinate to the orthophoto masks. Shape and placement are metric.
function laneGlyphs(c,roads,s,images){
 if(s<3.65)return
 c.save();c.fillStyle=c.strokeStyle=white;c.lineCap='round';c.lineJoin='round'
 const inPhoto=(x,y)=>images.some(v=>x>=v.x-3&&x<v.bounds[2]+3&&y>=v.y-3&&y<v.bounds[3]+3)
 for(const r of roads){
  if(r.round||r.kind==='tunnel'||r.marking===false||r.w<3.65||r.k>6)continue
  let choices=[]
  const a=linework(r),ns=trace(a)
  if(a.length<23)continue
  for(const v of bikeSlots(r))if(!v.soft)choices.push([v.offset,v.dir,0])
  if(r.busOnly)choices.push([0,r.reverse?-1:1,1])
  else if(r.bus&&r.one){
   const spec=r.bus.split('|')
   for(let j=0;j<spec.length;j++)if(spec[j]==='designated'){
    const dir=r.reverse?-1:1
    choices.push([dir*((j+.5)/spec.length-.5)*r.w,dir,1])
   }
  }
  if(!choices.length)continue
  for(let d=Math.min(23,a.length*.45),i=1;d<a.length-9;d+=68){
   while(ns[i]&&ns[i].dist<d)i++
   const q=ns[i],p=ns[i-1]
   if(!q||!p||ns.some(n=>n.split&&Math.abs(n.dist-d)<8))continue
   const dx=(q.x-p.x)/(q.dist-p.dist),dy=(q.y-p.y)/(q.dist-p.dist)
   for(const [offset,dir,bus] of choices){
    const x=p.x+(d-p.dist)*dx-dy*offset,y=p.y+(d-p.dist)*dy+dx*offset
    if(inPhoto(x,y))continue
    c.save();c.translate(x,y);c.rotate(Math.atan2(dir*dy,dir*dx)+Math.PI/2)
    if(bus){
     c.lineWidth=.134;c.beginPath()
     c.moveTo(-.78,.98);c.lineTo(-.78,-.98);c.bezierCurveTo(-.19,-1,-.29,-.06,-.68,0);c.bezierCurveTo(-.19,.02,-.23,1,-.78,.98)
     c.moveTo(-.17,-.98);c.lineTo(-.17,.73);c.bezierCurveTo(-.17,1.1,.19,1.1,.19,.73);c.lineTo(.19,-.98)
     c.moveTo(.8,-.81);c.bezierCurveTo(.55,-1.58,.16,-.44,.59,0);c.bezierCurveTo(1,.42,.69,1.53,.39,.78);c.stroke()
    }else{
     c.lineWidth=.079;c.beginPath()
     for(const i of [-1,1]){c.moveTo(.125,i*.53);c.ellipse(0,i*.53,.127,.258,0,0,Math.PI*2)}
     c.moveTo(0,.39);c.lineTo(-.25,.04);c.lineTo(.22,-.13);c.moveTo(0,-.52);c.lineTo(0,-.26);c.lineTo(-.32,-.4);c.moveTo(.3,-.4);c.lineTo(0,-.26);c.moveTo(-.33,.25);c.lineTo(-.22,.04);c.lineTo(.21,.03);c.lineTo(.32,.23);c.stroke()
     c.beginPath();c.arc(0,-.109,.147,0,Math.PI*2);c.fill()
    }
    c.restore()
   }
  }
 }
 c.restore()
}

// The surveyed bus crossings in Monprofit continue over two short gaps
// between the road polygons. Respect their surveyed bearings and widths.
const busLinks=[
 {xy:[[-956.88,-466.54],[-949.17,-486.13],[-952.23,-487.34],[-959.94,-467.74]]},
 {xy:[[-906.13,-468.36],[-909.37,-485.81],[-914.73,-484.81],[-911.49,-467.37]]}
]
function busSurface(c,f,tone){
 if(!f.paints.some(r=>r.type==='checker'))return
 c.save()
 for(const r of busLinks)fill(c,r,tone)
 c.restore()
}

// Pavement boundary read on the 720 × 640 crop (640,360) of IGN m065.
// Keep the two parking aisles and pedestrian refuges outside the junction.
const monprofitRoad={xy:[
 [176,356],[195,300],[220,290],[239,278],[254,252],[263,234],[339,264],
 [329,286],[325,299],[330,308],[342,313],[451,323],[467,317],[479,306],
 [485,289],[482,262],[533,249],[541,272],[555,296],[579,307],[603,303],
 [616,367],[593,369],[577,380],[563,399],[552,427],[554,453],[502,464],
 [490,438],[481,425],[461,428],[371,464],[310,487],[298,497],[293,510],
 [299,531],[237,534],[193,535],[168,524],[147,467],[168,447],[184,421],
 [192,399],[190,378],[185,367]
].map(([x,y])=>[.15*x-990,.15*y-528])}
function monprofit(c,f,col){
 if(f.paints.some(r=>r.type==='checker'))fill(c,monprofitRoad,col)
}
