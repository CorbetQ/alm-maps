import {teinteRue} from './mail.js'
import {plaque,parement,patiner} from './parements.js'
import {travéesDuPan,colonne,teinte,nbEtages,mitoyen} from './architecture.js'
// UV coordinates use the actual wall segment in the BD TOPO footprint.
// An image strip for a known wall has priority over the shared material library.
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const sizes=[1.6,3.8,5.6,6.8,8.2,9.3,10.5,11,13]
const K=6378137*Math.cos(47.47*Math.PI/180)
function xy([lon,lat]){
 return [K*(lon+.555)*Math.PI/180,K*(Math.asinh(Math.tan(47.47*Math.PI/180))-Math.asinh(Math.tan(lat*Math.PI/180)))]
}
const line=([p,q])=>{
 const [x,y]=xy(p),[a,b]=xy(q),l=Math.hypot(a-x,b-y)
 return {x,y,l,u:(a-x)/l,v:(b-y)/l}
}
const distance=(X,Y,e)=>{
 const a=X-e.x,b=Y-e.y,r=clamp(a*e.u+b*e.v,0,e.l)
 return (a-r*e.u)**2+(b-r*e.v)**2
}
function buffer(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true})
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 return g
}
export function atlasTextures(meta,image){
 let textures={},tiles={},sites={},ink={}
 for(const [name,t] of Object.entries(meta)){
  const {w,h,x,y,wm,hm}=t
  const g=buffer(w,h);g.drawImage(image,x,y,w,h,0,0,w,h)
  tiles[name]=g.canvas
  if(t.type==='ground'){
   const tw=Math.max(8,Math.round(wm*52)),th=Math.max(4,Math.round(hm*52))
   const b=buffer(tw,th);b.drawImage(g.canvas,0,0,tw,th)
   const frame=b.getImageData(0,0,tw,th),d=frame.data
   const middle=name.includes('enrobe')?190:name==='bordure'?180:name.includes('pave')?214:222
   let avg=0
   for(let j=0;j<d.length;j+=4)avg+=d[j+1]
   avg/=tw*th
   for(let j=0;j<d.length;j+=4){
    const val=middle+clamp(Math.round((d[j+1]-avg)*.48),-34,28)
    d[j]=val+3;d[j+1]=val;d[j+2]=val-3
   }
   b.putImageData(frame,0,0)
   ink[name]=b.canvas
  }
  if(t.type==='ground')continue
  textures[name]={name,wm,hm,w,h,building:t.building,source:g,levels:[]}
  if(t.building){
   const info={...line(t.ends),name,edges:t.edges.map(line),id:t.building}
   if(t.building===44651248){
    // The portico is behind the steps included in the building footprint.
    const l=Math.hypot(3.8,9.2)
    info.edges[1]={x:6107.2,y:16.3,l,u:3.8/l,v:9.2/l}
   }
   sites[t.building]=info
  }
 }
 return {meta,tiles,ink,data:{textures,sites}}
}
export function roadSkin(ctx,F,m,atlas,photo){
 if(!atlas||!m.layers.textures||m.s<1.3)return
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
 const patterns={}
 function pattern(name){
  if(patterns[name])return patterns[name]
  const {wm,hm,w,h}=atlas.meta[name]
  const p=ctx.createPattern(photo?atlas.tiles[name]:atlas.ink[name],'repeat')
  p.setTransform({a:wm/(photo?w:atlas.ink[name].width),b:0,c:0,d:hm/(photo?h:atlas.ink[name].height),e:0,f:0})
  return patterns[name]=p
 }
 const factor=clamp((m.s-1.3)*.52,0,1)
 for(const f of F.square||[]){
  ctx.fillStyle=pattern(f.id%2?'pave-angers':'dalle-angers')
  ctx.globalAlpha=(photo?.28:.35)*factor
  ctx.fill(f.path,'evenodd')
 }
 const roads=(F.road||[]).filter(f=>!f.p.t&&!(F.highways&&(f.p.k>=4||f.p.b)))
 for(let pass=0;pass<3;pass++)for(const f of roads){
  const k=f.p.k,width=sizes[k]||4
  if(k===0&&pass<2||k>5&&pass===0)continue
  let name=pass===0?'trottoir':pass===1?'bordure':
    k===0?'dalle':k<=2&&Math.hypot(f.X,f.Y)<800?(f.id%4?'pave-angers':'rue-voltaire'):k<3?'pave':k<5?'enrobe':'enrobe2'
  ctx.strokeStyle=pattern(name)
  ctx.globalAlpha=factor*(photo?(pass===0?.18:pass===1?.26:k<3?.42:.27):pass===2?.18:.36)
  ctx.lineWidth=width+(pass===0?2.45:pass===1?.48:0)
  ctx.stroke(f.path)
 }
 ctx.restore()
}
function style(f,library){
 const {id,p,material:mat}=f,central=Math.hypot(f.X,f.Y)<1130
 const house=['maison1','maison2','maison3','maison4'],city=['centre1','centre2','centre3','centre2','maison3']
 let face
 if(mat.castle)face='forteresse'
 else if(mat.church)face='calcaire'
 else if(mat.manor)face='chateau'
 else if(p.u==='Industriel'||p.u==='Agricole'||p.n==='Serre'||p.u==='Sportif')face=p.h>5?'public2':'tuffeau'
 else if(p.h<3.25||p.m2<21)face=id%2?'moellons':'tuffeau'
 else if(p.u==='Services publics'||p.u==='Commercial et services')face=id%2?'public':'public2'
 else if(p.h>19||!central&&p.h>10)face=id%4===0?'public':'moderne'
 else if(central&&p.h>7)face=city[id%city.length]
 else face=house[id%house.length]
 if(id===44276554)face='colombage'
 const noFloor=['moellons','tuffeau','forteresse','calcaire'].includes(face),ordinary=!noFloor&&!mat.manor
 const material=library[face]
 let floors=clamp(p.e||Math.round(p.h/material.hm),1,30)
 if(p.h/floors<2.2||p.h/floors>4.6&&!mat.manor)floors=Math.max(1,Math.round(p.h/material.hm))
 const fheight=noFloor?material.hm:clamp(p.h/floors,2.4,mat.manor?6:4.7)
 const base=ordinary&&central&&p.h>5&&id%5===1?(id%2?'commerce':'commerce2'):ordinary&&p.h>4?'porte2':face
 return {face,base,noFloor,fheight,ordinary}
}
// Choose an antialiasing level in physical units. Source crops use white-based
// RGB, alpha on rejected sky and obstructions, and a top-left origin.
// Compute a local mean on opaque pixels only. Retain the tracery of the
// abbey rose while quietening the mottled glass above and below it.
function illustrated(data,w,h,name){
 const stride=w+1,lum=new Float32Array(w*h),sum=new Float64Array((w+1)*(h+1)),count=new Int32Array(sum.length)
 for(let y=0,j=0;y<h;y++){
  let line=0,weight=0
  for(let x=0;x<w;x++,j++){
   const k=j*4,n=(y+1)*stride+x+1
   const c=lum[j]=data[k]*.29+data[k+1]*.6+data[k+2]*.11
   if(data[k+3]>100){line+=c;weight++}
   sum[n]=sum[n-stride]+line;count[n]=count[n-stride]+weight
  }
 }
 const tone=new Uint8Array(w*h),gallery=name==='site-galerie-david'
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j++){
  const rose=gallery&&((x/w-.50)**2+((y/h-.55)*1.60)**2<.306**2)
  const wide=gallery&&!rose
  const rad=Math.max(1,Math.round(w*(rose?.003:wide?.035:.005)))
  const l=Math.max(0,x-rad),r=Math.min(w,x+rad+1),t=Math.max(0,y-rad)*stride,b=Math.min(h,y+rad+1)*stride
  const n=count[b+r]-count[b+l]-count[t+r]+count[t+l]
  const mean=n?(sum[b+r]-sum[b+l]-sum[t+r]+sum[t+l])/n:lum[j]
  let k=wide?.005:rose?.52:.16+clamp((Math.abs(mean-lum[j])-24)*.008,0,.49)
  tone[j]=lum[j]*k+mean*(1-k)
 }
 return tone
}
// Only the selected resolution leaves the main thread. In illustrated mode,
// generic walls need physical dimensions but no photographic pixel buffer.
export function facadeMaterials(pack,s,sp,cartoon,visible){
 if(!pack||s<.86||sp<.02)return null
 const tex={}
 for(const [name,mt] of Object.entries(pack.textures)){
  const {w,h,wm,hm,building}=mt
  const info=tex[name]={name,wm,hm}
  if((cartoon&&!building)||(building&&!visible.has(building)))continue
  const level=clamp(Math.floor(Math.log2(w/wm/(s*1.3))),0,6)
  if(!mt.levels[level]){
   const tw=Math.max(2,Math.round(w/2**level)),th=Math.max(2,Math.round(h/2**level))
   let source=mt.source
   if(level){
    source=buffer(tw,th);source.drawImage(mt.source.canvas,0,0,tw,th)
   }
   mt.levels[level]={w:tw,h:th,data:source.getImageData(0,0,tw,th).data}
  }
  const m=mt.levels[level]
  Object.assign(info,m)
  if(cartoon&&building){
   if(!m.tone)m.tone=illustrated(m.data,m.w,m.h,name)
   info.tone=m.tone
  }
 }
 return {tex,sites:pack.sites}
}
export function wallColumn(f,x,y,set,ca,sa,s,css){
 const {tex,sites}=set,site=sites[f.id]
 if(!f.edges){
  const edges=[];let pan=-1
  for(const ring of f.lines)for(let k=1;k<ring.length;k++){
   pan++
   let p=ring[k-1],q=ring[k],a=q.x-p.x,b=q.y-p.y,l=Math.hypot(a,b)
   if(l<.095)continue
   edges.push({pan,x:p.x,y:p.y,u:a/l,v:b/l,l})
  }
  f.edges=edges
 }
 // Match each surveyed point to one edge only. The worker keeps features
 // across frames, while the list of visible shops may change with the view.
 if(f.fronts!==f.appliedFronts){
  for(const e of f.edges){e.shop=0;e.door=null}
  for(const [x,y,kind] of f.fronts||[]){
   let best=4,edge
   for(const e of f.edges){
    const d=distance(x,y,e)
    if(d<best){best=d;edge=e}
   }
   if(!edge)continue
   if(kind)edge.shop=kind
   else edge.door=clamp(((x-edge.x)*edge.u+(y-edge.y)*edge.v)/edge.l,0,.999999)
  }
  f.appliedFronts=f.fronts
 }
 if(!f.wallStyle)f.wallStyle=style(f,tex)
 const shape=f.wallStyle
 let best=Infinity,edge=null
 for(const e of f.edges){
  const d=distance(x,y,e)
  if(d<best){best=d;edge=e}
 }
 if(!edge)return null
 let a=(x-edge.x)*edge.u+(y-edge.y)*edge.v
 const norm=edge.u*ca-edge.v*sa
 const light=clamp(.72+.21*Math.abs(norm)+.09*(edge.u*sa+edge.v*ca)*Math.sign(norm),.62,1)
 const tolerance=clamp(.72+1.4/s,.8,1.9)
 if(site&&site.edges.some(e=>distance(x,y,e)<tolerance*tolerance)&&site.u*ca-site.v*sa>0){
  let u=((x-site.x)*site.u+(y-site.y)*site.v)/site.l
  if(u>-.03&&u<1.03){
   const face=tex[site.name]
   return {face,base:face,fheight:f.id===44651248?12.4:face.hm,flat:true,light:.93,u:clamp(u,0,.999999),fixed:true}
  }
 }
 let face=tex[shape.face]
 const side=best>tolerance*tolerance||edge.l<1.9||Math.abs(norm)<.2
 if(side&&!shape.noFloor)face=tex.tuffeau
 let floor=shape.noFloor||side?face.hm:shape.fheight
 const count=Math.max(1,Math.round(edge.l/face.wm)),v=a*count/edge.l
 const u=shape.noFloor||side?a/face.wm:v
 const base=side?face:shape.base.startsWith('commerce')?tex[shape.base]:shape.ordinary&&Math.floor(v)===Math.floor(count*.49)?tex[shape.base]:face
 const modern=shape.face==='moderne'||shape.face.startsWith('public')
 const n=Math.max(1,Math.round(edge.l/(modern?3.7:shape.face==='chateau'?3.45:3.05)))
 const phase=clamp((norm>0?a:edge.l-a)/edge.l,0,.999999)*n
 const height=f.fit?.eave?f.fit.eave-f.base:f.p.h
 const g=f.style?.g||f.style?.complement
 if(edge.kit===undefined)edge.kit=travéesDuPan(f.id,edge.pan,g,edge.l)
 const ferme=!site&&f.style?.second&&!edge.shop&&edge.door==null&&mitoyen(f.style.second,edge.pan)
 const proto=!site&&!side&&g&&colonne(f,edge.pan,edge.l,a,edge.door,edge.shop,g,edge.kit)
 if(edge.teinte===undefined){
  const keep=site||f.material.castle||f.style?.tech==='serre'
  edge.teinte=keep||!f.style?.wall?0:teinteRue(f.style.wall,f.id,f.material.church||f.material.manor?-1:edge.pan)
 }
 const ceil=Math.max(1,proto&&!f.fit?g.h:height)
 // L'axe va de B vers A comme les UV de la promenade. Les images
 // documentées et les monuments propres au site gardent leurs couleurs.
 const grain=!site&&!f.material.castle&&!f.material.church&&!f.material.manor&&f.style?.tech!=='serre'&&
   plaque(parement(f.style),s*Math.abs(norm))
 const floors=proto?.mode?1:proto?nbEtages(f.p,ceil):shape.noFloor?1:Math.max(1,Math.round(ceil/floor))
 return {style:f.style,teinte:edge.teinte,proto,grain,abs:edge.l-a,face,base,fheight:shape.noFloor&&!proto?floor:ceil/floors,u:u-Math.floor(u),light,flat:shape.noFloor||side||!!ferme,fixed:false,
  U:frac(phase),pixels:edge.l/n*css*Math.abs(norm),modern,ceil,shutters:shape.face.startsWith('maison')&&f.id%4!==2,
  corner:edge.l>4&&Math.min(a,edge.l-a)<.24,
  bay:Math.floor(clamp(a/edge.l,0,.999999)*n),
  door:shape.ordinary&&(edge.door!=null?Math.floor(clamp(a/edge.l,0,.999999)*n)===Math.floor(edge.door*n):!f.fronts&&Math.floor(phase)===Math.floor(n/2)),
  balcony:shape.face==='centre1'||shape.face==='centre2',shop:edge.shop||0}
}
export function wallPixel(col,z,fallback,gain,cartoon,seed){
 if(cartoon&&!col.fixed)return paintedWall(col,z,gain,seed)
 let r=z/col.fheight
 if(col.fixed&&(r>1.015||r<-.15))return cartoon?abgr(frac(z/1.25)<.08?0xeac69a:0xffeac3,gain):0xff9fa9b9
 const m=r<1?col.base:col.face
 // The portico is in deep shadow in the reference image. Delineate the
 // four visible columns and the recessed central door below the pediment.
 if(cartoon&&m.name==='site-saint-mathurin'&&r<.61){
  const u=Math.abs(col.u-.5),dist=Math.min(Math.abs(u-.185),Math.abs(u-.438))
  const base=dist<.055,shaft=dist<.032
  const wall=u<.101&&r<.448?0x3c5965:0xb79574
  const tone=r<.071?(frac(r*38)<.38?0xab906c:0xffe6bd):
    r>.558||base&&(r<.12||r>.523)?0xffefc9:
    shaft?(dist<.019?0xffebc3:0xf3cc95):wall
  return abgr(tone,gain)
 }
 const u=clamp(Math.floor(col.u*m.w),0,m.w-1)
 const v=clamp(Math.floor((1-(col.fixed?clamp(r,0,1):r-Math.floor(r)))*m.h),0,m.h-1)
 const k=4*(u+v*m.w),d=m.data
 if(d[k+3]<120)return col.fixed?(cartoon?0xffbbd6e7:0xffa4b9c9):fallback
 let q=gain*col.light
 if(cartoon){
  // Compress the photographic luminance into hand-picked stone and glass
  // tones. Keep local contrast for recognizable architectural features.
  let y=d[k]*.29+d[k+1]*.6+d[k+2]*.11
  if(m.tone)y=m.tone[k>>2]
  else if(col.fixed&&k>m.w*4&&k+4*(m.w+1)<d.length){
   const b=(d[k+5]+d[k-3]+d[k+1-4*m.w]+d[k+1+4*m.w])*.25
   y=y*.46+.54*b
  }
  if(m.name==='site-saint-jean'&&r<.43&&y<63)y=75+y*.65
  if(m.name==='site-galerie-david'){
   const rose=(col.u-.5)**2+((.45-r)*1.6)**2<.306**2
   if(!rose){
    // Smooth palette transitions prevent blue/ochre speckles on broad panes.
    const a=clamp((y-77)/79,0,1),b=clamp((y-158)/66,0,1)
    return abgr(((62+139*a+54*b)<<16)|((89+72*a+63*b)<<8)|(111+18*a+58*b),Math.min(1.05,q*1.1))
   }
  }
  let c
  if(m.name==='forteresse'||m.name==='schiste')c=y<65?0x404963:y<92?0x535e75:y<122?0x797b87:y<158?0xc6b59a:0xffe1ad
  else{
   const windows=[0x294660,0x34506b,0x34516c,0x31606c],plaster=[0xffebc8,0xffefcf,0xffddb5,0xf9eee1,0xffe3c2,0xf5ebd7,0xffefdf]
   const tone=seed%plaster.length
   c=y<59?0x243951:y<96?0x46677b:y<120?0x799399:y<154?0xdaa775:y<189?0xffda9b:y<223?plaster[tone]:0xfffbdf
   if(m.name==='commerce'&&d[k+2]>d[k]+20)c=0x48839b
  }
  q=Math.min(1.05,q*1.12)
  return 0xff000000|(Math.min(255,(c&255)*q)<<16)|(Math.min(255,((c>>8)&255)*q)<<8)|Math.min(255,(c>>16)*q)
 }
 return (0xff000000|(Math.min(255,d[k+2]*q)<<16)|(Math.min(255,d[k+1]*q)<<8)|Math.min(255,d[k]*q))
}

// Architectural motifs in the illustrated style. The phase is measured on the
// wall, not in screen pixels. Sills and glazing lines stay put as the map turns.
const paints=[0xffe6b3,0xffedc9,0xffd69a,0xffe5c4,0xffd6b3,0xffefcf,0xffeace,0xfff0d7,0xf2e5d1,0xffe9ba]
const shutters=[0x3c8781,0x337481,0xb05a47,0x638d79,0x486385,0x649398]
const frac=n=>n-Math.floor(n)
function abgr(c,q){
 return 0xff000000|Math.min(255,(c>>16)*q)|(Math.min(255,((c>>8)&255)*q)<<8)|(Math.min(255,(c&255)*q)<<16)
}
function paintedWall(col,z,gain,seed){
 const t=z/col.fheight,r=frac(t),x=col.U,a=Math.abs(x-.5),fine=col.pixels>20
 const cloth=col.teinte||col.style?.wall||paints[seed%paints.length]
 const nm=col.face.name
 const sun=clamp(col.light*gain*1.11,.48,1.10)
 if(col.proto&&t>=0&&z<=col.ceil&&(!col.shop||t>=1)){
  const c=teinte(col.proto,t,cloth)
  return abgr(c===cloth?patiner(c,col.grain,col.abs,-z):c,sun)
 }
 if(nm==='forteresse'){
  const level=frac((z+.48)/2.12)
  const n=level<.205?0xffdfa0:level<.26?0x49506a:level>.94?0x6a7286:0x62697c
  return abgr(n,sun)
 }
 if(col.flat||t<0||z>col.ceil+.08){
  const high=z>col.ceil+.2
  let c=nm==='calcaire'?0xffe7b6:nm==='moellons'?0xd2c3ad:cloth
  if(nm==='calcaire'&&col.pixels>12){
   const b=2*a,yy=frac(z/8)
   if(b<.30&&yy>.22&&yy<.88-.45*b)c=yy<.25?0xfff1cc:b>.245?0xa38e79:0x476075
   if(yy<.046)c=0xcab697
  }
  if(high&&col.pixels>15&&nm!=='calcaire')c=frac(z/1.1)<.065?0xe2c396:cloth
  return abgr(c===cloth?patiner(c,col.grain,col.abs,-z):c,sun)
 }
 const shutter=col.style?.wood||shutters[seed%shutters.length],modern=col.modern||col.style?.modern
 let ink=cloth
 if(col.pixels<4.6)return abgr(cloth,sun)
 if(col.pixels<8){
  if(a<.212&&r>.22&&r<.79)ink=0x638091
  else if(r<.09)ink=0xe3c9ac
  return abgr(ink,sun)
 }
 const front=col.door&&t<1,shop=col.shop&&t<1
 const variant=(seed+13*col.bay+23*Math.floor(t))%17
 let w=front?.214:modern?.345:.179
 const upper=front?.74:.782,lower=front?.04:.24
 if(r<.05)ink=t<1?0xa6a7a4:0xd9bfa5
 else if(r<.078)ink=0xfff5dc
 if(nm==='colombage'&&(Math.abs(z/col.fheight%1-x)<.027||Math.abs(r+x-1)<.027||a>.46))ink=0x805646
 if(shop){
  if(r<.946)ink=col.proto?.s?.boisMail||(col.shop===2?0x146b5d:shutter)
  if(a<.437&&r>.10&&r<.68)ink=a>.405||a<.018||r>.524&&r<.561?0x193849:r>.56?0x88afba:r>.33?0x54798b:0x2e4a5e
  if(r>.689&&r<.721||r>.898&&r<.924)ink=0xe6c79c
  if(fine&&a<.26&&r>.779&&r<.852&&frac(x*11)<.68)ink=0xffeed4
 }else{
  if(col.shutters&&a>w+.034&&a<w+.155&&r>lower-.02&&r<upper+.02)ink=shutter
  if(a<w+.046&&r>lower-.056&&r<upper+.047)ink=0xfff9e3
  if(a<w&&r>lower&&r<upper){
   if(front)ink=col.shutters?shutter:0x376474
   else if(a>w-.035||r>upper-.05)ink=0x243b53
   else if(fine&&(a<.014||Math.abs(r-.61)<.015))ink=0xecf5e4
   else if(fine&&!modern&&variant%5===1&&r>.66)ink=0xded3ba
   else if(variant===5||variant===12)ink=r>.56?0x988b74:0x5e5e56
   else ink=r>.56?(variant<6?0x588298:0x648999):variant<4?0x3e5b69:0x2e4a5e
  }
  if(a<w+.083&&r>lower-.065&&r<lower-.027)ink=0xb99c86
  if(fine&&col.balcony&&t>=1&&r>.19&&r<.37&&a<.30){
   if(r<.234||r>.331||frac(x*9)<.225)ink=0x41586b
  }
 }
 if(col.corner)ink=r>.08&&r<.87?0xfff3d9:0xe9c9a8
 return abgr(ink===cloth?patiner(ink,col.grain,col.abs,-z):ink,sun)
}
