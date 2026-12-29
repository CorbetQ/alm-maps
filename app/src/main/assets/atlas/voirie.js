import {axeNatif} from './voirie-native.js'
import {auNordEst,bretelle,auLayon,voieInsertion,saintSylvain} from './grand-maine.js'
import {corridors,rapide,sections} from './corridors.js'
import {couleurPont,profilUtile,masqueAcces,rive,riveLibre,marquesPont,finitions,bouche} from './raccords-ouvrages.js'
import {famille,commun} from './profils-tunnels.js'
import {pertuis,auDroitDuDepot} from './pertuis.js'
import {bitume,grainRoute} from './enrobe.js'
import {drawAsphalt,raccordsPlan} from './chaussees.js'
import {layTrack} from './atlas.js'
// Plan and draped ground, in the local metre grid of atlas.js.
// Each road is one OSM centreline. Divided roads keep their two mapped axes.
// Lane widths, verge treatment and paint are illustrative, not lane guidance.
export {linework,stroke,dash,offset,trace,texture}
const cache=new WeakMap()
const asphalt=['#f2e7d6','#d7d2c7','#d7d2c7','#9aa8b0','#9aa8b0','#9aa8b0','#9aa8b0','#72879a','#63768a']
const mapFill=['#fffaf1','#fffdf6','#fffdf6','#ffffff','#fffdfa','#ffefc6','#ffd990','#fbb879','#f49d72']
const mapEdge=['#d0cfc4','#cfcec4','#cfcec4','#cfcec4','#c9c4b8','#d8b67e','#cd9857','#bb7445','#b55d43']
const minPx=[.67,.75,.9,.95,1.22,1.6,1.85,2.1,2.25]
function pavement(r){
 const p=new Path2D()
 for(const ring of [r.xy,...r.holes||[]]){
  p.moveTo(...ring[0])
  for(let i=1;i<ring.length;i++)p.lineTo(...ring[i])
  p.closePath()
 }
 return p
}
const fallback=[1.6,3.2,4,4.9,6.1,6.3,6.5,7.3,9.5]
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const ramp=(s,l,h)=>clamp((s-l)/(h-l),0,1)
const coord=p=>p[0]*1e8+p[1]
const below=r=>r.kind==='tunnel'

function mix(a,b,u){
 if(u<=0)return a
 if(u>=1)return b
 const channel=i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-u)+parseInt(b.slice(i,i+2),16)*u)
 return 'rgb('+channel(1)+','+channel(3)+','+channel(5)+')'
}
function palette(s){
 const fill=[],edge=[]
 for(let k=0;k<9;k++){
  const t=k>=7?ramp(s,.27,.87):k>=4?ramp(s,.44,1.52):ramp(s,.8,2.6)
  fill[k]=mix(mapFill[k],asphalt[k],t)
  edge[k]=mix(mapEdge[k],k>5?'#465968':k>2?'#747f82':'#938e80',t)
 }
 return {fill,edge}
}
export function axeClassique(path,r){
 const p=r.xy
 path.moveTo(p[0][0],p[0][1])
 for(let i=1;i<p.length;i++){
  const [x,y]=p[i]
  if(i===p.length-1||r.junctions?.includes(i)||r.kind==='crossing'||r.kind==='bridge'||r.kind==='steps'||r.rail){path.lineTo(x,y);continue}
  const dx=x-p[i-1][0],dy=y-p[i-1][1],bx=p[i+1][0]-x,by=p[i+1][1]-y
  const l=Math.hypot(dx,dy),h=Math.hypot(bx,by),q=(dx*bx+dy*by)/(l*h||1)
  if(q<.02||q>.99998||l<.16||h<.16){path.lineTo(x,y);continue}
  const a=Math.min(.46*l,.46*h,4,(r.round?.53:.29)/Math.sqrt((1-q)*.5))
  path.lineTo(x-a*dx/l,y-a*dy/l)
  path.quadraticCurveTo(x,y,x+a*bx/h,y+a*by/h)
 }
}
function linework(r){
 let a=cache.get(r)
 if(a)return a
 const p=r.xy,k=r.rail?0:clamp(r.k|0,0,8),w=r.w>0?r.w:fallback[k]
 const path=new Path2D()
 if(!axeNatif(path,r))axeClassique(path,r)
 a={r,p,k,w,path,fast:k>=7,bank:r.kind==='bank'||r.bank,cut:r.kind==='cut'||r.cut,
    quay:k===7&&!r.link&&Math.abs(p[0][0])<1300&&p[0][1]>-2500&&p[0][1]<750&&/323/.test(r.ref||'')}
 cache.set(r,a)
 return a
}
function stroke(c,p,width,style){
 if(!p||!(width>0))return
 c.lineWidth=width;c.strokeStyle=style;c.stroke(p)
}
function dash(c,p,width,style,on,off){
 if(!p)return
 c.setLineDash([on,off]);stroke(c,p,width,style);c.setLineDash([])
}
// A continuous offset is formed at the angle bisector of each join.
// Limit the bisector length around acute corners and skip duplicate nodes.
function trace(a){
 if(a.nodes)return a.nodes
 const {r,p}=a,nodes=[]
 const split=r.junctions?.length?new Set(r.junctions):null
 let dist=0,prev
 for(let i=0;i<p.length;i++){
  const x=p[i][0],y=p[i][1],q={x,y,split:!!split?.has(i)}
  if(prev){
   const dx=x-prev.x,dy=y-prev.y,len=Math.hypot(dx,dy)
   if(len<.02){if(q.split)prev.split=true;continue}
   dist+=len
   q.nx=-dy/len;q.ny=dx/len
   if(nodes.length===1){prev.nx=q.nx;prev.ny=q.ny}
   else{
    const h=Math.max(.65,1+prev.nx*q.nx+prev.ny*q.ny)
    prev.nx=(prev.nx+q.nx)/h;prev.ny=(prev.ny+q.ny)/h
   }
  }
  q.dist=dist;prev=q;nodes.push(q)
 }
 a.length=dist
 return a.nodes=nodes
}
// Interrupt paint before a junction, including across very short edges.
function offset(path,a,delta,gap=0){
 const ns=trace(a)
 let continuous=false,skip=-Infinity,next=0
 for(let i=1;i<ns.length;i++){
  const u=ns[i-1],v=ns[i],len=v.dist-u.dist
  if(u.split)skip=u.dist+gap
  if(next<i){next=i;while(next<ns.length&&!ns[next].split)next++}
  const p=Math.max(0,(skip-u.dist)/len),q=next===ns.length?0:Math.max(0,(v.dist-ns[next].dist+gap)/len)
  if(p+q>=1){continuous=false;continue}
  const x=u.x+u.nx*delta,y=u.y+u.ny*delta
  const dx=v.x+v.nx*delta-x,dy=v.y+v.ny*delta-y
  if(!continuous||p)path.moveTo(x+p*dx,y+p*dy)
  path.lineTo(x+(1-q)*dx,y+(1-q)*dy)
  continuous=!q
 }
}
function details(a){
 if(a.detail)return a.detail
 const {k,w,r}=a,n=clamp(r.n|0,0,8)
 const lines={},gap=clamp(w*.65,3.8,6.5),endGap=r.link?Math.max(10,w):k>6?8:gap
 if(r.rail){
  lines.track=new Path2D()
  for(const side of (r.rail==='tram'?[-.754,.754]:[-.72,.72]))offset(lines.track,a,side)
 }else if(!r.round&&r.marking!==false&&k>=3&&w>=3.2){
  // Width includes the hard shoulder on motorways. Positive normal is
  // on the right in a projected grid whose Y axis points south.
  const sign=r.reverse?-1:1,high=k===8&&r.one&&!r.link&&w>n*3.35+1.4
  const left=-w*.5+(high?.45:.31),right=w*.5-(high?2.12:.31)
  if(k>=6||r.link&&k>=5){
   lines.rim=new Path2D()
   offset(lines.rim,a,sign*left,endGap)
   if(high){
    lines.shoulder=new Path2D()
    offset(lines.shoulder,a,sign*right,endGap)
    lines.median=new Path2D();offset(lines.median,a,sign*(-w*.5+.09),gap)
   }else offset(lines.rim,a,sign*right,endGap)
  }
  if(n>1&&w/n>=1.8){
   lines.lanes=new Path2D()
   for(let i=1;i<n;i++)offset(lines.lanes,a,sign*(left+(right-left)*i/n),gap)
  }
  if(r.one&&k>=5&&n>0){
   const nodes=trace(a)
   const arrows=lines.arrows=new Path2D()
   // Direction alone, never an inferred turn or exit sign.
   for(let d=Math.min(56,a.length*.5),j=1;d<a.length-13&&d>13;d+=118){
    while(nodes[j]&&nodes[j].dist<d)j++
    const u=nodes[j-1],v=nodes[j]
    if(!u||!v||u.split&&d-u.dist<9||v.split&&v.dist-d<9)continue
    const l=v.dist-u.dist,dx=(v.x-u.x)/l,dy=(v.y-u.y)/l
    const shift=sign*(left+(right-left)*.5/n)
    const x=u.x+dx*(d-u.dist)-dy*shift,y=u.y+dy*(d-u.dist)+dx*shift
    arrows.moveTo(x-sign*dx*1.9,y-sign*dy*1.9)
    arrows.lineTo(x+sign*dx*.69,y+sign*dy*.69)
    arrows.moveTo(x-sign*dx*.49-dy*.53,y-sign*dy*.49+dx*.53)
    arrows.lineTo(x+sign*dx*.69,y+sign*dy*.69)
    arrows.lineTo(x-sign*dx*.49+dy*.53,y-sign*dy*.49-dx*.53)
   }
  }
 }
 if(r.kind==='bridge'||a.cut&&a.fast){
  lines.guard=new Path2D()
  for(const side of [-1,1])offset(lines.guard,a,side*(w*.5+(r.kind==='bridge'?.45:.28)),a.cut?endGap:gap)
 }
 return a.detail=lines
}
function paintMarks(c,a,s){
 const {w,k,r,fast}=a
 if(r.rail){
  if(s<.25)return
  dash(c,a.path,Math.max(1.7,.75/s),'#ece7d9',2.4,2.3)
  if(s>.68)stroke(c,details(a).track,Math.max(.14,.66/s),'#48555b')
  return
 }
 const min=fast?.57:k>=5?.93:1.55
 if(s<min)return
 const p=details(a),thin=Math.max(.145,.71/s),bold=Math.max(.185,.9/s)
 const fade=ramp(s,min,min+.45)
 c.globalAlpha=fade*(fast?.87:.65)
 if(p.median){stroke(c,p.median,Math.max(.39,1.08/s),'#334755');stroke(c,p.median,.155,'#eadebb')}
 stroke(c,p.rim,thin,'#fffcec')
 dash(c,p.shoulder,bold,'#fffcec',39,13)
 c.globalAlpha=fade
 dash(c,p.lanes,bold,'#fffcec',fast?3.4:3,fast?9.5:6.5)
 c.globalAlpha=1
 if(s>3.1&&p.arrows){
  c.globalAlpha=.88*ramp(s,3.1,5.2)
  stroke(c,p.arrows,.225,'#fffcec');c.globalAlpha=1
 }
 if(p.guard&&s>1.3){
  stroke(c,p.guard,Math.max(.34,1.12/s),'#435963')
  stroke(c,p.guard,Math.max(.14,.45/s),'#f6f1dc')
 }
}
function texture(c,atlas){
 if(!atlas?.ink)return
 const bank={}
 return name=>{
  if(bank[name])return bank[name]
  const tile=atlas.ink[name],size=atlas.meta[name]
  if(!tile||!size)return
  const p=c.createPattern(tile,'repeat')
  if(!p)return
  p.setTransform({a:size.wm/tile.width,b:0,c:0,d:size.hm/tile.height,e:0,f:0})
  return bank[name]=p
 }
}
function portal(c,a,end,s){
 const {p,w}=a
 let i=end?p.length-1:0,step=end?-1:1
 const [x,y]=p[i]
 let dx,dy,len
 do{
  i+=step
  if(!p[i])return
  dx=p[i][0]-x;dy=p[i][1]-y
  len=Math.hypot(dx,dy)
 }while(len<.02)
 c.save()
 c.translate(x,y);c.rotate(Math.atan2(dy,dx))
 const k=famille(a.r),double=commun(k)
 const span=w+(double?.22:.65),depth=Math.max(1.85,1.3/s)
 if(double)c.translate(0,end?-.11:.11)
 c.fillStyle='#203346';c.fillRect(-depth*.65,-span*.5,depth,span)
 c.fillStyle='#596c78';c.fillRect(0,-span*.5-.32,Math.max(.55,.65/s),span+.64)
 c.fillStyle=k==='pierre'?'#c3ab8b':k==='berges'?'#ad9a81':'#e7e2cd'
 c.fillRect(.18,-span*.5-.22,Math.max(.23,.36/s),span+.44)
 if(s>1.7){
  const shade=c.createLinearGradient(-5,0,0,0)
  shade.addColorStop(0,'rgba(20,35,43,0)');shade.addColorStop(1,'rgba(20,35,43,.48)')
  c.fillStyle=shade;c.fillRect(-5,-w*.5,5,w)
  c.fillStyle='#f0b664'
  for(const side of [-1,1])if(!double||side===(end?-1:1))c.fillRect(-.72,side*span*.455-.2,.56,.4)
  if(k==='gabarit'&&(a.r.id===141273608?!end:end)){
   for(let j=0;j<9;j++){
    c.fillStyle=j%2?'#ffffff':'#c53a30'
    c.fillRect(-3.85,-span*.5+j*span/9,Math.max(.16,.88/s),span/9)
   }
  }
 }
 c.restore()
}
function tunnelPlan(c,items,s,cut){
 c.lineCap='butt'
 // Muted dashed bands show the underground alignment without replacing the
 // surface streets. The section view exposes a complete carriageway instead.
 if(cut){
  for(const a of items)stroke(c,a.path,a.width+Math.max(1.3,1.8/s),'#ffac45')
  for(const a of items)stroke(c,a.path,a.width,'#425264')
  for(const a of items)paintMarks(c,a,s)
 }else{
  c.globalAlpha=.13
  for(const a of items)stroke(c,a.path,a.width,'#254355')
  c.globalAlpha=.66
  for(const a of items){
   const on=clamp(8/s,4.5,72)
   dash(c,a.path,Math.max(1.16/s,Math.min(.68,a.width*.13)),'#344e5f',on,on*.72)
   if(s>1.3&&a.k>3){
    let edge=a.dashEdge
    if(!edge){
     edge=a.dashEdge=new Path2D()
     offset(edge,a,a.w*.5);offset(edge,a,-a.w*.5)
    }
    dash(c,edge,Math.max(.19,.85/s),'#617886',on,on*.72)
   }
  }
  c.globalAlpha=1
 }
}
// Calculate caps from topology so an approach stops at the portal instead
// of projecting its round end into the tunnel roof. Blend ramps smoothly into
// roads of a different class. The gradients are anchored in map coordinates.
function connections(items,mouths){
 const classes=new Map()
 for(const a of items){
  const u=coord(a.p[0]),v=coord(a.p[a.p.length-1])
  a.flush=mouths.has(u)||mouths.has(v)
  if(!a.r.link&&a.k>=4){
   classes.set(u,a.k);classes.set(v,a.k)
  }
 }
 for(const a of items)if(a.r.link){
  a.from=classes.get(coord(a.p[0]))||a.k
  a.to=classes.get(coord(a.p[a.p.length-1]))||a.k
 }
}
function colour(c,a,col){
 if(!a.r.link||!a.from||a.from===a.k&&a.to===a.k)return col.fill[a.k]
 const u=a.p[0],v=a.p[a.p.length-1],l=Math.hypot(u[0]-v[0],u[1]-v[1])
 if(l<1)return col.fill[a.k]
 const grad=c.createLinearGradient(u[0],u[1],v[0],v[1])
 const t=Math.min(.49,18/l)
 grad.addColorStop(0,col.fill[a.from]);grad.addColorStop(t,col.fill[a.k])
 grad.addColorStop(1-t,col.fill[a.k]);grad.addColorStop(1,col.fill[a.to])
 return grad
}
function surface(c,items,s,deck,col,ink,moving,custom=false){
 if(!items.length&&!custom?.surfaces?.length)return
 const near=s>.37&&!moving,outline=s>.066||deck
 // At each level paint the casings of the entire network first. Filling
 // road surfaces together leaves branches connected at the same grade.
 c.lineCap=deck?'butt':'round'
 if(deck){
  if(near){
   c.save();c.translate(.78,1.15)
   c.globalAlpha=.21
   for(const a of items)stroke(c,a.path,a.width+1.6,'#223841')
   c.restore()
  }
  for(const a of items)stroke(c,a.path,a.width+Math.max(1.65,2.4/s),'#536770')
  for(const a of items)stroke(c,a.path,a.width+Math.max(1.12,1.3/s),'#f4e9cd')
 }else{
  if(near){
   for(const a of items){
    c.lineCap=a.flush?'butt':'round'
    // Leave a planted verge between the east-bank carriageways.
    if(a.quay)stroke(c,a.path,a.width+4.25,'#9bb76f')
    else if(a.fast&&!a.r.link&&a.bank)stroke(c,a.path,a.width+3.35,'#b3c58d')
    if(a.cut&&a.fast){
     stroke(c,a.path,a.width+1.75,'#726e62')
     stroke(c,a.path,a.width+1.29,'#e1d8c6')
    }
   }
  }
  if(outline){
   const rim=Math.max(.31,1.18/s)
   for(const a of items){if(near)c.lineCap=a.flush?'butt':'round';stroke(c,a.path,a.width+rim,col.edge[a.k])}
  }
 }
 for(const a of items){
  if(near&&!deck)c.lineCap=a.flush?'butt':'round'
  stroke(c,a.path,a.width,a.r.rail?'#b9b6ad':near&&!deck?colour(c,a,col):col.fill[a.k])
 }
 if(!deck&&!moving)raccordsPlan(c,items,s,col)
 if(!near)return
 if(custom?.paved)for(const r of custom.paved){if(r.kind==='cycleArea')continue; c.fillStyle=col.fill[r.k];c.fill(pavement(r),'evenodd')}
 if(ink){
  c.globalAlpha=.26*ramp(s,1.65,4.15)
  for(const a of items){
   const pattern=ink(a.k<3?'pave-angers':a.k<5?'enrobe':'enrobe2')
   if(!deck)c.lineCap=a.flush?'butt':'round'
   if(pattern)stroke(c,a.path,a.w,pattern)
  }
  c.globalAlpha=1
 }
 c.lineCap='butt'
 if(!custom)for(const a of items)if(deck||s<=.66||!rapide(a.r)||!sections(a.r))paintMarks(c,a,s)
}
// The same endpoint normals, oblique deck edges and approach widths
// as the meshes. Work in metres so a rotated or scaled plan stays joined.
const teinte=k=>'#'+k.toString(16).padStart(6,'0')
function encrer(c){
 return (A,B,C,D,k)=>{
  c.fillStyle=teinte(k)
  c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.lineTo(C[0],C[1]);c.lineTo(D[0],D[1]);c.closePath();c.fill()
 }
}
import {pieceLibre,zebrasPonts} from './carrefours-ponts.js'
function bridgePlan(c,model,s,deck,bridge=false,grain){
 if(!model||s<.5)return
 c.save()
 for(const r of model){
  if(deck?r.kind!=='deck':bridge?r.kind!=='bridge':r.kind!=='apron')continue
  const p=profilUtile(r)
  if(p.length<2)continue
  const left=p.map(q=>rive(q,-q.w)),right=p.map(q=>rive(q,q.w))
  c.beginPath()
  for(let i=1;i<p.length;){
   const start=i-1
   while(i<p.length&&pieceLibre(r,p[i-1],p[i]))i++
   if(i>start+1){
    c.moveTo(left[start][0],left[start][1])
    for(let j=start+1;j<i;j++)c.lineTo(left[j][0],left[j][1])
    for(let j=i-1;j>=start;j--)c.lineTo(right[j][0],right[j][1])
    c.closePath()
   }
   i++
  }
  c.fillStyle=deck?(r.k>=7?'#89959b':'#dbd6c9'):teinte(couleurPont(r))
  c.fill()
  if(grain&&!deck&&bitume(r))grain()
  if(deck||bridge&&!r.shared){
   c.lineWidth=Math.max(.31,1.05/s);c.strokeStyle='#516870'
   for(const bord of [left,right]){
    if(bridge&&(bord===left?r.edgeL:r.edgeR)===false)continue
    c.beginPath()
    for(let i=1;i<bord.length;i++){
     if(!pieceLibre(r,p[i-1],p[i])||!riveLibre(r,bord===left?-1:1,(p[i-1].l+p[i].l)*.5))continue
     const [a,b]=bord[i-1],[x,y]=bord[i];c.moveTo(a,b);c.lineTo(x,y)
    }
    c.stroke()
   }
  }
 }
 c.restore()
}
function jointsPlan(c,model,s,options){
 const items=[],emit=encrer(c)
 for(const r of model){
  if(!['bridge','deck','apron','tunnel'].includes(r.kind)||r.xy.length<2)continue
  const line=profilUtile(r)
  if(line.length<2)continue
  items.push({r,line})
  if(r.kind==='tunnel'&&!options.cut){
   if(r.start)bouche(r,line[0],-1,'plan',emit)
   if(r.end)bouche(r,line.at(-1),1,'plan',emit)
  }
 }
 finitions(items,'plan',emit)
 for(const {r,line}of items){
  if(r.kind==='deck'||r.kind==='tunnel')continue
  if(r.rail==='rail')layTrack(c,{lines:[r.xy.map(([x,y])=>({x,y}))],path:linework(r).path},s)
  else if(r.rail==='tram'){if(!options.tramDetails)paintMarks(c,linework(r),s)}
  else if(!options.recorded)for(let i=1;i<line.length;i++)marquesPont(r,line[i-1],line[i],s,emit)
 }
 if(!options.recorded)zebrasPonts(items,emit)
}
export function drawRoads(c,lines,s,volume,options={}){
 if(!lines||!(s>0))return
 const cut=!!options.cut,moving=!!options.moving
 const col=palette(s),ink=!moving&&s>1.65&&texture(c,options.materials)
 const mouths=new Set()
 const ground=[[],[],[],[],[],[],[],[],[]],bridges=[],tunnels=[]
 for(const r of lines){
  if(!r.xy||r.xy.length<2)continue
  const raised=r.kind==='bridge',hidden=below(r)
  if(hidden&&s>.37){
   if(r.start!==false)mouths.add(coord(r.xy[0]))
   if(r.end!==false)mouths.add(coord(r.xy[r.xy.length-1]))
  }
  if(volume&&(raised||hidden))continue
  if(r.k<3&&s<.1||r.k===3&&s<.04||r.k===0&&s<.28&&!r.rail)continue
  const a=linework(r)
  a.width=Math.max(a.w,minPx[a.k]*(r.link?.66:1)/s)
  if(hidden)tunnels.push(a)
  else if(raised)(bridges[clamp(r.d|0,1,6)]??=[]).push(a)
  else ground[a.k].push(a)
 }
 c.save()
 c.lineJoin='round'
 if(tunnels.length&&!cut)tunnelPlan(c,tunnels,s,false)
 const surfaceRoads=[]
 for(const group of ground)for(const a of group)surfaceRoads.push(a)
 if(s>.37&&!moving)connections(surfaceRoads,mouths)
 if(!volume&&s>.18&&(!options.model||s<=1.5||moving))for(const f of options.bridges||[]){
   if(!f.path)continue
   c.fillStyle='#ded9ce';c.fill(f.path,'evenodd')
   stroke(c,f.path,Math.max(.2,.8/s),'#888e8a')
 }
 if(options.street?.surfaces?.length&&!moving){
  // Preserve the existing treatment of lips along cuttings and embankments.
  for(const a of surfaceRoads){
   if(a.quay)stroke(c,a.path,a.width+4.25,'#9bb76f')
   else if(a.fast&&!a.r.link&&a.bank)stroke(c,a.path,a.width+3.35,'#b3c58d')
   if(a.cut&&a.fast){
    stroke(c,a.path,a.width+1.75,'#726e62')
    stroke(c,a.path,a.width+1.29,'#e1d8c6')
   }
  }
  drawAsphalt(c,options.street,s,ink,surfaceRoads,!cut&&!options.recorded)
  const rail=surfaceRoads.filter(a=>a.r.rail)
  if(rail.length)surface(c,rail,s,false,col,ink,false,true)
 }else surface(c,surfaceRoads,s,false,col,ink,moving,options.street||options.recorded)
 if(s>.66&&!moving&&!cut&&!options.recorded)corridors(c,s,surfaceRoads,options.street?.paints,ink)
 options.after?.()
 if(s>.66&&!cut&&!options.recorded&&surfaceRoads.some(a=>auNordEst.has(a.r.id)))bretelle(c,s,ink)
 if(s>.66&&!cut&&!options.recorded&&surfaceRoads.some(a=>auLayon.has(a.r.id)))voieInsertion(c,s,ink)
 if(s>.66&&!cut&&!options.recorded&&surfaceRoads.some(a=>a.r.id===147125836||a.r.id===767867790))saintSylvain(c,s,ink)
 if(s>.66&&!cut&&!options.recorded&&surfaceRoads.some(a=>auDroitDuDepot.has(a.r.id)))pertuis(c,s,!volume,ink)
 if(options.model&&!moving&&!options.recorded&&(volume?s>.58:s>1.5))masqueAcces(c,options.model,s)

 if(!volume){
  const grain=options.model?.length&&grainRoute(c,s,ink&&!options.recorded)
  bridgePlan(c,options.model,s,true)
  bridgePlan(c,options.model,s,false,false,grain)
  const detailed=s>1.5&&options.model&&!moving
  for(const group of bridges)if(group){
   if(detailed)bridgePlan(c,group.map(a=>a.r),s,false,true,grain)
   else surface(c,group,s,true,col,ink,moving,options.recorded)
  }
  if(detailed&&options.model.some(r=>r.id===565956787)){
   // Both slip roads diverge over a skew crossing. Their separators are
   // carried by the structure even where the centreline is no longer tagged.
   const collect=id=>options.model.filter(r=>r.id===id).flatMap(r=>r.xy.map(([x,y],i)=>[x,y,(r.widths?.[i]||r.w)*.5])).sort((a,b)=>a[0]-b[0])
   const yAt=(p,x,d)=>{
    let i=1
    while(i<p.length-1&&p[i][0]<x)i++
    const a=p[i-1],b=p[i],t=(x-a[0])/(b[0]-a[0]||1)
    return a[1]+(b[1]-a[1])*t+d*(a[2]+(b[2]-a[2])*t-.34)
   }
   for(const [main,ramp,side] of [[565956786,565956785,-1],[565956787,565956789,1]]){
    const P=collect(main),Q=collect(ramp)
    if(!P.length||!Q.length)continue
    const l=Math.max(P[0][0],Q[0][0]),h=Math.min(P.at(-1)[0],Q.at(-1)[0])
    c.fillStyle='#63768a'
    c.beginPath()
    for(let i=0;i<=24;i++){const x=l+(h-l)*i/24;c.lineTo(x,yAt(P,x,side))}
    for(let i=24;i>=0;i--){
     const x=l+(h-l)*i/24,m=yAt(P,x,side),n=yAt(Q,x,-side)
     c.lineTo(x,m+(n-m)*Math.min(1,(x-l)/15,(h-x)/15))
    }
    c.closePath();c.fill()
    const mid=new Path2D()
    for(let x=l+12;x<=h-12;x+=side>0?1:3.6){
     const u=yAt(P,x,side),v=yAt(Q,x,-side)
     if(side>0)mid.lineTo(x,(u+v)*.5)
     else if(Math.abs(u-v)>1.05){mid.moveTo(x,u);mid.lineTo(x-1.22,(u+v)*.5+.22);mid.lineTo(x,v)}
    }
    if(side>0)stroke(c,mid,.72,'#536572')
    stroke(c,mid,side>0?.23:.33,'#f9f6ec')
   }
  }
  if(detailed)jointsPlan(c,options.model,s,options)
  if(tunnels.length&&cut)tunnelPlan(c,tunnels,s,true)
  if(!moving&&s>.37)for(const a of tunnels){
   if(a.w*s<3)continue
   if(a.r.start!==false)portal(c,a,false,s)
   if(a.r.end!==false)portal(c,a,true,s)
  }
 }
 c.restore()
}
