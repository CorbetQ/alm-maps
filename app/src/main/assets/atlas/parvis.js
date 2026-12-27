// Les coordonnées et les dimensions de matière sont en mètres au sol.
// Les plans de joints ont une orientation locale. Leur module est illustratif.
const cache=new WeakMap(), tiles=new Map()
const tones={
  slabs:'#dedbd2',pavers:'#d4cec2',cobble:'#bfbab1',ground:'#ded1b4',asphalt:'#bcbec0',
  concrete:'#d7d6cf',gravel:'#e2d4b8',wood:'#ccb692',water:'#74becc',grass:'#96c582',
  grass_paver:'#b3c393',unknown:'#e7dfd1'
}
const accents={
  ralliement:'#cfcac4',pilori:'#d8ccc1','sainte-croix':'#d7cdbf',kennedy:'#ddd7cb',
  cathedrale:'#c6bfb4','bout-du-monde':'#c3baae',madeleine:'#d9d8d1',leonard:'#e9e5db',
  'saint-eloi':'#bcb3a6',mairie:'#e9e4dc',leclerc:'#d9c8b7',mitterrand:'#dedad5',
  lorraine:'#dbd9d2',antonini:'#dcdad3',gare:'#e6e2d7',europe:'#e3dfd7',debre:'#ded6c9',
  degaulle:'#c5c2b9'
}
const levels={square:0,forecourt:1,footway:2,platform:3,planter:4,fountain:5,steps:6,pedestal:7}
const materials={pavers:'pave-angers',slabs:'dalle-angers',cobble:'rue-voltaire',asphalt:'enrobe',concrete:'trottoir'}
const fade=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)))
function closed(path,xy){
 if(!xy?.length)return
 path.moveTo(xy[0][0],xy[0][1])
 for(let i=1;i<xy.length;i++)path.lineTo(xy[i][0],xy[i][1])
 path.closePath()
}
function geometry(row){
 let obj=cache.get(row)
 if(obj)return obj
 const path=new Path2D()
 for(const piece of row.visible||[row]){closed(path,piece.xy);for(const hole of piece.holes||[])closed(path,hole)}
 const a=(row.angle||0)*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 for(const [x,y] of row.xy){
  const X=x*u+y*v,Y=y*u-x*v
  l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y)
 }
 const X=(l+r)*.5,Y=(t+b)*.5
 obj={path,a,u,v,x:X*u-Y*v,y:Y*u+X*v,w:r-l,h:b-t,level:levels[row.type]||0}
 cache.set(row,obj)
 return obj
}
function line(ctx,x1,y1,x2,y2){
 ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)
}
function ink(ctx,color,width){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function stripes(c,w,h,dx,dy,color,size,ox=0,oy=0){
 c.beginPath()
 if(dx>0)for(let x=ox-Math.ceil((w+ox)/dx)*dx;x<=w;x+=dx)line(c,x,-h,x,h)
 if(dy>0)for(let y=oy-Math.ceil((h+oy)/dy)*dy;y<=h;y+=dy)line(c,-w,y,w,y)
 ink(c,color,size)
}
// Échantillons raccordables. Les teintes et la granularité sont illustrées.
// Les emprises, refends et orientations restent ceux du fond cartographique.
const kind={
 paving_stones:'pavers',sett:'cobble',cobblestone:'cobble',unhewn_cobblestone:'cobble',
 'concrete:plates':'slabs','concrete:lanes':'slabs',concrete:'slabs',wood:'wood',grass_paver:'grass_paver',
 gravel:'gravel',fine_gravel:'gravel',pebblestone:'gravel',rock:'gravel',unpaved:'ground',dirt:'ground',
 sand:'ground',ground:'ground',earth:'ground',compacted:'ground',grass:'grass',asphalt:'asphalt'
}
export function floorKind(surface){return kind[surface]||'mineral'}
const bearingCache=new WeakMap()
function heading(r){
 if(Number.isFinite(r.bearing))return r.bearing
 if(bearingCache.has(r))return bearingCache.get(r)
 // L'axe du calepinage reste le même si une ligne change de sens.
 let xx=0,yy=0
 for(let j=1;j<r.xy.length;j++){
  const p=r.xy[j-1],q=r.xy[j],x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)
  if(l<.01)continue
  xx+=(x*x-y*y)/l;yy+=2*x*y/l
 }
 const a=.5*Math.atan2(yy,xx)
 bearingCache.set(r,a);return a
}
function grain(key){
 const leaf=key==='grass'||key==='flowerbed'||key==='shrub',blooms=key==='flowerbed'
 const brush=leaf&&key!=='grass',stone=key==='gravel',earth=key==='ground'
 const canvas=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(1,1)
 const side=brush?5.8:leaf?4:3.64,n=brush?384:256
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d')
 if(!c)return
 c.scale(n/side,n/side)
 let seed=3819
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function oval(x,y,a,b,theta,tone){
  // Copies limitées au bord franchi, pour ne pas couper les motifs.
  const r=Math.max(a,b)
  c.beginPath()
  for(let i=x>side-r?-1:0;i<=(x<r?1:0);i++)for(let j=y>side-r?-1:0;j<=(y<r?1:0);j++){
   const X=x+i*side,Y=y+j*side
   c.moveTo(X+Math.cos(theta)*a,Y+Math.sin(theta)*a);c.ellipse(X,Y,a,b,theta,0,Math.PI*2)
  }
  c.fillStyle=tone;c.fill()
 }
 const light=leaf?'rgba(246,244,164,.23)':'rgba(255,251,226,.27)'
 const dark=leaf?'rgba(48,103,54,.36)':stone?'rgba(106,86,54,.35)':'rgba(57,56,60,.19)'
 for(let j=0;j<92;j++){
  const x=rnd()*side,y=rnd()*side,a=.09+.32*rnd()
  oval(x,y,a,a*.37,rnd()*3,leaf?(j%2?'rgba(218,237,88,.13)':'rgba(45,99,48,.15)'):(j%2?'rgba(255,247,224,.052)':'rgba(62,60,55,.042)'))
 }
 if(brush){
  const leaves=['#70954d','#99b65f','#477c55','#689954','#85ac60','#aec461']
  const petals=['#fff0b9','#efa191','#f7c969','#c35f69','#fcfaf2']
  for(let j=0;j<230;j++){
   const x=rnd()*side,y=rnd()*side,r=.075+.17*rnd()
   oval(x+.02,y+.05,r,r*.79,0,'rgba(39,81,54,.48)')
   oval(x,y,r*.94,r*.74,0,leaves[j%4])
   for(let i=0;i<4;i++){
    const a=1.57*i+.6*rnd()
    oval(x+Math.cos(a)*r*.49,y+Math.sin(a)*r*.37,r*.52,r*.28,a,leaves[2+(j+i)%4])
   }
   if(blooms&&rnd()>.27)for(let k=0;k<4;k++){
    const a=k*1.6
    oval(x+r*.26*Math.cos(a)-.03,y+r*.25*Math.sin(a)-.04,r*.25,r*.20,a,petals[j%5])
   }
  }
 }else{
  const size=stone?.058:leaf?.042:earth?.035:.024
  for(let i=0;i<(leaf?870:1220);i++){
   const x=rnd()*side,y=rnd()*side,a=size*(.35+.75*rnd()),theta=3*rnd()
   if(stone&&a>.037)oval(x+.008,y+.015,a,a*.72,theta,dark)
   oval(x,y,a,a*(leaf?.24:.7),theta,i%2?light:dark)
  }
 }
 const t={canvas,wm:side,hm:side,grain:true}
 tiles.set(key,t);return t
}
function tile(key){
 if(key==='mineral')key='asphalt'
 if(tiles.has(key))return tiles.get(key)
 if(typeof document==='undefined'&&!globalThis.OffscreenCanvas)return
 if(['asphalt','grass','gravel','ground','flowerbed','shrub'].includes(key))return grain(key)
 const spec={
  slabs:[1,.62,6,8,0],pavers:[.43,.25,10,12,.5],cobble:[.27,.19,12,12,.5],
  granite:[.72,.38,8,12,.5],wood:[3,.16,2,16,.5],limestone:[1.18,.72,6,8,.5],
  grass_paver:[.54,.34,8,10,.5],pilori:[.43,.27,10,12,0],blocks:[.58,.33,8,10,.5]
 }[key]
 if(!spec)return
 const [x,y,n,m,offset]=spec,wm=n*x,hm=m*y
 const w=n*Math.ceil(x*83),h=m*Math.ceil(y*83)
 const canvas=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h)
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 if(!c)return
 c.scale(w/wm,h/hm)
 let seed=812962
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Les pavés décalés ne doivent pas recevoir de joint vertical en
 // limite de répétition. Une demi-pierre se poursuit sur la tuile suivante.
 const cobble=key==='cobble',wood=key==='wood'
 for(let j=0;j<m;j++){
  const y0=j*y,move=(j%2)*offset
  for(let i=0;i<n;i++){
   const x0=(i+move)*x,light=rand()
   const tone=light<.44?'rgba(74,61,58,'+((cobble?.22:.14)*rand())+')':'rgba(255,249,230,'+(.22*rand())+')'
   for(let k=i===n-1&&move?-1:0;k<=0;k++){
    const x1=x0+k*wm
    c.fillStyle=tone;c.fillRect(x1,y0,x,y)
    c.fillStyle='rgba(255,252,238,.53)'
    c.fillRect(x1+.014,y0+.014,x-.028,.017);c.fillRect(x1+.014,y0+.014,.013,y-.028)
    if(cobble){
     c.fillStyle='rgba(47,44,55,.21)'
     c.fillRect(x1+x-.026,y0+.022,.014,y-.04);c.fillRect(x1+.022,y0+y-.023,x-.042,.012)
    }
   }
  }
 }
 c.beginPath()
 for(let j=0;j<m;j++){
  line(c,0,j*y,wm,j*y)
  const move=(j%2)*offset
  for(let i=0;i<n;i++)line(c,(i+move)*x,j*y,(i+move)*x,(j+1)*y)
  if(!move)line(c,wm,j*y,wm,(j+1)*y)
 }
 line(c,0,hm,wm,hm)
 ink(c,key==='grass_paver'?'rgba(78,134,52,.65)':'rgba(74,64,59,.55)',key==='grass_paver'?.075:wood?.032:cobble?.022:.025)
 const t={canvas,wm,hm}
 tiles.set(key,t)
 return t
}
// Les motifs Canvas sont recalés avant chaque dessin. Le cache disparaît
// avec son contexte, sans garder les anciennes scènes en mémoire.
const brushes=new WeakMap()
function pattern(c,canvas){
 let set=brushes.get(c)
 if(!set)brushes.set(c,set=new WeakMap())
 let p=set.get(canvas)
 if(!p){
  p=c.createPattern(canvas,'repeat')
  if(p)set.set(canvas,p)
 }
 return p
}
function surfaceTexture(c,g,canvas,wm,hm,alpha,origin=true,rule='evenodd'){
 if(!canvas||!wm||!hm||alpha<=0)return
 const surface=pattern(c,canvas)
 if(!surface||!surface.setTransform)return
 const k=wm/canvas.width,j=hm/canvas.height
 surface.setTransform({a:g.u*k,b:g.v*k,c:-g.v*j,d:g.u*j,e:origin?g.x:0,f:origin?g.y:0})
 const a=c.globalAlpha
 c.globalAlpha=a*alpha;c.fillStyle=surface;c.fill(g.path,rule);c.globalAlpha=a
}
function texture(c,g,row,s,lib){
 const mat=row.material,pat=row.pattern
 if(s<1.6)return
 const key=materials[mat],m=lib?.meta?.[key],pic=lib?.ink?.[key]
 if(m&&pic)surfaceTexture(c,g,pic,m.wm,m.hm,.33*fade(s,1.6,4.2),false)
 if(s<2.8)return
 const field=row.type==='platform'&&mat==='unknown'?'slabs':pat==='ralliement'||pat==='madeleine'?'granite':
  pat==='pilori'?'pilori':pat==='kennedy'||pat==='mairie'?'limestone':
  pat==='cathedrale'||pat==='bout-du-monde'?'blocks':mat
 const piece=tile(field==='unknown'?'mineral':field==='concrete'?'slabs':field)
 if(piece){
  const a=fade(s,field==='cobble'?4.2:2.8,field==='cobble'?10:7.3)
  surfaceTexture(c,g,piece.canvas,piece.wm,piece.hm,.97*a)
 }
}
function drawLines(c,pattern,g,s){
 // Calepinages et bandes de largeur variable d’après les orthophotos IGN.
 const w=g.w*.5+1,h=g.h*.5+1
 const dark='#85776a',white='#f6f1e7'
 switch(pattern){
  case 'sainte-croix':
   // Un filet axial et deux traverses se prolongent devant l’ancienne église.
   c.save();c.rotate(-g.a);c.translate(-g.x,-g.y)
   c.beginPath();line(c,64.9,-40.2,45.1,-19.5)
   line(c,46.6,-30.8,56.2,-22.2);line(c,55.8,-39,65.9,-30.2)
   ink(c,'#978679',.30)
   c.beginPath();line(c,57.4,-40.6,67.1,-31.6);ink(c,'#a69586',.16)
   c.restore();break
  case 'saint-eloi':
   stripes(c,w,h,0,3.04,'#e6dfd3',.32)
   c.save();c.rotate(-g.a);c.translate(-g.x,-g.y);c.beginPath()
   line(c,50.2,91,81,98.1);line(c,50.3,90.8,62.2,75.2)
   ink(c,white,1.1);c.restore();break
  case 'mitterrand':
   stripes(c,w,h,7.85,7.85,'#978f84',.17)
   for(let x=0;x<w;x+=7.85)for(let y=0;y<h;y+=7.85){
    c.fillStyle='#77726b'
    for(const i of [-1,1])for(const j of [-1,1])c.fillRect(i*x-.21,j*y-.21,.42,.42)
   }
   break
  case 'leclerc':
   stripes(c,w,h,4.1,4.1,'#c7ae9b',.13)
   stripes(c,w,h,0,36.4,'#a89688',.34)
   stripes(c,w,h,0,36.4,'#f1e4d4',.16,0,.32);break
  case 'ralliement':
   stripes(c,w,h,0,6.1,'rgba(121,113,102,.29)',.11)
   stripes(c,w,h,0,6.1,'rgba(246,239,218,.56)',.09,0,.13);break
  case 'pilori':
   stripes(c,w,h,0,3.25,'rgba(133,113,93,.40)',.105,0,.5);break
  case 'kennedy':
   stripes(c,w,h,0,5.6,'rgba(125,115,98,.32)',.11)
   stripes(c,w,h,0,5.6,'rgba(248,246,236,.68)',.13,0,.13);break
  case 'lorraine':
   c.fillStyle='rgba(155,146,136,.26)'
   c.fillRect(-w*.54,-h*.48,w*.52,h*.96);c.fillRect(w*.08,-h*.48,w*.52,h*.96)
   stripes(c,w,h,4.15,0,'#efebe4',.13);break
  case 'mairie':
   stripes(c,w,h,0,3.6,'#cfbead',.10);break
  case 'gare':
   stripes(c,w,h,3.02,0,'#98897c',.19);break
  case 'antonini':
   stripes(c,w,h,6.7,0,'#9b8e82',.16);break
  case 'degaulle':
   stripes(c,w,h,0,4.2,white,.42);break
  case 'debre':
   stripes(c,w,h,3.25,4.7,'#b4a799',.14);break
  case 'leonard':
   stripes(c,w,h,4.5,4.5,'#cdbdab',.11);break
  case 'europe':
   stripes(c,w,h,3.45,0,'#c1b6a7',.11);break
  case 'madeleine':
   stripes(c,w,h,2.4,0,'#aaaba2',.11);break
  case 'cathedrale':
  case 'bout-du-monde':
   stripes(c,w,h,0,3.8,'#ded8cc',.13)
   if(s>5)stripes(c,w,h,0,3.8,'#8e8477',.05,0,.14)
   break
 }
}
function drawDetail(c,row,g,s){
 const w=g.w*.5,h=g.h*.5
 c.save();c.clip(g.path,'evenodd')
 c.translate(g.x,g.y);c.rotate(g.a)
 if(row.type==='pedestal'){
  // Socles conventionnels centrés sur les nœuds OSM. Les petites pièces
  // autour du Roi René rappellent les douze figures en périphérie du fût.
  c.scale(w,h)
  c.fillStyle='#817c74';c.fillRect(-1,-1,2,2)
  c.fillStyle='#ede3cc';c.fillRect(-.93,-.93,1.79,1.79)
  c.fillStyle='#a69d89';c.fillRect(-.81,-.81,1.6,1.6)
  c.fillStyle='#f6eddc';c.fillRect(-.77,-.77,1.47,1.47)
  c.fillStyle='#6b6c66'
  if(row.id==='n1587802824'&&s>4){
   for(let j=0;j<4;j++){
    c.rotate(Math.PI/2)
    for(const x of [-.51,0,.51]){
     c.beginPath();c.arc(x,.68,.119,0,Math.PI*2);c.fill()
    }
   }
  }
  c.fillStyle='#424f49';c.beginPath()
  c.ellipse(.03,.07,.45,.37,-.3,0,Math.PI*2);c.fill()
  c.fillStyle='#64756a';c.beginPath();c.arc(0,-.045,.28,0,Math.PI*2);c.fill()
 }else if(row.type==='steps'){
  const n=row.steps||Math.max(2,Math.round(g.h/.36))
  const dy=g.h/n
  // Au zoom éloigné seules les marches suffisamment espacées sont tracées.
  const every=Math.max(1,Math.ceil(1.45/(dy*s)))
  c.beginPath()
  for(let i=1;i<n;i+=every)line(c,-w-.1,i*dy-h,w+.1,i*dy-h)
  ink(c,'#857d74',Math.max(.058,.85/s))
  if(dy*s>2.3){
   c.beginPath()
   for(let i=1;i<n;i++)line(c,-w-.1,i*dy-h+.07,w+.1,i*dy-h+.07)
   ink(c,'#fcf5e9',.075)
  }
 }else if(row.type==='fountain'){
  c.fillStyle='#87c9d1'
  c.fillRect(-w,-h,2*w,2*h)
  if(s>2.8){
   c.strokeStyle='rgba(255,255,255,.52)';c.lineWidth=Math.max(.045,.65/s)
   const dy=Math.max(.65,g.h*.36),dx=Math.max(1.4,g.w*.25)
   for(let y=-h*.45;y<=h*.7;y+=dy)for(let x=-w*.7;x<=w*.8;x+=dx){
    c.beginPath();c.ellipse(x,y,dx*.21,dy*.11,0,0,Math.PI*2);c.stroke()
   }
  }
 }else if(row.pattern)drawLines(c,row.pattern,g,s)
 c.restore()
}
export function drawSquares(ctx,areas,s,options={}){
 if(!areas?.length||!(s>.043))return
 const saving=options.moving||s<.45
 const visible=areas.filter(a=>a.kind==='plaza'&&a.xy?.length>2)
 if(!visible.length)return
 visible.sort((a,b)=>(levels[a.type]||0)-(levels[b.type]||0))
 ctx.save();ctx.lineJoin='round';ctx.lineCap='butt'
 const alpha=ctx.globalAlpha
 for(const r of visible){
  const g=geometry(r),type=r.type,plant=type==='planter',water=type==='fountain'
  if(g.w*g.h*s*s<1.4)continue
  const pat=r.pattern
  ctx.globalAlpha=alpha
  ctx.fillStyle=plant?(r.bed==='flowerbed'?'#9faa65':r.bed==='scrub'||r.bed==='shrubbery'?'#82a665':'#a5c983'):
    water?'#78bfcc':type==='steps'?'#d1c5b7':accents[pat]||tones[r.material]||tones.unknown
  if(r.source==='residual'&&!pat)ctx.globalAlpha=alpha*.65
  ctx.fill(g.path,'evenodd')
  if(r.tint&&!plant&&!water&&type!=='pedestal'){
   ctx.globalAlpha=alpha*(r.material==='unknown'?.61:.32)
   ctx.fillStyle=r.tint;ctx.fill(g.path,'evenodd');ctx.globalAlpha=alpha
  }
  if(saving)continue
  if(!plant&&!water&&type!=='steps'&&type!=='pedestal'&&options.materials)texture(ctx,g,r,s,options.materials)
  const detail=water||type==='steps'||type==='pedestal'||pat
  if(detail&&s>.65){
   ctx.globalAlpha=alpha*fade(s,.65,1.65)
   drawDetail(ctx,r,g,s)
  }
  ctx.globalAlpha=alpha
  if(plant||water){
   ctx.save();ctx.clip(g.path,'evenodd')
   if(plant&&s>2.4&&options.materials){
    const piece=tile(r.bed==='flowerbed'?'flowerbed':r.bed==='scrub'||r.bed==='shrubbery'?'shrub':'grass')
    if(piece)surfaceTexture(ctx,g,piece.canvas,piece.wm,piece.hm,.92*fade(s,2.4,6.4),false)
   }
   if(plant&&s>2.5&&r.bed!=='grass'){
    ctx.lineWidth=.72
    ctx.strokeStyle=r.bed==='flowerbed'?'#d1ac76':'#84a066'
    ctx.stroke(g.path)
    ctx.lineWidth=.12
    ctx.strokeStyle='rgba(56,85,49,.46)'
    ctx.stroke(g.path)
   }
   ctx.lineWidth=Math.min(.9,Math.max(water?.50:.23,1.55/s))
   ctx.strokeStyle=water?'#dedbd0':'#dfd0af';ctx.stroke(g.path)
   if(water&&s>3.1){
    const l=ctx.createLinearGradient(g.x-g.w/2,g.y-g.h/2,g.x+g.w/2,g.y+g.h/2)
    l.addColorStop(0,'rgba(29,114,135,.57)');l.addColorStop(1,'rgba(162,244,238,.46)')
    ctx.fillStyle=l;ctx.fill(g.path,'evenodd')
    ctx.beginPath()
    for(let i=0;i<Math.floor(g.w*g.h/3);i++){
     const x=g.x+g.w*(Math.sin(i*37.626)*.48),y=g.y+g.h*(Math.cos(19.035*i)*.48)
     ctx.moveTo(x,y);ctx.quadraticCurveTo(x+.35,y+.12,x+.74,y)
    }
    ctx.lineWidth=.064;ctx.strokeStyle='rgba(233,255,255,.62)';ctx.stroke()
   }
   ctx.lineWidth=Math.max(.065,.65/s)
   ctx.strokeStyle=water?'#6a9698':'#859665';ctx.stroke(g.path);ctx.restore()
  }else if(s>.95&&type!=='footway'){
   ctx.globalAlpha=alpha*fade(s,.95,2.1)*.66
   ctx.lineWidth=Math.max(.12,.72/s);ctx.strokeStyle='#a59887';ctx.stroke(g.path)
   if(type==='platform'||pat==='cathedrale'||pat==='kennedy'||pat==='bout-du-monde'){
    ctx.save();ctx.clip(g.path,'evenodd')
    ctx.lineWidth=type==='platform'?.47:pat==='kennedy'?.48:.50
    ctx.strokeStyle=type==='platform'?'#fff7dd':pat==='kennedy'?'#b49d7d':'#d8ceb6'
    ctx.stroke(g.path);ctx.restore()
   }
  }
 }
 ctx.restore()
}

export function drawBlocks(c,path,mat,a,s,rule='evenodd'){
 if(s<=3)return
 const v=tile(mat)
 if(!v)return
 const g={u:Math.cos(a),v:Math.sin(a),x:0,y:0,path}
 surfaceTexture(c,g,v.canvas,v.wm,v.hm,.87*fade(s,3,mat==='cobble'?10:8),false,rule)
}
// Même unité et même origine sur les axes, les emprises et les places.
export function layCourse(c,r,path,width,s,mat=floorKind(r.surface)){
 if(s<=3||!(width>0))return
 const t=tile(mat)
 if(!t)return
 const a=t.grain?0:heading(r)+(mat==='cobble'&&r.motor?Math.PI*.5:0)
 const u=Math.cos(a),v=Math.sin(a),x=t.wm/t.canvas.width,y=t.hm/t.canvas.height
 const p=pattern(c,t.canvas)
 if(!p?.setTransform)return
 p.setTransform({a:u*x,b:v*x,c:-v*y,d:u*y,e:0,f:0})
 const alpha=c.globalAlpha
 c.globalAlpha=alpha*.92*fade(s,3,mat==='cobble'?10:8)
 c.strokeStyle=p;c.lineWidth=width;c.stroke(path)
 c.globalAlpha=alpha
}
