import {passagesMaine,remplaces} from './passages-maine.js'
import {measured,reserver} from './reservations.js'
import {dejaPeint} from './traits-releves.js'
import {rapide,sections} from './corridors.js'
import {bikeSlots} from './profil-voirie.js'
const completes={"1271432160/0":[[[-3900.61,-1262.885],[-3900.435,-1263.375],[-3897.385,-1262.285],[-3897.555,-1261.8]]],"1276333627/0":[[[-1074.335,-2115.105],[-1074.135,-2114.675],[-1077.07,-2113.335],[-1077.27,-2113.765]]],"1271574183/0":[[[-3413.765,1024.83],[-3413.69,1025.34],[-3416.885,1025.785],[-3416.955,1025.27]]],"1501767614/0":[[[4277.15,2929.18],[4276.895,2929.665],[4274.19,2928.28],[4274.435,2927.795]]],"1266608021/0":[[[-969.955,-847.01],[-969.65,-846.595],[-971.835,-845.005],[-972.14,-845.425]]],"993410083/0":[[[-1113.84,-2087.98],[-1114.005,-2088.46],[-1111.03,-2089.455],[-1110.87,-2088.975]]],"990918109/0":[[[-3633.455,960.955],[-3633.275,960.52],[-3630.355,961.69],[-3630.53,962.125]]],"5489819810/0":[[[-5042.025,-7428.765],[-5042.175,-7428.27],[-5045.195,-7429.17],[-5045.045,-7429.665]]],"1300351002/0":[[[-5253.265,-1950.075],[-5253.305,-1949.59],[-5256.295,-1949.83],[-5256.255,-1950.315]]],"1316977750/0":[[[7285.08,2644.385],[7284.565,2644.5],[7283.875,2641.43],[7284.395,2641.315]]],"5364070778/0":[[[-5063.535,-7433.325],[-5063.515,-7432.81],[-5066.515,-7432.74],[-5066.53,-7433.25]]],"4807186683/0":[[[8733.605,5651.695],[8733.62,5651.2],[8736.62,5651.31],[8736.6,5651.81]]],"1467156314/0":[[[2243.2,2412.335],[2242.73,2412.19],[2243.615,2409.325],[2244.09,2409.47]]],"1276333717/0":[[[-644.51,-1858.24],[-644.38,-1858.725],[-641.48,-1857.965],[-641.6,-1857.48]]],"1419024454/0":[[[3566.725,107.68],[3567.19,107.86],[3566.165,110.515],[3565.7,110.335]]],"1317689165/0":[[[6419.41,1832.82],[6419.9,1832.68],[6420.74,1835.56],[6420.25,1835.7]]],"1308580947/0":[[[-11985.0,683.155],[-11984.645,682.91],[-11983.365,684.77],[-11983.725,685.015]]],"1275353606/0":[[[1908.925,-2057.65],[1909.155,-2057.21],[1906.74,-2055.95],[1906.51,-2056.395]]],"11030881185/0":[[[17797.215,6821.205],[17797.32,6820.69],[17800.115,6821.235],[17800.015,6821.75]]]}
// Dessin V8. Les données observées restent prioritaires et se dessinent en
// dernier. Les masques de contraste sont consultables via le seul mode Traces.
import {asphaltPath} from './chaussees.js'
import {linework,trace} from './voirie.js'
import {arrowsFor,stopLine} from './signalisation.js'

const white='#fffef3', honey='#ffda65',grey='#f8f6e8'
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function poly(c,p,closed=false){
 c.moveTo(...p[0])
 for(let i=1;i<p.length;i++)c.lineTo(...p[i])
 if(closed)c.closePath()
}
function run(c,p,w,col=white,dash=[],phase=0){
 if(w<.001||p.length<2)return
 c.setLineDash(dash);c.lineDashOffset=phase;c.lineWidth=w
 c.strokeStyle=col;c.beginPath();poly(c,p);c.stroke()
}
function glyph(c,r){
 const [a,b,,d]=r.xy
 c.save()
 c.transform((b[0]-a[0])*.5,(b[1]-a[1])*.5,(d[0]-a[0])*.5,(d[1]-a[1])*.5,(b[0]+d[0])*.5,(b[1]+d[1])*.5)
 c.strokeStyle=c.fillStyle=white
 c.lineJoin=c.lineCap='round'
 c.lineWidth=.12
 c.beginPath();c.arc(0,0,.92,0,Math.PI*2);c.stroke()
 c.beginPath();c.ellipse(.289,0,.19,.52,0,0,Math.PI*2);c.stroke()
 c.beginPath();c.moveTo(-.5,-.35)
 c.bezierCurveTo(-.44,-.64,-.09,-.57,-.09,-.28)
 c.quadraticCurveTo(-.09,-.035,-.31,-.025)
 c.bezierCurveTo(.04,-.03,-.05,.5,-.26,.5)
 c.quadraticCurveTo(-.46,.51,-.51,.3);c.stroke()
 c.restore()
}
// Les motifs observés sont traités comme des aplats mesurés. Pas d'ombre,
// d'agrandissement du masque bitmap ou de seconde marque par transparence.
export function drawInk(c,items,s){
 if(!items?.length)return
 c.save()
 c.lineJoin='round';c.lineCap='butt';c.setLineDash([]);c.lineDashOffset=0
 const buckets=new Map()
 for(const r of items){
  if(dejaPeint.has(r.uid))continue
  if(r.type==='speed'){glyph(c,r);continue}
  if(r.closed){c.fillStyle=r.yellow?honey:white;c.beginPath();poly(c,r.xy,true);c.fill();continue}
  const k=Math.round(r.w*100)*(r.yellow?-1:1)
  if(!buckets.has(k))buckets.set(k,[])
  buckets.get(k).push(r)
 }
 for(const [k,rs] of buckets){
  c.lineWidth=Math.max(.72/s,Math.abs(k)*.01)
  c.strokeStyle=k<0?honey:white
  c.beginPath()
  for(const r of rs)poly(c,r.xy)
  c.stroke()
 }
 c.restore()
}
// Découpes en fonction des traversées et des carrefours réellement connexes.
// L'appariement des extrémités se fait sur l'axe lui-même, avant décalage.
function geometry(r){
 const p=r.xy,ns=[],split=new Set(r.junctions)
 let d=0
 for(let i=0;i<p.length;i++){
  const [x,y]=p[i],last=ns[ns.length-1],q={x,y,d,split:i===0||i===p.length-1||split.has(i)}
  if(last){
   const dx=x-last.x,dy=y-last.y,l=Math.hypot(dx,dy)
   if(l<.04){if(q.split)last.split=true;continue}
   q.nx=-dy/l;q.ny=dx/l
   if(ns.length===1){last.nx=q.nx;last.ny=q.ny}
   else{
    const den=Math.max(.9,1+last.nx*q.nx+last.ny*q.ny)
    last.nx=(last.nx+q.nx)/den;last.ny=(last.ny+q.ny)/den
   }
   d+=l;q.d=d
  }
  ns.push(q)
 }
 return ns
}
function parts(r,ns,off,gap,extra,fn){
 let along=0
 // Longueur réelle de la ligne parallèle. L'espace réservé pour une
 // traversée n'enlève aucune distance à la cadence des tirets qui suivent.
 const dOffset=[0]
 for(let j=1;j<ns.length;j++){
  const a=ns[j-1],b=ns[j]
  dOffset.push(dOffset[j-1]+Math.hypot(b.x-a.x+off*(b.nx-a.nx),b.y-a.y+off*(b.ny-a.ny)))
 }
 const intervals=ns.filter(t=>t.split&&gap(t)).map(q=>[q.d-gap(q),q.d+gap(q)]).concat(extra).sort((a,b)=>a[0]-b[0])
 intervals.push([ns.at(-1).d,Infinity])
 let i=1
 for(const [b,z]of intervals){
  if(b-along>.35){
   const path=[]
   let depart=0
   for(;i<ns.length;i++){
    const a=ns[i-1],q=ns[i]
    if(a.d>=b)break
    if(q.d<=along)continue
    for(const d of [Math.max(a.d,along),Math.min(q.d,b)]){
     if(path.length&&d===a.d)continue
     const f=(d-a.d)/(q.d-a.d)
     if(!path.length)depart=dOffset[i-1]+(dOffset[i]-dOffset[i-1])*f
     path.push([a.x+(q.x-a.x)*f+off*(a.nx+(q.nx-a.nx)*f),a.y+(q.y-a.y)*f+off*(a.ny+(q.ny-a.ny)*f)])
    }
    if(q.d>=b)break
   }
   if(path.length>1)fn(path,depart)
  }
  along=Math.max(z,along)
 }
}
function graph(roads){
 const graph=new Map()
 for(const r of roads){
  if(r.k<3||r.kind==='tunnel')continue
  const p=r.xy
  for(const i of new Set([0,p.length-1,...(r.junctions||[])])){
   const a=p[i]
   if(!a)continue
   const h=a[0]+','+a[1]
   if(!graph.has(h))graph.set(h,[])
   graph.get(h).push(r)
  }
 }
 return graph
}
function channels(c,r,g,s,turns,close){
 if(r.w<2.6||r.round||r.k<3||r.kind==='tunnel')return
 const ns=geometry(r)
 if(ns.length<2)return
 // Bissectrice commune en bout de tronçon. Une rue découpée dans OSM
 // ne doit pas produire deux bords ni une interruption du marquage.
 for(const t of [ns[0],ns.at(-1)]){
  const adj=g.get(t.x+','+t.y)
  if(adj?.length!==2)continue
  const b=adj.find(q=>q!==r)
  if(!b||b.round||r.n!==b.n||Math.abs(r.w-b.w)>=1.9)continue
  const p=b.xy,start=p[0][0]===t.x&&p[0][1]===t.y
  if(!start&&(p.at(-1)[0]!==t.x||p.at(-1)[1]!==t.y))continue
  const pt=p[start?1:p.length-2],x=pt[0]-t.x,y=pt[1]-t.y
  const len=Math.hypot(x,y)*(t===ns[0]?-1:1)
  if(Math.abs(len)<.04)continue
  const nx=-y/len,ny=x/len,dot=nx*t.nx+ny*t.ny
  if(dot<.45)continue
  const k=(r.w+b.w)/(2*r.w*(1+dot))
  t.nx=(t.nx+nx)*k;t.ny=(t.ny+ny)*k
 }
 const w=r.w,n=clamp(r.n||1,1,8)
 let l=-w*.5,h=w*.5
 const high=r.k===8&&r.one&&!r.link&&w>n*3.35+1.4
 if(high){if(r.reverse)l+=2.05;else h-=2.05}
 const wide=Math.max(.2,.82/s),thin=Math.max(.15,.74/s)
 const gap=t=>{
  const others=g.get(t.x+','+t.y)?.filter(v=>v!==r)
  if(!others?.length)return 0
  if(others.length===1&&[others[0].xy[0],others[0].xy.at(-1)].some(a=>a[0]===t.x&&a[1]===t.y)&&!others[0].round&&others[0].n===r.n&&Math.abs(others[0].w-r.w)<1.9&&(t===ns[0]||t===ns.at(-1)))return 0
  // Motorway links are handled at their own centreline, retaining the through lanes.
  if(r.k>=7&&!r.link&&others.every(q=>q.link||q.k<r.k))return 0
  return clamp(Math.max(...others.map(v=>v.w))*.5+.52,2,8.2)
 }
 // Un lien très court entre deux nœuds du même carrefour ne porte
 // aucune rive intérieure. Préserver les observations et les priorités.
 if(r.link&&r.k<=6&&n===1&&ns.at(-1).d<12&&gap(ns[0])&&gap(ns.at(-1)))return
 const extra=[]
 for(const q of turns){
  for(let i=1;i<ns.length;i++){
   const a=ns[i-1],b=ns[i],v=b.d-a.d
   const x=(b.x-a.x)/v,y=(b.y-a.y)/v
   const t=(q.x-a.x)*x+(q.y-a.y)*y
   if(t<-.1||t>v+.1||Math.abs((q.x-a.x)*y-(q.y-a.y)*x)>w*.55)continue
   const delta=q.kind==='crossing'?(q.w||3)*.51+.55:.47
   extra.push([a.d+t-delta,a.d+t+delta]);break
  }
 }
 // Keep the cadence along the curvilinear length of a line. Full dash
 // periods are withheld wherever the orthophoto already resolves the line.
 const occupied=(off,paint,phase)=>{
  const freeze=paint?2.45:1.55,stop=paint?3.5:2.9,remove=extra.slice()
  let open
  for(let i=1;i<ns.length;i++){
   const a=ns[i-1],b=ns[i],l=b.d-a.d,n=Math.ceil(l/1.82)
   for(let j=0;j<=n;j++){
    const u=j/n,d=a.d+l*u,x=a.x+(b.x-a.x)*u+(a.nx+(b.nx-a.nx)*u)*off,y=a.y+(b.y-a.y)*u+(a.ny+(b.ny-a.ny)*u)*off
    if(close(x,y,freeze,paint?checkers:longitudinal)){
     open=reserver(remove,open,d,stop,paint?0:Math.min(11,phase[1]||5))
    }
   }
  }
  return remove
 }
 const stripe=(off,weight,phase,col=grey)=>{
  parts(r,ns,off,gap,occupied(off,weight>.55,phase),(p,d)=>{
   const l=p.slice(1).reduce((n,q,i)=>n+distance(q,p[i]),0)
   if(l<(weight>.55?3:phase.length?1.42:.75))return
   if(phase.length)d%=phase[0]+phase[1]
   run(c,p,weight,col,phase,d)
  })
 }
 for(const v of bikeSlots(r)){
  if(r.id!==31049380&&r.id!==704628643)stripe(v.offset,v.soft?.48:v.b-.18,[],v.soft?'rgba(63,147,129,.16)':'rgba(63,147,129,.22)')
  if(v.soft)continue
  if(v.side==='R')h=v.divider;else l=v.divider
  if(r.marking!==false)stripe(v.divider,wide,[3,1.33])
 }
 let bus=new Set()
 if(r.busOnly)stripe(0,w-.24,[],'rgba(171,93,76,.28)')
 else for(const [v,rev]of [[r.bus,!!r.reverse],[r.busF,false],[r.busB,true]]){
  if(!v)continue
  const a=v.split('|')
  if(a.length>n)continue
  for(let i=0;i<a.length;i++)if(a[i]==='designated'){
   const lane=rev?a.length-1-i:n-a.length+i
   if(!bus.has(lane))stripe(l+(lane+.5)*(h-l)/n,(h-l)/n-.22,[],'rgba(171,93,76,.32)')
   bus.add(lane)
  }
 }
 if(r.marking===false)return
 if(r.k>=6||r.k>=5&&r.link){
  for(const edge of [l+.18,h-.18]){
   const shoulder=high&&(r.reverse?edge<0:edge>0)
   stripe(edge,shoulder?wide:thin,shoulder?[39,13]:[])
  }
 }
 if(n>1&&(h-l)/n>=2.12&&(r.k>=5||r.marking===true||r.nn==='OSM'&&r.k>=4||r.turn||r.turnB||r.turnF)){
  for(let i=1;i<n;i++){
   const heavy=bus.has(i)||bus.has(i-1)
   const dash=heavy?[3,1.33]:r.k>=7?[3,10]:r.k===6?[3,10]:[1.5,5]
   stripe(l+(h-l)*i/n,heavy?wide:thin,dash)
  }
 }
}
function bikeGlyph(c){
     c.lineWidth=.079;c.beginPath()
     for(const i of [-1,1]){c.moveTo(.125,i*.53);c.ellipse(0,i*.53,.127,.258,0,0,Math.PI*2)}
     c.moveTo(0,.39);c.lineTo(-.25,.04);c.lineTo(.22,-.13);c.moveTo(0,-.52);c.lineTo(0,-.26);c.lineTo(-.32,-.4);c.moveTo(.3,-.4);c.lineTo(0,-.26);c.moveTo(-.33,.25);c.lineTo(-.22,.04);c.lineTo(.21,.03);c.lineTo(.32,.23);c.stroke()
     c.beginPath();c.arc(0,-.109,.147,0,Math.PI*2);c.fill()
}
function zebra(c,r,s){
 if(!r.marked)return
 const a=r.xy,w=clamp(r.w||3,1,7)
 // Quai du Roi de Pologne. The painted stripes are oblique, unlike the
 // perpendicular pattern usually generated for crossings.
 if(r.id===810682188){
  for(let i=0;i<8;i++){
   const x=-520.41+.844*i,y=27.65+.575*i
   run(c,[[x-1.355,y+.929],[x+1.355,y-.929]],.48,white)
  }
  return
 }
 if(r.style==='pictograms'&&r.bike){
  const [x,y]=a[0],dx=a.at(-1)[0]-x,dy=a.at(-1)[1]-y
  const n=Math.max(1,Math.floor(Math.hypot(dx,dy)/3.35))
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx)+Math.PI/2)
  c.fillStyle=c.strokeStyle=white;c.lineCap='round';c.lineJoin='round';c.setLineDash([])
  for(let i=0;i<n;i++){
   c.save();c.translate(0,-(i+.5)*Math.hypot(dx,dy)/n)
   bikeGlyph(c);c.restore()
  }
  c.restore();return
 }
 if(r.style==='surface'){run(c,a,w,'#a4a39f');run(c,a,w-.13,'#b3b0aa');return}
 if(['dashes','lines','dots'].includes(r.style)){
  const ns=geometry(r)
  if(ns.length<2)return
  for(const sign of [-1,1])parts(r,ns,w*.46*sign,()=>0,[],p=>run(c,p,r.style==='lines'?.17:.3,white,r.style==='lines'?[]:[r.style==='dots'?.28:.65,.52]))
  return
 }
 const l=a.slice(1).reduce((s,p,i)=>s+distance(a[i],p),0)
 if(l<1)return
 // Square ended bands, centred across each carriageway.
 run(c,a,w,white,[.5,.5],(.75-l%1*.5)%1)
}


// No rectangle erasure beneath recorded paint. Exclude complete inferred
// strokes near a measured object and defer to sharp vector geometry.
const checkers=new Set(['checker','crosswalk'])
function drawYield(c,q,axes,close){
 const bar=stopLine(q,axes.get(q.road))
 if(!(bar?.length>=2))return
 const [a,b]=bar,w=distance(a,b)
 if(w<.75||close((a[0]+b[0])/2,(a[1]+b[1])/2,1.55,new Set(['bar','yield','checker','triangle'])))return
 if(q.kind==='stop'){run(c,bar,.5,white);return}
 // Alternate 50 cm squares and equal gaps, symmetrically placed at either edge.
 const n=Math.max(2,Math.floor(w+.66)),step=Math.min(.5,w/(n*2-1)),start=(w-step*(n*2-1))*.5
 const pos=d=>[a[0]+(b[0]-a[0])*d/w,a[1]+(b[1]-a[1])*d/w]
 for(let i=0;i<n;i++)run(c,[pos(start+step*i*2),pos(start+step*(i*2+1))],.5,white)
}
function direction(c,item){
 c.save();c.translate(item.x,item.y);c.rotate(item.angle)
 c.scale(1,clamp(item.laneWidth*.37,.74,1.18))
 c.fillStyle=grey
 for(const rule of item.rules){
  const left=rule.endsWith('left'),right=rule.endsWith('right'),sign=left?-1:1
  c.save();c.scale(1,sign)
  c.beginPath()
  if(!left&&!right)poly(c,[[-1.95,-.1],[.05,-.1],[.05,-.34],[1.95,0],[.05,.34],[.05,.1],[-1.95,.1]],true)
  else if(rule.startsWith('slight')||rule.startsWith('merge'))poly(c,[[-1.95,-.105],[-.3,-.105],[.53,.29],[.65,.048],[1.9,.98],[.34,.69],[.45,.49],[-.34,.105],[-1.95,.105]],true)
  else{
   const turn=item.rules.includes('through')
   if(turn)c.translate(-.78,0)
   poly(c,[[turn?-1.17:-1.95,-.1],[.44,-.1],[.91,.54],[1.12,.39],[1.48,.99],[.54,.99],[.73,.75],[.29,.1],[turn?-1.17:-1.95,.1]],true)
  }
  c.fill();c.restore()
 }
 c.restore()
}
const longitudinal=new Set(['line','dash','arrow','chevron','hatch','crosswalk'])
const arrows=new Set(['arrow','speed','checker','triangle','chevron','hatch'])
function drawGeometry(c,f,m){
 const s=m.s
 const g=graph(f.roads),axes=new Map(),intersections=new Map()
 const paired=new Set()
 const bands=new Path2D()
 for(const q of f.stripes){
  paired.add(q.id+'/'+(q.segment||0))
  if(remplaces.has(String(q.id))||String(q.id)==='7282935330')continue
  for(const stripe of q.stripes)poly(bands,stripe,true)
  for(const a of completes[q.id+'/'+(q.segment||0)]||[])poly(bands,a,true)
  // Les Ponts-de-Cé, x020. La voiture masque deux bandes confirmées
  // au sol. Interpolation au dessin uniquement, sans toucher aux mesures.
  if(String(q.id)==='7061648743'&&q.stripes.length===5){
   for(const t of [1/3,2/3])poly(bands,q.stripes[2].map(([x,y],i)=>[
    x+(q.stripes[3][i][0]-x)*t,y+(q.stripes[3][i][1]-y)*t
   ]),true)
  }
 }
 // The geometry of a crossing can be split among several OSM ways.
 // Reject isolated bits of the same zebra detected as thin lane markings.
 const remaining=f.cross.filter(q=>q.marked&&!remplaces.has(String(q.id))&&!paired.has(q.id+'/'+(q.segment||0)))
 const inferred=remaining.filter(q=>!q.style||q.style==='zebra'||q.style==='pictograms'&&q.bike).map(q=>({type:'crosswalk',xy:q.xy}))
 const duplicate=measured(inferred.concat(passagesMaine))
 const paints=f.paints.filter(r=>{
  if(dejaPeint.has(r.uid))return false
  // The eight kerb studs in Buffon are drawn by tactile() on the sidewalk.
  if(r.tile==='m004'&&r.manual&&r.type==='bar'&&r.w===.47)return false
  if(r.manual||r.closed||!['line','dash','bar'].includes(r.type))return true
  const a=r.xy[0],b=r.xy.at(-1)
  if(distance(a,b)>5.35)return true
  return !duplicate((a[0]+b[0])/2,(a[1]+b[1])/2,1.52)
 })
 const crossings=inferred.concat(f.stripes.map(q=>({type:'crosswalk',xy:q.xy})))
 const seen=measured(paints.concat(crossings,passagesMaine))
 for(const q of f.signs){
  if(!q.road)continue
  if(!intersections.has(q.road))intersections.set(q.road,[])
  intersections.get(q.road).push(q)
 }
 const extent=m.w&&m.h&&s?Math.hypot(m.w,m.h)/(Math.max(.25,m.cp||1)*s)+60:Infinity
 const close=(x,y,d,type)=>Math.abs(x-m.X)>extent||Math.abs(y-m.Y)>extent||seen(x,y,d,type)
 const cycle=[]
 for(const r of f.roads){
  axes.set(r.id,r)
  if(r.kind==='tunnel'||r.w<2.6||r.k<3)continue
  if(r.round){
   // Repère cyclable discret, sans ligne fictive à travers les entrées.
   for(const v of bikeSlots(r))if(v.soft){
    parts(r,geometry(r),v.offset,()=>1.1,[],p=>run(c,p,.48,'rgba(63,147,129,.20)'))
   }
   continue
  }
  const nearby=intersections.get(r.id)||[]
  if(!rapide(r)||!sections(r)||m.layers?.cutaway)channels(c,r,g,s,nearby,close)
  if(s>3.65&&(r.cycleR||r.cycleL||r.busOnly||r.bus))cycle.push(r)
 }
 for(const r of f.roads)if((r.turn||r.turnF||r.turnB)&&r.kind!=='tunnel'){
  for(const item of arrowsFor(r,intersections.get(r.id)||[]))if(!seen(item.x,item.y,5.25,arrows)&&!seen(item.x,item.y,1.1,'any'))direction(c,item)
 }
 for(const q of f.signs)if(q.kind==='stop'||q.kind==='yield')drawYield(c,q,axes,seen)
 for(const q of remaining)zebra(c,q,s)
 c.setLineDash([]);c.lineDashOffset=0;laneGlyphs(c,cycle,s,f.images)
 drawInk(c,paints,s)
 c.fillStyle=white;c.fill(bands)
}
export function drawMarkings(c,f,m,scratch){
 if(m.layers.recorded){
  c.save()
  c.imageSmoothingEnabled=true
  for(const r of f.images)if(r.img)c.drawImage(r.img,r.x,r.y,r.width*r.step,r.height*r.step)
  c.restore()
  return
 }
 const a=scratch()
 a.save();a.lineJoin='round';a.lineCap='butt';a.setLineDash([])
 if(f.surfaces?.length)a.clip(asphaltPath(f.surfaces),'nonzero')
 drawGeometry(a,f,m)
 a.restore()
 // Les passages sur pavé ou sur matériau indéterminé ont leur propre
 // emprise relevée. Elle ne sert ni aux files ni aux marques calculées.
 // Les bandes observées sur pavé ou sur un pont ont leur propre emprise.
 a.beginPath()
 for(const q of passagesMaine)for(const ring of q.stripes)poly(a,ring,true)
 for(const q of f.stripes)if(String(q.id)==='7282935330')for(const ring of q.stripes)poly(a,ring,true)
 a.fillStyle=white;a.fill()
 for(const q of f.stripes)if(q.passage&&!remplaces.has(String(q.id))){
  a.save()
  const p=new Path2D()
  for(const ring of q.passage)poly(p,ring,true)
  a.clip(p)
  a.beginPath()
  for(const band of q.stripes)poly(a,band,true)
  a.fillStyle=white;a.fill();a.restore()
 }
 // Remove road islands, including linear footway refuges.
 a.save();a.globalCompositeOperation='destination-out'
 a.fillStyle='#fff'
 for(const r of f.refuges||[]){
  if(r.area){a.beginPath();poly(a,r.xy,true);a.fill()}
  else{a.lineCap='round';run(a,r.xy,r.w+.14,'#fff')}
 }
 a.restore()
 c.save();c.resetTransform();c.drawImage(a.canvas,0,0);c.restore()
}

function laneGlyphs(c,roads,s,images){
 if(s<3.65)return
 c.save();c.fillStyle=c.strokeStyle=white;c.lineCap='round';c.lineJoin='round'
 const inPhoto=(x,y)=>images?.some(v=>x>=v.x-3&&x<v.x+v.width*v.step+3&&y>=v.y-3&&y<v.y+v.height*v.step+3)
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
     bikeGlyph(c)
    }
    c.restore()
   }
  }
 }
 c.restore()
}
