import {bikeSlots} from './profil-voirie.js'
// Marquages en mètres locaux. La transformation du contexte s'applique aussi
// à la largeur des traits. Les formes sont des conventions de représentation.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const key=(id,part)=>id*1000+(part||0)
const visible=(r,cut)=>cut||!(r?.kind==='tunnel'||r?.kind==='covered'||r?.underground||r?.tunnel)

// Coordonnées d'un point situé à une distance donnée en amont d'une extrémité.
// Le premier axe est orienté dans le sens effectif de déplacement.
function station(points,dir,back){
 const n=points.length
 for(let j=dir>0?n-1:0;j>=0&&j<n;j-=dir){
  const a=points[j-dir],b=points[j]
  if(!a)break
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)
  if(l<.01)continue
  if(l>=back)return [b[0]-dx*back/l,b[1]-dy*back/l,dx/l,dy/l]
  back-=l
 }
 return null
}
const routeLength=xy=>{
 let length=0
 for(let j=1;j<xy.length;j++)length+=Math.hypot(xy[j][0]-xy[j-1][0],xy[j][1]-xy[j-1][1])
 return length
}

// La ligne s'étend du bord gauche au bord droit de la voie d'approche.
// Le nœud OSM est positionné sur l'axe de la chaussée entière.
export function stopLine(q,r){
 if(!r||!Number.isFinite(q.angle)||!Number.isFinite(q.x)||!Number.isFinite(q.y))return q.xy
 const width=r.w||q.roadW||3.2,n=r.n||1,dir=q.dir||1
 const lanes=dir===1?r.nf:r.nb,opposite=dir===1?r.nb:r.nf
 const fraction=r.one?1:lanes&&n>1?clamp(lanes/n,.1,.9):opposite&&n>1?clamp(1-opposite/n,.1,.9):.5
 const ax=-Math.sin(q.angle),ay=Math.cos(q.angle)
 const margin=Math.min(.11,width*.025)
 const point=d=>[q.x+ax*d,q.y+ay*d]
 return [point(width*(.5-fraction)+margin),point(width*.5-margin)]
}

// Écarter les flèches des lignes d'arrêt et des traversées identifiées.
function conflict(st,near,dir,w){
 if(!near)return false
 return near.some(q=>{
  if(q.kind!=='crossing'&&q.dir!==dir)return false
  const x=q.x-st[0],y=q.y-st[1]
  return Math.abs(x*st[2]+y*st[3])<(q.kind==='crossing'?3.3+(q.w||3)*.5:3.2)
    &&Math.abs(y*st[2]-x*st[3])<w*.6+1
 })
}
function drivingSpan(r,dir){
 const n=r.n||1,w=r.w
 let l=-w*.5,h=w*.5
 // Géométrie commune aux séparations de files de sols.js.
 if(r.k===8&&r.one&&!r.link&&w>n*3.35+1.4){
  if(r.reverse)l+=2.05
  else h-=2.05
 }
 for(const v of bikeSlots(r))if(!v.soft){
  if(v.side==='R')h=v.divider
  else l=v.divider
 }
 return dir>0?[l,h]:[-h,-l]
}
export function arrowsFor(r,near=[]){
 const result=[],n=r.n||1,w=r.w
 if(!w||r.marking===false||r.round||!(r.turn||r.turnF||r.turnB)||r.xy?.length<2)return result
 const total=routeLength(r.xy)
 if(total<6.2)return result
 for(const dir of [1,-1]){
  const normal=r.reverse?-1:1
  // turn:lanes sans suffixe est directionnel seulement en sens unique.
  let value=dir>0?r.turnF:r.turnB
  if(!value&&r.one&&normal===dir)value=r.turn
  if(!value||r.one&&normal!==dir)continue
  const lanes=value.split('|'),slotCount=lanes.length
  if(slotCount>n||!r.one&&slotCount===n&&n>1)continue
  const travel=dir===1?r.nf:r.nb
  if(travel&&travel!==slotCount)continue
  const desired=Math.max(3,Math.min(total-2.9,(r.k>=7?18:10),total*.58))
  let p
  for(const distance of [desired,desired+5,desired+10,desired-4]){
   if(distance<3||distance>total-2.8)continue
   const sample=station(r.xy,dir,distance)
   if(sample&&!conflict(sample,near,dir,w)){p=sample;break}
  }
  if(!p)continue
  // Les bandes d'arrêt d'urgence autoroutières ne portent pas de flèches.
  const [left,right]=drivingSpan(r,dir)
  const laneWidth=(right-left)/n
  if(laneWidth<1.6)continue
  for(let j=0;j<slotCount;j++){
   const rules=lanes[j].split(';').filter(v=>/^(left|right|through|slight_left|slight_right|merge_to_left|merge_to_right)$/.test(v))
   if(!rules.length)continue
   const off=right-laneWidth*(slotCount-j-.5)
   result.push({x:p[0]-p[3]*off,y:p[1]+p[2]*off,angle:Math.atan2(p[3],p[2]),dir,rules,laneWidth})
  }
 }
 return result
}
function line(ctx,x1,y1,x2,y2){
 ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)
}
function arrow(ctx,item,s){
 ctx.save()
 ctx.translate(item.x,item.y);ctx.rotate(item.angle)
 const lateral=clamp(item.laneWidth*.35,.56,1.14)
 ctx.lineWidth=clamp(.65/s,.19,.28)
 ctx.lineCap='butt';ctx.lineJoin='round'
 const paths=[]
 for(const rule of item.rules){
  const left=rule.endsWith('left'),right=rule.endsWith('right'),sign=left?-1:1
  if(!left&&!right)paths.push([[-1.95,0],[1.16,0],[2.12,0]])
  else if(rule.startsWith('merge'))paths.push([[-2.15,-sign*.38],[-.65,-sign*.38],[.65,sign*lateral*.44],[1.55,sign*lateral]])
  else if(rule.startsWith('slight'))paths.push([[-1.95,0],[0,0],[.87,sign*lateral*.54],[1.63,sign*lateral]])
  else paths.push([[-1.95,0],[.25,0],[.55,sign*.15],[.65,sign*lateral]])
 }
 ctx.beginPath()
 for(const path of paths){
  ctx.moveTo(...path[0])
  for(let j=1;j<path.length;j++)ctx.lineTo(...path[j])
 }
 ctx.stroke()
 ctx.beginPath()
 for(const path of paths){
  const [x,y]=path.at(-1),[a,b]=path.at(-2),len=Math.hypot(x-a,y-b)||1
  const ux=(x-a)/len,uy=(y-b)/len,w=clamp(item.laneWidth*.114,.22,.38),deep=Math.min(.87,len*.92)
  ctx.moveTo(x,y)
  ctx.lineTo(x-ux*deep-uy*w,y-uy*deep+ux*w)
  ctx.lineTo(x-ux*deep+uy*w,y-uy*deep-ux*w)
  ctx.closePath()
 }
 ctx.fill();ctx.restore()
}
/**
 * ctx est déjà placé dans le repère x,y métrique de l’atlas.
 * s est le nombre de pixels par mètre. roads et details sont filtrés à la vue.
 * Les barres et flèches défèrent aux w, n, nf et nb des chaussées recalées.
 */
export function drawSigns(ctx,roads,details,s,options={}){
 if(s<.82||options.moving&&s<1.6)return
 const axes=new Map(),near=new Map()
 for(const r of roads)axes.set(key(r.id,r.part),r)
 const arrows=options.arrows!==false&&s>=1.48
 ctx.save();ctx.strokeStyle=ctx.fillStyle=options.ink||'#fffdf1'
 ctx.lineCap='butt';ctx.lineJoin='round';ctx.lineWidth=clamp(.85/s,.50,.70)
 ctx.setLineDash([]);ctx.beginPath()
 for(const q of details){
  if(q.kind!=='stop'&&q.kind!=='yield'&&q.kind!=='crossing')continue
  if(!visible(q,options.cut))continue
  const id=key(q.road,q.roadPart)
  if(arrows&&q.road){
   if(!near.has(id))near.set(id,[])
   near.get(id).push(q)
  }
  if(q.kind==='crossing')continue
  const r=axes.get(id)
  if(!visible(r,options.cut))continue
  const bar=stopLine(q,r)
  if(!bar||bar.length<2)continue
  const [[x,y],[u,v]]=bar,dx=u-x,dy=v-y,len=Math.hypot(dx,dy)
  if(len<.42)continue
  if(q.kind==='stop'){line(ctx,x,y,u,v);continue}
  // Le cédez-le-passage alterne des carrés de peinture et des intervalles.
  const count=Math.max(2,Math.round((len+.5)/1.0)),step=len/(count*2-1)
  for(let j=0;j<count;j++){
   const a=step*2*j/len,b=step*(2*j+1)/len
   line(ctx,x+a*dx,y+a*dy,x+b*dx,y+b*dy)
  }
 }
 ctx.stroke()
 if(arrows)for(const r of roads){
  if(!(r.turn||r.turnF||r.turnB)||!visible(r,options.cut))continue
  for(const item of arrowsFor(r,near.get(key(r.id,r.part))))arrow(ctx,item,s)
 }
 ctx.restore()
}
