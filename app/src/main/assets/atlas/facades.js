import {teinteRue} from './mail.js'
import {nef,pignons} from './nefs.js'
import {clocher} from './clochers.js'
import {versants,faitages} from './versants.js'
import {orientation} from './profil.js'
import {tuileCanvas,couverture,parement} from './parements.js'
import {volumeEstime,bordsEstimes} from './volumes.js'
import {frontons} from './frontons.js'
import {reliefsBlender} from './reperes-blender.js'
import {travéesDuPan,bardage,peindre,nbTravees,mitoyen,reliefs} from './architecture.js'
import {courtine,remparts} from './patrimoine.js'
import {frontTheatre} from './theatre.js'
import {profilLocal,localDetail} from './quartiers.js'
import {murPole,toitPole} from './poles.js'
import {murLieu,baiesRetrait} from './edifices.js'
import {facadeMaterials,wallPixel} from './matieres.js'
import {color,clamp} from './formes.js'
const roofColors=[0x516789,0x435877,0x5e7593,0x637b98,0x67778e,0x586d90,0x52667c,0x768399,0x496487,0xa86345,0xc17551,0x6a7893,0x596f8f,0x6e8299]
const palettes=[0xf1dfbc,0xf6e6c8,0xe7d2ab,0xe8c5a6,0xffe6bf,0xe2d6c3,0xffeac4,0xe9ded2,0xf8ebd3]
const stains=['#3c6476','#366357','#844437','#26666a','#273f5b','#4a696b','#2d554a']
function surface(c,w,h,body,ratio,n,levels,kind,seed,door,shop,modern,house,hauteur=0,bois=0){
 const W=ratio,H=levels*3.2,dx=W/n
 c.scale(w/W,h/H)
 const rect=(x,y,b,d,k)=>{c.fillStyle=k;c.fillRect(x,y,b,d)}
 const paint=stains[seed%stains.length]
 // Les pans courants sans kit reçoivent le même enduit que le survol.
 const grain=hauteur>0&&Math.min(w/W,h/hauteur)>=2.8
 if(grain){
  const motif=c.createPattern(tuileCanvas(kind==='nef'?'tuffeau':'enduit',body),'repeat')
  motif.setTransform({a:1/40,d:H/(40*hauteur),f:H})
  rect(0,0,W,H,motif)
 }else rect(0,0,W,H,'#'+body.toString(16).padStart(6,'0'))
 rect(0,H-.38,W,.38,'rgba(49,60,67,.25)')
 if(kind==='castle'){
  for(let y=.4;y<H;y+=1.55)rect(0,y,W,1.05,'#665f5a')
  for(let y=.6;y<H;y+=3.1)for(let x=1;x<W;x+=4.5)rect(x,y,.16,.9,'#292736')
  return
 }
 const eglise=kind==='church'
 if(!modern&&!grain){
  for(let j=0;j<H*2;j++){
   rect(0,j*.5,W,.019,'#9666402b')
   for(let x=j%2*.6;x<W;x+=1.2)rect(x,j*.5,.019,.5,'#9366451b')
  }
 }
 // Les baies d'une nef s'étendent sur la hauteur libre, sans reproduire
 // le rythme des étages d'un immeuble. Encadrement, lancettes et appui.
 if(kind==='nef'){
  const arc=(x,t,b,bas,k)=>{
   c.fillStyle=k;c.beginPath();c.moveTo(x-b,bas);c.lineTo(x-b,t+.54)
   c.quadraticCurveTo(x-b,t+.21,x,t)
   c.quadraticCurveTo(x+b,t+.21,x+b,t+.54);c.lineTo(x+b,bas);c.fill()
  }
  rect(0,0,W,.13,'#897459');rect(0,.06,W,.05,'#fff5d5')
  rect(0,2.77,W,.048,'#fff5d5');rect(0,2.818,W,.036,'#a9967b')
  for(let i=0;i<n;i++){
   const x=(i+.5)*dx,b=Math.min(.91,dx*.237)
   const porte=door&&i===clamp(Math.floor(door.u*n),0,n-1)
   const base=porte?H:2.41
   arc(x,.27,b+.18,base+.058,'#ac987d')
   arc(x,.307,b+.136,base+.035,'#fff0cc')
   arc(x,.39,b,base,'#3b434f')
   if(porte){
    arc(x,.46,b-.059,base,'#714c37')
    rect(x-.029,1,.058,H-1,'#503828')
   }else{
    for(const s of [-1,1]){
     arc(x+s*b*.46,.68,b*.39,base-.077,'#446783')
     for(let j=0;j<4;j++)rect(x+s*b*.46-.38*b,1.17+j*.31,.76*b,.023,'#24364d')
    }
    rect(x-.041,.72,.082,base-.72,'#e1cfaa')
    rect(x-b-.215,base,2*b+.43,.078,'#fff2d6')
   }
  }
  return
 }
 if(kind==='blank')return
 for(let j=0;j<levels;j++){
  const y=H-(j+1)*3.2
  rect(0,y,W,.09,'#947a6448');rect(0,y+.016,W,.04,'#fff6de')
  if(j===0&&shop){
   // Leave the full quoin clear on narrow, chamfered shop fronts.
   const pad=Math.min(.52,W*.12),span=W-2*pad
   const store=bois?'#'+bois.toString(16).padStart(6,'0'):shop.b===44275329?'#243040':shop.b===44274913?'#174a40':shop.service==='pharmacy'?'#146b5d':paint
   const bays=clamp(Math.round(span/1.82),1,20),step=span/bays
   const entrance=clamp(Math.floor((shop.u*W-pad)/step),0,bays-1)
   rect(pad-.045,y+.08,span+.09,3.12,'#273948')
   rect(pad,y+.17,span,2.95,store)
   rect(pad+.05,y+.28,span-.1,.038,'#eed298')
   rect(pad+.05,y+.91,span-.1,.038,'#eed298')
   for(let i=0;i<bays;i++){
    const l=pad+i*step+.071,b=step-.142,entry=i===entrance
    rect(l,y+1,b,entry?2.16:1.75,'#162f3b')
    rect(l+.036,y+1.04,b-.072,.32,'#809eaa')
    rect(l+.036,y+1.41,b-.072,.59,'#517484')
    rect(l+.036,y+2,b-.072,entry?.94:.65,'#304c5d')
    // Asymmetric sky glint on the upper part of the window.
    c.fillStyle='#cee7ed39';c.beginPath();c.moveTo(l+.05,y+1.41);c.lineTo(l+b*.65,y+1.41)
    c.lineTo(l+b*.29,y+2.35);c.lineTo(l+.05,y+2.35);c.fill()
    if(entry){
     rect(l+.1,y+2.06,.044,.36,'#ffdea2')
     rect(l+.05,y+2.96,b-.10,.14,store)
    }else{
     rect(l+.06,y+2.83,b-.12,.2,'#152e393d')
     rect(l+.08,y+2.86,b-.16,.026,'#e5c494')
    }
   }
   c.textAlign='center';c.textBaseline='middle'
   c.font='700 36px sans-serif';c.save();c.translate(W/2,y+.61);c.scale(.011,.011);c.fillStyle='#fff0d6'
   c.fillText(shop.label.toUpperCase(),0,0,(span-.18)/.011);c.restore()
   continue
  }
  for(let i=0;i<n;i++){
   const x=(i+.5)*dx,d=j===0&&door&&i===clamp(Math.floor(door.u*n),0,n-1)
   const b=Math.min(dx*(modern?.8:.59),modern?3:d?1.42:1.26),l=x-b/2,t=y+.57,hh=d?2.61:modern?1.94:2.01
   if(eglise){
    c.fillStyle='#485766';c.beginPath();c.moveTo(l,t+hh);c.lineTo(l,t+.37);c.quadraticCurveTo(x,y-.18,l+b,t+.37);c.lineTo(l+b,t+hh);c.fill()
    rect(x-.04,t,.08,hh,'#c7af91');continue
   }
   rect(l-.11,t-.135,b+.22,hh+.26,'#aa917a')
   rect(l-.06,t-.15,b+.19,hh+.23,'#fff4d6')
   rect(l,t,b,hh,d?paint:'#254159')
   if(d){
    rect(l+.13,t+.18,b-.26,.66,'#192f45')
    for(let n=0;n<2;n++)rect(l+.14+n*(b-.24)/2,t+1,(b-.33)/2,1.29,'#142d3e69')
    rect(l+.19,t+1.57,.087,.24,'#fed68d')
    if(door.num){
     rect(l-.44,t+.12,.37,.31,'#255680')
     c.save();c.translate(l-.25,t+.275);c.scale(.01,.01);c.fillStyle='white';c.font='bold 22px sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText(door.num,0,0,32);c.restore()
    }
   }else{
    // Stable variation in the panes and the depth of the recess, by bay.
    const variant=(seed%9*7+i*13+j*23+i*j*3)%17
    const reveal=Math.min(.085,b*.1)
    const pane=variant===5||variant===12?'#a8977b':variant<6?'#52798d':variant<10?'#658797':'#43657d'
    rect(l+reveal,t+.105,b-2*reveal,hh*.55,pane)
    rect(l+reveal,t+hh*.50,b-2*reveal,hh*.45,variant<4?'#365365':variant===5?'#615a54':'#2d495e')
    if(w/W>13){
     rect(l+.015,t+.01,b-.03,.14,'#1c344681')
     rect(l+reveal,t+.105,.056,hh*.79,'#bed6db73')
     rect(l+b-reveal-.045,t+.105,.045,hh*.80,'#8da9b576')
     if(!modern&&variant%5===1){
      rect(l+reveal,t+.08,b-2*reveal,.42,'#e0d6c1')
      rect(l+reveal,t+.47,b-2*reveal,.045,'#b09978')
     }
    }
    rect(x-.032,t,.064,hh,'#f9ebce')
    rect(l,t+hh*.41,b,.064,'#fbedd9')
    if(!modern&&house&&dx>2.31&&seed%3!==0){
     for(const sx of [l-.52,l+b+.14]){
      rect(sx,t,.39,hh,paint)
      for(let d=0;d<12;d++)rect(sx+.05,t+.08+d*.15,.3,.04,'#162a394a')
     }
    }
    rect(l-.15,t+hh+.02,b+.32,.105,'#fff8df')
    rect(l-.12,t+hh+.125,b+.31,.085,'#8e796464')
    if(j&&!modern&&seed%2===0){
     rect(l-.1,t+hh-.47,b+.23,.07,'#203e4c')
     for(let q=0;q<7;q++)rect(l+q*b/6,t+hh-.46,.047,.51,'#324d55')
    }
   }
  }
 }
 rect(0,0,W,.19,'#4a38364a')
 if(!modern)for(const x of [0,W-.13])rect(x,0,.13,H,'#fff8e2')
}
function near(site,p){
 return site?.edges.some(e=>{
  const u=clamp((p[0]-e.x)*e.u+(p[1]-e.y)*e.v,0,e.l)
  return Math.hypot(p[0]-e.x-u*e.u,p[1]-e.y-u*e.v)<.85
 })
}
const hex=k=>/^#[0-9a-f]{6}$/i.test(k)?parseInt(k.slice(1),16):0
// A measured ridge can cross the middle of a BD TOPO wall. Keep the
// horizontal courses below it, and close the gable as a separate stone face.
// Only the unpaired edges of the roof mesh may be used for this infill.
const contours=new WeakMap()
function roofBoundary(mesh){
 let rim=contours.get(mesh)
 if(rim)return rim
 const {q,v}=mesh,N=v.length/3,edges=new Set()
 for(let j=0;j<q.length;j+=3)for(let k=0;k<3;k++){
  const a=q[j+k],b=q[j+(k+1)%3]
  const key=Math.min(a,b)*N+Math.max(a,b)
  if(!edges.delete(key))edges.add(key)
 }
 const points=new Set()
 for(const edge of edges){points.add(Math.floor(edge/N));points.add(edge%N)}
 rim=Uint32Array.from(points)
 contours.set(mesh,rim)
 return rim
}
function roofSection(mesh,tops,A,B,len,u,v,floor,eave){
 const samples=[A]
 const points=[]
 if(mesh&&tops&&len>1.8){
  for(const i of roofBoundary(mesh)){
   const p=tops[i],dx=p[0]-A[0],dy=p[1]-A[1]
   if(Math.abs(dx*v-dy*u)>.23)continue
   const d=dx*u+dy*v
   if(d<.19||d>len-.19||p[2]<floor+1.5||p[2]>eave+10)continue
   points.push([d,p[2]])
  }
 }
 points.sort((a,b)=>a[0]-b[0])
 // Drop survey noise along a straight eave, retain roof breaks.
 function split(lo,hi,x,h,X,H){
  let at=-1,dev=.17
  for(let i=lo;i<hi;i++){
   const [t,y]=points[i]
   if(t<x+.14||t>X-.14)continue
   const err=Math.abs(y-(h+(H-h)*(t-x)/(X-x)))
   if(err>dev){dev=err;at=i}
  }
  if(at<0)return
  const [t,y]=points[at]
  split(lo,at,x,h,t,y)
  samples.push([A[0]+u*t,A[1]+v*t,y])
  split(at+1,hi,t,y,X,H)
 }
 if(points.length)split(0,points.length,0,A[2],len,B[2])
 samples.push(B)
 return samples
}

// Les paliers sont indépendants. Fermer uniquement les changements de niveau,
// pas les diagonales de triangulation ni les parties communes de deux murs.
const contourTerrasse=new WeakMap()
function bordsTerrasse(mesh,tops){
 let rows=contourTerrasse.get(mesh)
 if(!rows){
  const {q,v}=mesh,edges=new Map()
  for(let j=0;j<q.length;j+=3)for(let k=0;k<3;k++){
   const a=q[j+k],b=q[j+(k+1)%3]
   const u=v[a*3]*1000000+v[a*3+1],w=v[b*3]*1000000+v[b*3+1]
   const key=u<w?u+'/'+w:w+'/'+u
   const other=edges.get(key)
   if(!other)edges.set(key,[a,b,-1])
   else if(v[a*3+2]===v[3*other[0]+2])edges.delete(key)
   else if(v[a*3+2]>v[other[0]*3+2])edges.set(key,[a,b,other[0]])
   else other[2]=a
  }
  rows=Array.from(edges.values())
  contourTerrasse.set(mesh,rows)
 }
 const result=[]
 for(const [a,b,l] of rows){
  const A=tops[a],B=tops[b],dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)
  if(len>.01)result.push({A,B,u:dx/len,v:dy/len,len,seuil:l<0?null:tops[l][2]})
 }
 return result
}

// Huit textures neutres sur la page des murs, à 40 texels/m. Répétition
// dans le shader et le raster logiciel, sans découper les triangles. Le
// liseré des plaques reprend les 4 pixels du côté opposé avant filtrage.
const matieres=['ardoise','tuile','zinc','enduit','schiste','tuffeau','bois','bardage']
function matiere(z,mat){
 if(z.placage===undefined){
  z.placage=z.page.piece('versants',544,272,c=>{
   for(const [i,nom] of matieres.entries()){
    const tile=tuileCanvas(nom,0xb0b0b0),x=i%4*136,y=(i>>2)*136
    c.save();c.beginPath();c.rect(x,y,136,136);c.clip();c.translate(x+4,y+4)
    c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(-4,-4,136,136);c.restore()
   }
  })||null
 }
 return z.placage?7+matieres.indexOf(mat):0
}
// Le sens de pose dépend du versant, pas de l'angle de la caméra.
// En l’absence de profil utilisable, suivre la pente dominante du
// maillage brut. Pondération par surface projetée, sans privilégier
// les petites faces verticales d'une souche ou d'une lucarne.
function sensBrut({v,q,terrasse},a,b){
 if(terrasse)return false
 let U=0,V=0,S=0
 for(let i=0;i<q.length;i+=3){
  const A=q[i]*3,B=q[i+1]*3,C=q[i+2]*3
  const dx=v[B]-v[A],dy=v[B+1]-v[A+1],dz=v[B+2]-v[A+2]
  const x=v[C]-v[A],y=v[C+1]-v[A+1],z=v[C+2]-v[A+2]
  const nx=dy*z-dz*y,ny=dz*x-dx*z,area=Math.abs(dx*y-dy*x)
  const weight=Math.min(1,1.45*area/(Math.hypot(nx,ny)||1))
  U+=Math.abs(nx*a+ny*b)*weight
  V+=Math.abs(ny*a-nx*b)*weight
  S+=area
 }
 return U>.16*S&&U>1.3*V
}
function placageToit(f,modele,mesh){
 const {a,b,l,r,t,d}=modele?.shape||orientation(f)
 const kind=modele?.fit?.kind,developpe=kind?Math.hypot(1,modele.fit.slope):1
 const transversal=kind?kind==='u':sensBrut(mesh,a,b)
 const u=([x,y])=>x*a+y*b,v=([x,y])=>y*a-x*b
 const du=P=>Math.min(u(P)-l,r-u(P)),dv=P=>Math.min(v(P)-t,d-v(P))
 const long=P=>[(u(P)-l)/3.2,(kind?-dv(P)*developpe:v(P)-t)/3.2]
 const court=P=>[(v(P)-t)/3.2,(kind?-du(P)*developpe:u(P)-l)/3.2]
 return (A,B,C)=>transversal||kind==='hip'&&du(A)+du(B)+du(C)<dv(A)+dv(B)+dv(C)?court:long
}
export function walls(z,earcut){
 const m=z.m,lib=m.model.materials,extra=new Map()
 for(const r of z.F.street?.extra||[])if(r.type==='front'){
  if(!extra.has(r.b))extra.set(r.b,[])
  extra.get(r.b).push(r)
 }
 // Compact shared fallbacks keep the far side of a square legible even
 // when the foreground uses all the custom texture slots.
 const templates=[]
 for(let i=0;i<(z.aerial?0:48);i++){
  const c=z.page.c,x=i%16*128,y=1660+Math.floor(i/16)*128,kind=i>=32?'castle':'home'
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,126,126);c.clip()
  surface(c,126,126,0xfff9ea,(i%8+1)*3,i%8+1,(i>>3)%4+1,kind,i,null,null,false,false);c.restore()
  templates.push([(x+.5)/2048,(y+.5)/2048,(x+125.5)/2048,(y+125.5)/2048])
 }
 const panels=new Map()
 const pictured=new Set((z.F.bati||[]).filter(f=>lib?.data.sites[f.id]).map(f=>f.id))
 const landmarks=lib&&pictured.size?facadeMaterials(lib.data,50,1,true,pictured):null
 const dst=f=>Math.hypot(Math.max(0,f.b[0]-z.x,z.x-f.b[2]),Math.max(0,f.b[1]-z.y,z.y-f.b[3]))
 const list=(z.F.bati||[]).filter(f=>z.aerial||dst(f)<151).sort((a,b)=>dst(a)-dst(b))
 z.walls=list
 for(const f of list){
  const {p,id}=f,d=z.aerial?Math.min(dst(f),z.m.s>=2?28:100):dst(f),site=lib?.data.sites[id],meshBrut=id===44278282||z.aerial&&!m.layers.roofs?null:(m.model.mesh.get(id)||volumeEstime(f)),items=extra.get(id)||[]
  if(z.aerial)z.code=z.codes.get(id)
  if(id===44278569&&z.close(-176.55,-893.53,107)&&(!z.aerial||z.m.selected!==44279843))continue
  const castle=remparts.has(id)
  const church=p.n==='Eglise'||p.n==='Chapelle'
  const high=p.u==='Industriel'||p.u==='Agricole'||p.n==='Serre'||p.u==='Sportif'
  const style=profilLocal(f,false,m.temps?.an),modern=high&&!m.temps||style.modern
  const local=m.tones?.[id],localCol=local&&(local[0]<<16|local[1]<<8|local[2])
  const courant=!z.aerial&&!site&&!castle&&!church&&!toitPole(id)&&id!==44276833&&id!==44651248
  const modele=courant&&style.g?.kit&&m.layers.smooth&&m.layers.roofs&&versants(f,meshBrut)
  const ground=z.level(f.X,f.Y),ref=z.aerial?(m.model.get(f.X,f.Y)||p.a||0)-ground:z.origin
  const mesh=id===44499817&&meshBrut&&d<135?clocher(z,f,meshBrut,ground,ref):modele||meshBrut
  const support=church&&!site&&nef(f,meshBrut)
  let corniche
  const explicite=hex(items.find(i=>i['building:colour'])?.['building:colour'])
  const reference=explicite||localCol||(!castle&&!church?style.wall:0)||(castle?0xdec6a6:modern?0xddd7c8:palettes[id%palettes.length])
  const initial=!explicite&&!site&&!castle&&(church||p.n==='Château')?teinteRue(reference,id,-1):reference
  const roof=toitPole(id)||hex(items.find(i=>i['roof:colour'])?.['roof:colour'])||(!castle&&!church&&style.roof)||(castle?0x857669:roofColors[id%roofColors.length])
  const h=clamp(p.frontMns||p.h||5,1.65,79),floor=ground-.24
  let eave=id===44278282?ground+30:ground+h
  let tops
  const parc=id===44651248,theatre=id===44276833
  if(parc)eave=ground+12.6
  if(mesh&&(mesh.estime||d<135)&&!parc){
   const {v,q}=mesh
   tops=new Array(v.length/3);const l=[]
   for(let i=0;i<v.length;i+=3){
    const t=v[i+2]*.1+(mesh.estime?ground:-ref)
    tops[i/3]=[v[i]*.1,v[i+1]*.1,t]
    if(theatre&&site){
     const x=v[i]*.1-site.x,y=v[i+1]*.1-site.y,depth=Math.abs(x*site.v-y*site.u)
     if(depth<6)tops[i/3][2]=Math.min(t,ground+13.6+depth*.57)
    }
    l.push(t)
   }
   l.sort((a,b)=>a-b)
   const med=l[Math.floor(l.length*.4)]
   if(mesh.terrasse||med>ground+1.15&&med<ground+h+17){
    eave=modele?modele.fit.eave-ref:clamp(l[Math.floor(l.length*.18)],ground+h*.66,ground+h+2)
    if(support){
     corniche=ground+support.min
     for(const pt of tops)pt[2]=Math.max(corniche,pt[2])
     pignons(z,support,tops,corniche,initial)
     eave=corniche
    }
    const tile=courant&&d<=45&&m.layers.textures&&matiere(z,couverture(style))
    const pose=tile&&placageToit(f,modele,mesh)
    if(modele&&d<80)faitages(z,modele,ref,roof)
    for(let i=0;i<q.length;i+=3){
     const a=tops[q[i]],b=tops[q[i+1]],c=tops[q[i+2]]
     const u=b[0]-a[0],v=b[1]-a[1],x=c[0]-a[0],y=c[1]-a[1],w=b[2]-a[2],t=c[2]-a[2],det=u*y-v*x
     const val=clamp(((w*y-v*t)*.46+(u*t-w*x)*.28)/(det||1),-.28,.19)
     if(tile){
      const uv=pose(a,b,c)
      z.tri(a,b,c,color(roof,(.99+val)*255/176),tile,uv(a),uv(b),uv(c))
     }
     else z.tri(a,b,c,color(roof,.99+val))
    }
   }else tops=null
  }
  const terrace=mesh?.terrasse&&tops
  const edgeList=terrace?(mesh.estime?bordsEstimes(mesh,tops):bordsTerrasse(mesh,tops)):[]
  // MVT orders each outer ring before its courtyards, with opposite winding.
  // Never span two disconnected buildings or fill an interior court.
  let roofNodes=[],holes=[],outerSign=0
  const flushRoof=()=>{
   if(!roofNodes.length)return
   const node=roofNodes
   const tri=earcut(node.flatMap(p=>[p[0],p[1]]),holes)
   for(let j=0;j<tri.length;j+=3){
    let a=node[tri[j]],b=node[tri[j+1]],c=node[tri[j+2]]
    if(tops)z.tri([a[0],a[1],Math.min(eave-.14,a[2])],[b[0],b[1],Math.min(eave-.14,b[2])],[c[0],c[1],Math.min(eave-.14,c[2])],color(roof,.85))
    else z.tri(a,b,c,color(roof,.94))
   }
   roofNodes=[];holes=[];outerSign=0
  }
  if(!terrace)for(const line of f.lines){
   const xy=parc?[[6122.2,1.3],[6106.6,8.1],[6116.5,31.8],[6132.3,25.1],[6129.3,18.1],[6133.6,16.4],[6129.9,7.3],[6125.5,9.1]]:line.slice(0,-1).map(q=>[q.x,q.y])
   if(xy.length<3)continue
   const node=xy.map(([x,y])=>{
    let t=eave,D=2.2
    if(tops&&corniche===undefined)for(const a of tops){const d=(a[0]-x)**2+(a[1]-y)**2;if(d<D){D=d;t=clamp(a[2],floor+1.6,eave+10)}}
    if(theatre&&near(site,[x,y]))t=ground+13.45
    return [x,y,t]
   })
   let sign=0
   for(let j=0,k=node.length-1;j<node.length;k=j++)sign+=node[k][0]*node[j][1]-node[k][1]*node[j][0]
   if(outerSign*sign>0)flushRoof()
   if(roofNodes.length)holes.push(roofNodes.length)
   else outerSign=sign
   for(const p of node)roofNodes.push(p)
   for(let i=0;i<xy.length;i++){
    const A=node[i],B=node[(i+1)%node.length]
    const len=Math.hypot(A[0]-B[0],A[1]-B[1])
    if(len<.04)continue
    edgeList.push({A,B,len,u:(B[0]-A[0])/len,v:(B[1]-A[1])/len})
   }
  }
  flushRoof()
  if(!m.temps||m.temps.an>=1980||!toitPole(id)){
   reliefsBlender(z,f,edgeList,tops,eave,ground)
   frontons(z,id,ground)
  }
  for(const r of items){
   const [x,y]=r.xy[0]
   let best=2,win,t
   for(const e of edgeList){
    const a=clamp((x-e.A[0])*e.u+(y-e.A[1])*e.v,0,e.len)
    const gap=Math.hypot(x-e.A[0]-e.u*a,y-e.A[1]-e.v*a)
    if(gap<best){best=gap;win=e;t=a/e.len}
   }
   if(win){
    if(r.label&&!m.temps)win.shop={...r,u:1-t}
    if(r.num||!r.label)win.door=m.temps?{u:1-t}:{...r,u:1-t}
   }
  }
  const monument=theatre&&frontTheatre(z,site,ground)
  let pan=-1
  for(const {A:upperA,B:upperB,len,u,v,door,shop,seuil,seuilB} of edgeList){
   pan++
   const body=explicite||site||castle||church||terrace||parc||theatre||p.n==='Château'||style.tech==='serre'?initial:teinteRue(initial,id,pan)
   let A=upperA,B=upperB
   if(seuil!=null){
    const L=.85-.09*v+.063*u
    // Les fenêtres d’un étage en retrait s'arrêtent à la terrasse
    // précédente. Jamais de fondation jusqu'au sol dans une cour haute.
    const campus=id===44279820||id===44648699
    const uv=campus&&len>2.65&&A[2]-seuil>2.85?baiesRetrait(z,id,len,A[2]-seuil):null
    z.quad([A[0],A[1],seuil],[B[0],B[1],seuilB??seuil],B,A,color(uv?0xffffff:campus?0xb5c3c4:body,L),uv)
    continue
   }
   if(monument&&near(site,[(A[0]+B[0])/2,(A[1]+B[1])/2]))continue
   if((!m.temps||m.temps.an>=1980)&&murPole(z,id,A,B,floor))continue
   if(murLieu(z,f,A,B,floor,site))continue
   const a=[A[0],A[1],Math.min(floor,z.level(A[0],A[1]))-.46],b=[B[0],B[1],Math.min(floor,z.level(B[0],B[1]))-.46]
   const L=clamp(.895-.115*v+.09*u,.69,1.04)
   if(castle){
    courtine(z,id,A,B,a,b,len,L,d)
    continue
   }
   let uv,landmark=false
   const mid=[(A[0]+B[0])/2,(A[1]+B[1])/2]
   if(site&&(near(site,mid)||parc&&len>21)){
    const U=p=>clamp(((p[0]-site.x)*site.u+(p[1]-site.y)*site.v)/site.l,0,1)
    const pic=lib.tiles[site.name],texture=landmarks?.tex?.[site.name]
    const t=pic&&z.page.piece(site.name,Math.min(620,pic.width),Math.min(540,pic.height),(c,w,h)=>{
     if(!texture?.data){c.drawImage(pic,0,0,w,h);return}
     const b=document.createElement('canvas'),nx=b.width=texture.w,ny=b.height=texture.h
     const ctx=b.getContext('2d'),im=ctx.createImageData(nx,ny),data=im.data
     const col={face:texture,base:texture,u:0,fixed:true,fheight:1,light:.93}
     for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k+=4){
      col.u=(i+.5)/nx
      const code=wallPixel(col,1-(j+.5)/ny,0,1,true,id)
      for(let m=0;m<3;m++){
       const flat=(code>>(8*m))&255
       const fill=j/ny<.42?[86,104,126]:[224,203,176]
       data[k+m]=texture.data[k+3]<120?fill[m]:.51*flat+.49*texture.data[k+m]
      }
      data[k+3]=255
     }
     ctx.putImageData(im,0,0);c.drawImage(b,0,0,w,h)
    })
    if(t&&Math.abs(U(A)-U(B))>.01){
     const [x,y,r,s]=t;uv=[x+U(A)*(r-x),y,x+U(B)*(r-x),s];landmark=true
     if(theatre&&texture){
      // Follow the silhouette of the photographed pediment, without
      // stretching the sides up to the central crown.
      const steps=Math.ceil(len*3.8),U0=U(A),U1=U(B)
      const height=t=>{
       const col=Math.min(texture.w-1,Math.floor(t*texture.w))
       let j=0
       while(j<texture.h*.52&&texture.data[(j*texture.w+col)*4+3]<120)j++
       return Math.max(.54,1-j/texture.h)
      }
      for(let j=0;j<steps;j++){
       const i=j/steps,l=(j+1)/steps,u0=U0+(U1-U0)*i,u1=U0+(U1-U0)*l
       const h=height((u0+u1)/2)
       const base=ground-.24
       const P=(t,y)=>[A[0]+(B[0]-A[0])*t+v*.035,A[1]+(B[1]-A[1])*t-u*.035,base+y*25.7]
       z.quad(P(i,0),P(l,0),P(l,h),P(i,h),undefined,[x+u0*(r-x),s-h*(s-y),x+u1*(r-x),s])
      }
      continue
     }
    }
   }
   let shared=false
   const regular=!site&&!castle&&!church&&!theatre&&!parc&&p.n!=='Château'&&len>1.38&&h>=2.8
   const g=!site&&!church&&!castle&&(style.g||style.complement||style.second),s=regular&&travéesDuPan(id,pan,g,len),tech=g&&style.tech
   const blocked=!terrace&&!!g&&mitoyen(g,pan)&&!door&&!shop
   const main=!terrace&&!!g&&pan===g.pan&&g.origine!==0
   let lineBase=floor,wallHeight=h,section
   if(regular){
    const sillA=z.level(A[0],A[1]),sillB=z.level(B[0],B[1])
    section=terrace?[A,B]:roofSection(mesh,tops,A,B,len,u,v,floor,eave)
    let top=Infinity
    for(const point of section)top=Math.min(top,point[2])
    if(!tops)top=eave
    // Keep windows vertical on sloping plots. The unpainted foundation
    // reaches down below both ends of the street, avoiding triangular gaps.
    lineBase=Math.min((sillA+sillB)*.5-.08,top-1.6)
    wallHeight=top-lineBase
    const endA=[A[0],A[1],lineBase],endB=[B[0],B[1],lineBase]
    if(a[2]<lineBase||b[2]<lineBase){
     a[2]=Math.min(a[2],lineBase);b[2]=Math.min(b[2],lineBase)
     z.quad(a,b,endB,endA,color(body,L*.70))
    }
    a[2]=b[2]=lineBase
    A=[A[0],A[1],top];B=[B[0],B[1],top]
    const tile=courant&&d<=45&&m.layers.textures&&section.some(p=>p[2]>top+.001)&&matiere(z,parement(style))
    const uvPignon=tile&&(([x,y,h])=>[((B[0]-x)*u+(B[1]-y)*v)/3.2,(lineBase-h)/3.2])
    for(let i=1;i<section.length;i++){
     const l=section[i-1],r=section[i]
     if(Math.max(l[2],r[2])<top+.001)continue
     const foot=[l[0],l[1],top],end=[r[0],r[1],top],k=color(body,L*.96)
     if(tile){
      const K=color(body,L*255/176)
      if(r[2]>top+.001)z.tri(foot,end,r,K,tile,uvPignon(foot),uvPignon(end),uvPignon(r))
      if(l[2]>top+.001)z.tri(r,l,foot,K,tile,uvPignon(r),uvPignon(l),uvPignon(foot))
     }else{
      if(r[2]>top+.001)z.tri(foot,end,r,k)
      if(l[2]>top+.001)z.tri(r,l,foot,k)
     }
    }
   }
   if(corniche!==undefined){
    wallHeight=Math.max(1.6,corniche-(a[2]+b[2])/2)
    if(d<80)z.bar(A,B,.105,0xe3d3b1,6)
   }
   const storeys=clamp(p.niveauxMns||p.e||Math.round(h/3.15),1,16)
   const courses=regular&&(wallHeight/storeys<2.23||wallHeight/storeys>4.65)?clamp(Math.round(wallHeight/3.15),1,16):storeys
   if(!uv&&len>1.38&&d<140){
    const n=s?nbTravees(s,len):clamp(Math.round(len/(church?4.7:modern?3.9:3.05)),1,22)
    const levels=corniche!==undefined?1:courses
    const key=[tech,s?.id,s?.boisMail,s?.voletPhoto,main,blocked,body,n,levels,id%9,door?.num,shop?.label,modern,church].join(':')
    // Quantise the base colour atlas by storey, not by each measured
    // vertex height. The projected close-up atlas still uses the full
    // visible area of the wall and keeps the original letter sizes.
    const factor=z.aerial?(d<15?24:d<34?13:7):d<24?10:d<52?8:5
    const type=castle?'castle':corniche!==undefined?'nef':church?'church':blocked||h<2.8||p.m2<12?'blank':'home'
    const draw=(c,w,ht)=>{
     if(tech&&!shop){
      bardage(c,w,ht,body,tech,clamp(Math.round(len/4),1,30),main&&!blocked,len,wallHeight,z.m.layers.textures!==false)
      return
     }
     if(!s||shop){
      c.save()
      surface(c,w,ht,body,len,n,levels,type,id,door,shop,modern,Math.hypot(f.X,f.Y)>670||h<8,
       !s&&(regular||corniche!==undefined)&&z.m.layers.textures!==false?wallHeight:0,s?.boisMail)
      c.restore()
     }
     if(s){
      c.save()
      if(shop){c.beginPath();c.rect(0,0,w,ht*(levels-1)/levels);c.clip()}
      peindre(c,w,ht,body,s,n,levels,main,blocked,door,shop,len,wallHeight,z.m.layers.textures!==false)
      c.restore()
     }
    }
    const grid=z.aerial||shop||door?1:d<24?4:8
    const baseH=z.aerial||!regular?wallHeight:clamp(h,courses*2.7,courses*3.65)
    const w=clamp(Math.round(len*factor/grid)*grid,48,550),ht=clamp(Math.round(baseH*factor/grid)*grid,48,464)
    const pattern=[key,type,id%7,door?.u,shop?.u,Math.hypot(f.X,f.Y)>670||h<8,Math.round(len*2),Math.round(wallHeight*2)].join(':')
    uv=z.page.piece(pattern,w,ht,draw)
    if(!z.aerial&&d<105)z.skins.push({key:[id,A[0],A[1],B[0],B[1]].join('/'),a,b,A,B,len,n,levels,draw,L,i:z.n,shared:!uv&&type!=='blank',base:uv?[w,ht]:null})
      if(!uv&&!z.aerial&&type!=='blank'&&!blocked&&!tech){uv=templates[castle?32+(n-1)%8:8*(Math.min(4,levels)-1)+Math.min(8,n)-1];shared=true}
    if(uv)uv=[uv[2],uv[1],uv[0],uv[3]]
   }
   z.quad(a,b,B,A,shared?color(body,L):uv?color(0xffffff,landmark?1:L):color(body,L),uv)
   if(s&&!terrace&&d<62)reliefs(z,f,g,pan,A,B,u,v,len,lineBase,A[2],courses,shop,door,modele)
   else if(!blocked&&!tech&&!landmark&&!castle&&!church&&d<62)localDetail(z,style,f,A,B,u,v,len,regular?lineBase:ground,courses,shop)
   if(!blocked&&!landmark&&len>3&&len<38&&h>3.1&&!castle&&!church&&d<45){
    const P=(u0,v0,t)=>[A[0]+u*u0+v*v0,A[1]+v*u0-u*v0,t]
    const n=clamp(Math.round(len/(modern?3.9:3.05)),1,22)
    const levels=courses,z0=(a[2]+b[2])/2,z1=(A[2]+B[2])/2
    const base=(j,t)=>z0+(z1-z0)*(j+t)/levels
    // Relief for the same bay rhythm as the painted face.
    if(!modern&&!s){
     for(let j=1;j<Math.min(levels,6);j++){
      const t=base(j,0)
      z.bar(P(0,.044,t),P(len,.044,t),.087,0xffebcc,4)
      if(j===1&&levels>=3&&id%3===0&&d<30){
       const g=base(j,.133)
       z.box(...P(len/2,.27,g-.09),len-.46,.69,.14,0xb7a58d,Math.atan2(v,u))
       z.bar(P(.23,.61,g+.77),P(len-.23,.61,g+.77),.046,0x354858,5)
       for(let i=.23;i<=len-.23;i+=.29)z.bar(P(i,.61,g),P(i,.61,g+.77),.021,0x354858,4)
      }
     }
     if(d<26&&!shop&&levels>1)for(let i=0;i<n;i++){
      const mid=(i+.5)*len/n,b=Math.min(.59*len/n,1.26)/2
      z.bar(P(mid-b-.11,.07,base(0,.19)),P(mid+b+.11,.07,base(0,.19)),.087,0xf6e6c6,4)
     }
    }
    // Assign the closest named road on the exposed side of this face.
    if(len>4.5&&d<30&&!shop&&!blocked){
     const x=mid[0],y=mid[1]
     let best=14,title
     for(const r of z.F.street?.all||[]){
      if(!r.name||panels.has(r.name))continue
      for(let j=1;j<r.xy.length;j++){
       const [p,q]=r.xy[j-1],dx=r.xy[j][0]-p,dy=r.xy[j][1]-q
       if(Math.abs(dx*u+dy*v)<.73*Math.hypot(dx,dy))continue
       const t=clamp(((x-p)*dx+(y-q)*dy)/(dx*dx+dy*dy||1),0,1)
       const rx=p+dx*t-x,ry=q+dy*t-y,d=Math.hypot(rx,ry)
       if(d<best&&rx*v-ry*u>1.25){best=d;title=r.name}
      }
     }
     if(title){
      panels.set(title,true)
      const tex=z.page.piece('rue/'+title,156,56,(c,w,h)=>{
       c.fillStyle='#124b65';c.fillRect(0,0,w,h);c.strokeStyle='#e7e8ce';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8)
       const s=title.indexOf(' ');c.textAlign='center';c.fillStyle='#fffcec'
       c.font='600 13px sans-serif';c.fillText(s>0?title.slice(0,s).toUpperCase():'',78,20,133)
       c.font='700 18px sans-serif';c.fillText((s>0?title.slice(s+1):title).toUpperCase(),78,41,134)
      })
      const t=regular?lineBase+Math.min(2.55,wallHeight-.5):ground+2.55
      if(tex)z.quad(P(1.61,.12,t),P(.3,.12,t),P(.3,.12,t+.47),P(1.61,.12,t+.47),undefined,tex)
     }
    }
   }
   if(len>1.7&&d<51){
    if(section){
     for(let j=1;j<section.length;j++)z.bar(section[j-1],section[j],.084,0x444758,4)
    }else z.bar(A,B,.123,0x48474b,5)
    z.bar([a[0],a[1],A[2]-.16],[b[0],b[1],B[2]-.16],.106,0xffebcc,4)
    if(len>5&&!castle)z.bar(a,A,.064,0x837f76,6)
    if(shop&&!landmark&&len>2.7){
     const k=shop.service==='pharmacy'?0x218466:[0x943c31,0x30706d,0x2d4960][id%3]
     // A short cap *above* the sign. A projecting canopy through the
     // lettering hides both the name and the lower storey from street level.
     const band=regular?lineBase+wallHeight/courses*.945:ground+2.74
     z.box(mid[0]+v*.14,mid[1]-u*.14,band,len-.76,.37,.11,k,Math.atan2(v,u))
     z.box(mid[0]+v*.15,mid[1]-u*.15,band+.105,len-.72,.41,.035,0xf3ddbb,Math.atan2(v,u))
    }
   }
  }
 }
}
