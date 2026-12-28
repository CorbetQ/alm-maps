import {bitume,grainTablier} from './enrobe.js'
import {encadrement,gabarit,famille,commun} from './galeries.js'
import {profilUtile,appuisLibres,preparerOuvrages,liaison,couleurPont,marquesPont,riveLibre,finitions,bouche,retourSol,rampePlane} from './raccords-ouvrages.js'
import {passerelleDelibes} from './parcs-releves.js'
import {pieceLibre,zebrasPonts} from './carrefours-ponts.js'
import {profil as profilTram,apsPont} from './tram-profil.js'
// Ouvrages d'art. The terrain is a height field, but a viaduct is not.
// First grade the road bed into that field. Then project the independent
// superstructures as triangles into the terrain renderer's depth buffer.
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const lerp=(a,b,t)=>a+(b-a)*t
const frame=0x465b68,stone=0xdad2c0,light=0xfffae8,basalt=0x687889,accent=0xffac45
const buried=r=>r.kind==='tunnel'
function station(r,get,exag,ref){
 const line=[],xy=r.xy
 let l=0
 for(let i=0;i<xy.length;i++){
  const [x,y]=xy[i],[a,b]=xy[Math.max(0,i-1)],[c,d]=xy[Math.min(i+1,xy.length-1)]
  const up=Math.hypot(x-a,y-b),down=Math.hypot(c-x,d-y)
  const dx=(x-a)/(up||1)+(c-x)/(down||1),dy=(y-b)/(up||1)+(d-y)/(down||1)
  const norm=Math.hypot(dx,dy)||1
  const p={x,y,l:l+=up,dx:dx/norm,dy:dy/norm,w:(r.widths?.[i]||r.w)*.5}
  if(!i&&r.axis)[p.dx,p.dy]=r.axis
  if(i===xy.length-1&&r.lastAxis)[p.dx,p.dy]=r.lastAxis
  p.skew=r.skew?.[i]||0
  const ground=get(x,y)
  const above=r.kind==='bridge'||r.kind==='deck'
  const base=(ground-ref)*exag
  if(r.kind==='apron'){
   const f=r.blend[i]
   p.z=!exag?(1-f)*Math.max(1,r.d||1)*5.5:((r.graded?retourSol(r,i,r.z[i],ground):lerp(r.z[i],ground,f))-ref)*exag
  }else if(r.kind==='wall'){
   const A=get(x-p.dy*1.65,y+p.dx*1.65),B=get(x+p.dy*1.65,y-p.dx*1.65)
   p.z=Math.max(Math.max(A,B)-ref,ground-ref)*exag+.28
   p.low=Math.min(A,B,ground)*exag-ref*exag-.4
  }else if(!exag){
   p.z=above?Math.max(1,r.d||1)*5.5:buried(r)?-5.8:r.ramp?rampePlane(r,i):0
  }else if(r.z&&Number.isFinite(r.z[i])){
   p.z=(r.z[i]-ref)*exag
  }else p.z=base+(above?4.7:buried(r)?-5.6:0)
  p.base=base
  line.push(p)
 }
 return line
}
const at=(p,offset=0,h=0,along=0)=>[p.x+(p.skew*p.dx-p.dy)*offset+p.dx*along,p.y+(p.dx+p.skew*p.dy)*offset+p.dy*along,p.z+h]
function mix(a,b,t){
 const p={}
 for(const k of ['x','y','z','dx','dy','w','base','l','skew'])p[k]=lerp(a[k],b[k],t)
 return p
}
function pos(line,l){
 let i=1
 while(i<line.length-1&&line[i].l<l)i++
 const a=line[i-1],b=line[i]
 return mix(a,b,clamp((l-a.l)/(b.l-a.l||1),0,1))
}
// Scan convert a triangle. Coordinates can be either plan or screen space.
// Depth is interpolated independently of the displayed ordinate.
function tri(A,B,D,W,H,write){
 let ax=B[0]-A[0],ay=B[1]-A[1],bx=D[0]-A[0],by=D[1]-A[1],delta=ax*by-bx*ay
 if(Math.abs(delta)<.00001)return
 const l=Math.max(0,Math.ceil(Math.min(A[0],B[0],D[0])-.001)),r=Math.min(W-1,Math.floor(Math.max(A[0],B[0],D[0])+.001))
 const t=Math.max(0,Math.ceil(Math.min(A[1],B[1],D[1])-.001)),b=Math.min(H-1,Math.floor(Math.max(A[1],B[1],D[1])+.001))
 if(t>b||l>r)return
 const du=by/delta,dv=-ay/delta,h=B[2]-A[2],g=D[2]-A[2]
 for(let y=t;y<=b;y++){
  let u=((l-A[0])*by-(y-A[1])*bx)/delta,v=((y-A[1])*ax-(l-A[0])*ay)/delta
  for(let x=l,o=y*W+l;x<=r;x++,o++,u+=du,v+=dv){
   if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)write(o,A[2]+u*h+v*g)
  }
 }
}
export function roadworks({works,m,W,H,T,s,sx,sy,Z,src,ref,get,exag,hex}){
 // Un message au worker clone les objets, mais pas les index WeakMap.
 if(works.some(r=>(r.kind==='bridge'||r.kind==='apron'||r.kind==='deck'||r.ramp)&&!liaison(r)))preparerOuvrages(works)
 const {sa,ca,sp,cp,layers}=m
 const baseY=H*.5-T*cp*.5,cut=layers.cutaway
 const plan=([x,y,z])=>[(x*ca-y*sa)*s+sx,(x*sa+y*ca)*s+sy,z]
 const screen=p=>{
  const [u,v,z]=plan(p)
  return [u,baseY+v*cp-z*sp*s-.5,v]
 }
 const project=(fn,a,b,c,d,h,write)=>{
  const A=fn(a),B=fn(b),C=fn(c),D=fn(d)
  tri(A,B,C,W,h,write);tri(A,C,D,W,h,write)
 }
 const detail=s>1.8,medium=s>.58
 const items=[],clear=new Uint8Array(W*T)
 const pixel=new Uint32Array(src.buffer,src.byteOffset,W*T)
 const bounds=(a,b)=>{
  const A=plan([a.x,a.y,0]),B=plan([b.x,b.y,0]),pad=(Math.max(a.w,b.w)+20)*s
  return Math.min(A[0],B[0])<=W+pad&&Math.max(A[0],B[0])>=-pad&&Math.min(A[1],B[1])<=T+pad&&Math.max(A[1],B[1])>=-pad
 }
 // The coarse DTM sometimes follows the deck across the river. Constrain
 // only pixels inside OSM water, to neighbouring open water in the local DTM.
 if(exag&&!layers.photo&&m.X>-3700&&m.X<2800&&m.Y>-4500&&m.Y<2600){
  for(let i=0;i<pixel.length;i++){
   const rgb=pixel[i]&0xffffff
   // Include the antialiased edge between river polygons and their centreline.
   if((rgb>>16)<218||(rgb>>16)>221||(rgb&255)<104||(rgb&255)>125||((rgb>>8)&255)<190||((rgb>>8)&255)>197)continue
   const u=(i%W-sx)/s,v=(Math.floor(i/W)-sy)/s
   const x=u*ca+v*sa,y=v*ca-u*sa
   if(y>1020||y< -3020||Math.abs(x+y*.62+530)>650)continue
   const elevation=clamp(18.64-y*.000106,18.55,18.95)
   if(Math.abs(Z[i]/exag+ref-elevation)>4.4)continue
   Z[i]=(elevation-ref)*exag
   pixel[i]=0xffdcbf69
  }
 }
 // Carve last in section mode, after any surface road has been graded.
 const priority=r=>buried(r)?4:r.kind==='apron'?2:r.kind==='bridge'?3:1
 works.sort((a,b)=>priority(a)-priority(b))
 for(const r of works){
  if(r.xy.length<2||r.kind==='wall'&&!medium)continue
  // En survol détaillé, le palier et les deux volées forment un seul ouvrage.
  if(passerelleDelibes(r)&&m.s>=.72&&sp>=.005&&!layers.heights&&!layers.photo&&!layers.light&&!cut&&!layers.groundPhoto&&!layers.recorded)continue

  if(r.doublon)continue
  const line=profilUtile(r,station(r,get,exag,ref),(z,h)=>exag?(z-ref)*exag:h),len=line.at(-1).l
  if(len<.2)continue
  const pieces=[]
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i]
   if(b.l-a.l>.01&&bounds(a,b)&&pieceLibre(r,a,b))pieces.push([a,b])
  }
  if(!pieces.length)continue
  items.push({r,line,pieces,len})
  // Adjust only the asphalt and its shoulders. A crossing road and a house
  // outside the cut remain at their original terrain elevation.
  if(r.kind==='bridge'||r.kind==='deck'||r.kind==='wall')continue
  if(buried(r)&&!cut){
   // Keep the crossing at surface level where the LiDAR terrain follows
   // the lower carriageway. Existing asphalt and landscaping remain intact.
   const rise=(gabarit(r,line[0])+.43)*Math.max(1,exag)
   const cover=(i,z)=>{Z[i]=Math.max(Z[i],z)}
   for(const [a,b] of pieces){
    const u=a.w+.86,v=b.w+.86
    project(plan,at(a,-u,rise),at(b,-v,rise),at(b,v,rise),at(a,u,rise),T,cover)
   }
   continue
  }
  if(!r.z&&!buried(r))continue
  // A graded approach also covers the nearest shoulder. On the first
  // cross-section, its centre, edges, normal and level equal the span's.
  const approach=r.kind==='apron'
  const under=buried(r),tint=hex(0x415364,1),extra=under?.42:approach?(r.rail?.28:.12):.21
  // Les deux axes de la D347 partagent leur terre-plein. Éviter la lame
  // de MNT qui remontait de plus de cinq mètres entre les chaussées.
  const partage=r.ramp&&r.ref==='D 347'&&r.one&&r.w<=4.2
  const fond=approach&&r.k>=3&&!r.rail&&!layers.recorded&&!layers.photo?hex(couleurPont(r),1):0
  const grade=(i,z)=>{Z[i]=z-(fond?.075:0);clear[i]=1;if(under)pixel[i]=tint;else if(fond)pixel[i]=fond}
  // La discontinuité verticale au bord des bretelles se projetait en
  // dents de peigne. Adoucir le talus sans toucher aux voies déjà calées.
  if(exag&&sp>.005&&medium&&r.k>=7&&!under&&!r.cut&&!r.rail&&!approach){
   const talus=(i,z)=>{if(!clear[i])Z[i]=z}
   for(const [a,b]of pieces)for(const d of [-1,1]){
    const bord=p=>at(p,d*(p.w+extra))
    const pied=p=>{
     const q=at(p,d*(p.w+extra+(r.link?3.5:2.5)))
     q[2]=(get(q[0],q[1])-ref)*exag
     return q
    }
    const A=pied(a),B=pied(b)
    if(Math.max(Math.abs(A[2]-a.z),Math.abs(B[2]-b.z))<.32)continue
    project(plan,bord(a),bord(b),B,A,T,talus)
   }
  }
  for(const [a,b] of pieces){
   if(partage){
    const terrePlein=(i,z)=>{Z[i]=z+.12;pixel[i]=hex(0xb9b4a4,1);clear[i]=1}
    project(plan,at(a,-a.w-.72),at(b,-b.w-.72),at(b,-b.w),at(a,-a.w),T,terrePlein)
   }
   project(plan,at(a,-a.w-extra),at(b,-b.w-extra),at(b,b.w+extra),at(a,a.w+extra),T,grade)
  }
 }
 // Une cote de terrain interpolée peut passer à travers un tablier.
 // Retirer seulement cette saillie dans l'emprise, sans remonter le passage bas.
 if(exag&&sp>.005)for(const {r,pieces}of items)if(r.kind==='bridge'||r.kind==='deck'){
  const abaisser=(i,h)=>{if(Z[i]>h-.21)Z[i]=h-.21}
  for(const [a,b]of pieces)project(plan,at(a,-a.w),at(b,-b.w),at(b,b.w),at(a,a.w),T,abaisser)
 }
 function shadow(shad){
  if(!layers.shadows||layers.heights)return
  const caster=(i,z)=>{shad[i]=Math.max(shad[i],z+200);clear[i]=1}
  for(const {r,pieces} of items)if(r.kind==='deck'||r.kind==='bridge'){
   for(const [a,b] of pieces)project(plan,at(a,-a.w),at(b,-b.w),at(b,b.w),at(a,a.w),T,caster)
  }
 }
 function paint(pix,pick,front){
  const tolerance=1.04/cp
  const painted=new Uint8Array(W*H)
  const grain=layers.textures&&!layers.photo&&!layers.heights&&!layers.groundPhoto&&!layers.recorded&&grainTablier(m.s,hex)
  // Faces on the same road are drawn from the structure up to the paint.
  // Limit tolerance to the original terrain's one-scanline quantisation.
  function quad(a,b,c,d,color,lum=1,bias=0,tile=null){
   const value=hex(color,lum)
   project(screen,a,b,c,d,H,(i,v)=>{
    if(v+(painted[i]?.035:tolerance)+bias>=front[i]){
     // La profondeur interpolée est l'ordonnée en plan, avant projection.
     // Le même texel se prolonge sur le raccord, même en rotation.
     if(tile){
      const U=(i%W-sx)/s,V=(v-sy)/s
      pix[i]=tile(U*ca+V*sa,V*ca-U*sa)
     }else pix[i]=value
     front[i]=v;pick[i]=0;painted[i]=1
    }
   })
  }
  function block(p,u,v,x,y,lo,hi,color,top=stone){
   const A=at(p,u,lo,x),B=at(p,v,lo,x),C=at(p,v,lo,y),D=at(p,u,lo,y)
   const E=at(p,u,hi,x),F=at(p,v,hi,x),G=at(p,v,hi,y),J=at(p,u,hi,y)
   quad(A,B,F,E,color,.75);quad(B,C,G,F,color,.94)
   quad(C,D,J,G,color,.84);quad(D,A,E,J,color,.99)
   quad(E,F,G,J,top)
  }
  function stripe(a,b,u,v,z,color){
   quad(at(a,u,z),at(a,v,z),at(b,v,z),at(b,u,z),color,1,.04)
  }
  function rail(a,b,side,r,h=1.12){
   if(!riveLibre(r,side,(a.l+b.l)*.5))return
   const parapet=[729585239,629103056,729551145].includes(r.id)
   const screen=r.id===745958130||r.id===629274949||r.id===629288328&&side===-1
   const tint=r.id===629275889?0x316080:r.id===745899108||r.id===745899109?0x934335:frame
   if(screen)h=r.id===629274949?2.45:1.96
   const ua=side*(a.w-.1),ub=side*(b.w-.1)
   const width=Math.max(.104,.58/s)
   if(parapet){
    for(const dir of [-1,1])quad(at(a,ua+dir*.195,-.14),at(b,ub+dir*.195,-.14),at(b,ub+dir*.195,.98),at(a,ua+dir*.195,.98),0xcbbaa1,dir*side>0?.93:.83)
    quad(at(a,ua-.245,1.01),at(b,ub-.245,1.01),at(b,ub+.245,1.01),at(a,ua+.245,1.01),0xffefd7)
    return
   }
   if(screen&&medium){
    const c=r.id===629274949?0x8faeaa:0x9caeb6
    quad(at(a,ua,.11),at(b,ub,.11),at(b,ub,.48),at(a,ua,.48),0xc9cbc5)
    // Une bande claire continue par écran. À moyenne échelle les fines
    // lamelles produiraient un moiré sur les virages proches de l’horizontale.
    if(s<7)quad(at(a,ua,.48),at(b,ub,.48),at(b,ub,h-.14),at(a,ua,h-.14),c)
    else for(let k=0;k<5;k++){
     const y=.48+(h-.48)*k/5
     quad(at(a,ua,y),at(b,ub,y),at(b,ub,y+(h-.48)*.143),at(a,ua,y+(h-.48)*.143),c)
    }
   }
   quad(at(a,ua,0),at(b,ub,0),at(b,ub,.26),at(a,ua,.26),frame,.89)
   quad(at(a,ua,h-.19),at(b,ub,h-.19),at(b,ub,h),at(a,ua,h),tint)
   quad(at(a,ua-width,h),at(b,ub-width,h),at(b,ub+width,h),at(a,ua+width,h),light)
   if(detail&&!screen){
    const bas=r.k>=6&&!r.rail?.46:.57,haut=r.k>=6&&!r.rail?.75:.655
    quad(at(a,ua,bas),at(b,ub,bas),at(b,ub,haut),at(a,ua,haut),0x6a808d)
    if(r.k>=6)quad(at(a,ua,haut-.06),at(b,ub,haut-.06),at(b,ub,haut),at(a,ua,haut),0xc5c7c0)
   }
   const step=screen?2.07:r.k<3?1.64:2.9
   if(detail&&(!screen||s>=6))for(let l=Math.ceil(a.l/step)*step;l<b.l;l+=step){
    const p=mix(a,b,(l-a.l)/(b.l-a.l)),u=side*(p.w-.1)
    quad(at(p,u,.15,-width),at(p,u,.15,width),at(p,u,h,width),at(p,u,h,-width),tint)
   }
  }
  function markings(a,b,r,under,top=.04,length){
   const access=r.kind==='apron'
   if(r.rail){
    const main=r.rail==='rail',gauge=main?.754:profilTram.axe
    if(detail&&main)for(let l=Math.ceil((a.l-.02)/.61)*.61;l<b.l-.02;l+=.61){
     const u=mix(a,b,(l-a.l)/(b.l-a.l))
     quad(at(u,-1.23,top-.02,-.126),at(u,1.23,top-.02,-.126),at(u,1.23,top-.02,.126),at(u,-1.23,top-.02,.126),0x897f73)
     quad(at(u,-1.18,top-.01,-.081),at(u,1.18,top-.01,-.081),at(u,1.18,top-.01,.081),at(u,-1.18,top-.01,.081),0xd6cbb9)
    }
    const width=Math.max(.107,.48/s)
    for(const d of [-gauge,gauge]){
     stripe(a,b,d-width,d+width,top+.015,0x41494b)
     const demi=main?.04:profilTram.tete/2
     if(detail&&!main){
      const offset=Math.sign(d)*profilTram.creux
      stripe(a,b,offset-profilTram.gorge/2,offset+profilTram.gorge/2,top+.027,0x303a3d)
     }
     if(detail)stripe(a,b,d-demi,d+demi,top+.034,0xe5e6db)
    }
    if(!main&&apsPont(r)){
     stripe(a,b,-profilTram.central/2,profilTram.central/2,top+.015,0x44484a)
     if(detail)stripe(a,b,-.065,.065,top+.034,0xcac6b1)
    }
    return
   }
   if(m.layers.recorded&&m.layers.streets&&m.s>=.76||!medium||r.marking===false||r.k<3||access&&length<2.1)return
   marquesPont(r,a,b,s,(A,B,C,D,k)=>quad(A,B,C,D,k,1,.05),top,under)
  }

  function deck({r,pieces,line,len}){
   const masonry=r.structure==='masonry'||r.id===629103056||r.id===729585239
   const deep=masonry?.92:r.w<4?.45:r.w<9?.77:1.04
   const ep=r.id===745958113,blue=r.id===745958130,wideRoad=r.id===629288328,river=r.id===629274949
   const color=ep?0x908675:masonry?0xc6b396:blue?0x30537b:river?0x47535d:0xb6b8ad
   // Isolate supports from the road surface. Short overpasses can have
   // clear spans, so never insert a support without a station from the data.
   const piles=appuisLibres(r,len)
   if(medium||r.w>4){
    for(const l of piles){
     const p=pos(line,l),w=p.w
     const foot=Math.min(-1.3,(get(p.x,p.y)-ref)*exag-p.z-3)
     const wide=ep?.86:clamp(w*.17,.65,1.67)
     if(masonry){
      block(p,-w-.24,w+.24,-wide,wide,foot,-deep,color)
      block(p,-w-.53,w+.53,-wide-.13,wide+.13,foot,Math.max(foot+.15,-3.3),0xa48c76,stone)
     }else{
      const R=wideRoad?[-.746,-.247,.247,.746].map(k=>k*w):w>6?[-w*.49,w*.49]:[0]
      for(const o of R){
       const v=wideRoad?.83:blue?1.18:wide
       block(p,o-v,o+v,-v*.71,v*.71,foot,-deep-.54,0xb4b8af)
       if(blue)for(const d of [-1,1]){
        const face=d*.83
        quad(at(p,o-v,-deep-2.85,face),at(p,o+v,-deep-2.85,face),at(p,o+2.55,-deep-.52,face),at(p,o-2.55,-deep-.52,face),0xb9bdb6)
       }
      }
      block(p,-w*.86,w*.86,-wide-.19,wide+.19,-deep-.77,-deep+.07,0xa0a8a1)
     }
    }
   }
   for(const [a,b] of pieces){
    quad(at(a,-a.w,-deep),at(b,-b.w,-deep),at(b,b.w,-deep),at(a,a.w,-deep),0x52636c)
    for(const d of [-1,1]){
     const u=d*a.w,v=d*b.w
     quad(at(a,u,-deep),at(b,v,-deep),at(b,v,-.13),at(a,u,-.13),color,d>0?.76:.84)
     quad(at(a,u,-.26),at(b,v,-.26),at(b,v,-.11),at(a,u,-.11),frame)
     if(ep||blue||river||wideRoad){
      quad(at(a,u,-.49),at(b,v,-.49),at(b,v,-.26),at(a,u,-.26),ep?stone:0xf9f5e8)
      if(!ep)quad(at(a,u-.07*d,-1.64),at(b,v-.07*d,-1.64),at(b,v-.07*d,-deep+.02),at(a,u-.07*d,-deep+.02),color,.84)
     }
     if(medium&&(r.kind==='deck'||(d===-1?r.edgeL:r.edgeR)!==false))rail(a,b,d,r)
    }
    quad(at(a,-a.w,-.12),at(b,-b.w,-.12),at(b,b.w,-.12),at(a,a.w,-.12),stone)
   }
   if(ep&&medium)for(const l of [32.55,55.75]){
    const p=pos(line,l)
    for(const dir of [-1,1])block(p,dir*(p.w-.18),dir*(p.w+1.12),-1.42,1.42,-.49,-.06,color)
   }
   if((masonry||r.structure==='arch'&&!r.arch)&&piles.length&&medium){
    const spans=[0,...piles,len]
    for(let i=1;i<spans.length;i++){
     const l=spans[i-1],w=spans[i]-l
     if(w<4)continue
     const n=20,center=pos(line,l+w*.5)
     const rise=ep?4.95:clamp(Math.min(w*.22,center.z-center.base-1.6),.5,4.2)
     for(let j=0;j<n;j++){
      const a=pos(line,l+w*j/n),b=pos(line,l+w*(j+1)/n)
      const curve=t=>-deep-(ep?.02:.22)-rise*(1-Math.sqrt(Math.max(0,1-(t*2-1)**2)))
      const y=curve(j/n),z=curve((j+1)/n)
      quad(at(a,-a.w,y),at(b,-b.w,z),at(b,b.w,z),at(a,a.w,y),0x626470)
      for(const d of [-1,1]){
       const u=d*a.w,v=d*b.w
       quad(at(a,u,y),at(b,v,z),at(b,v,-deep+.06),at(a,u,-deep+.06),color,.84)
       quad(at(a,u,y),at(b,v,z),at(b,v,z+.32),at(a,u,y+.32),j%3?stone:0xc2b39f,1,.08)
      }
     }
    }
   }
   if((r.structure==='truss'||r.id===745982190)&&medium){
    const high=r.id===629107579?4.8:5.4,n=Math.max(2,Math.round(len/5.5))
    for(const d of [-1,1])for(let i=0;i<n;i++){
     const a=pos(line,len*i/n),b=pos(line,len*(i+1)/n),u=d*a.w,v=d*b.w
     const steel=r.id===454902294?0x874c39:r.id===1134528572?0x657657:r.id===745982190?0xd4d7cf:0x52676b
     quad(at(a,u,high-.35),at(b,v,high-.35),at(b,v,high),at(a,u,high),steel)
     quad(at(a,u-.21,high),at(b,v-.21,high),at(b,v+.21,high),at(a,u+.21,high),0xb9cabc)
     const h=i%2?.15:high-.38,k=i%2?high-.38:.15
     quad(at(a,u,h),at(b,v,k),at(b,v,k+.34),at(a,u,h+.34),steel)
     block(a,u-.1,u+.1,-.114,.114,0,high,steel)
     if((r.id===454902294||r.id===747915877)&&d===1){
      for(const q of [-1,1])quad(at(a,u*q-.12,high),at(a,u*q+.12,high),at(b,-v*q+.12,high),at(b,-v*q-.12,high),steel)
     }
    }
   }
   if(r.structure==='suspension'&&piles.length===2){
    // Simplified suspension, using an MNS height and a symmetric cable profile.
    const top=14.85,w=r.w*.49
    for(const l of piles){
     const u=pos(line,l)
     for(const side of [-w,w])block(u,side-.46,side+.46,-.57,.57,-1,top+.27,0xd4cabe,light)
     block(u,-w,w,-.49,.49,top-1.6,top-.87,0x928e87)
     block(u,-w,w,-.43,.43,top-.87,top-.64,light)
    }
    const [u,v]=piles
    const cable=l=>l<u?top*l/u:l>v?top*(len-l)/(len-v):top-12.65*(1-((l-u)/(v-u)*2-1)**2)
    for(const d of [-w,w])for(let l=0;l<len;l+=4){
     const a=pos(line,l),b=pos(line,l+4),z=cable(a.l),h=cable(b.l)
     quad(at(a,d,z),at(a,d,z+.27),at(b,d,h+.27),at(b,d,h),frame)
     if(z>1)block(a,d-.07,d+.07,-.074,.074,.42,z,0x65707b)
    }
   }
   // The high arch of Confluences has its own surveyed alignment.
   if(r.arch?.length>1){
    const arch=station({xy:r.arch,z:r.arch.map(p=>p[2]),w:1.9,kind:'deck'},get,exag,ref)
    for(let j=1;j<arch.length;j++){
     const a=arch[j-1],b=arch[j]
     if(!exag){
      const base=Math.min(r.arch[0][2],r.arch.at(-1)[2])
      a.z=5.5+r.arch[j-1][2]-base;b.z=5.5+r.arch[j][2]-base
     }
     for(const side of [-.95,.95])quad(at(a,side,-1.34),at(b,side,-1.34),at(b,side),at(a,side),0xc0ccd0)
     quad(at(a,-.95),at(b,-.95),at(b,.95),at(a,.95),0xfffdf5)
     for(let l=Math.ceil((a.l+.01)/6)*6;l<b.l;l+=6){
      const p=pos(arch,l),end=line.reduce((q,e)=>Math.hypot(e.x-p.x,e.y-p.y)<Math.hypot(q.x-p.x,q.y-p.y)?e:q)
      const h=end.z-p.z
      if(h<-1.2)block(p,-.08,.08,-.09,.09,h,-1.09,0x76828b)
     }
    }
   }
  }
  function portal(p,dir,r){
   const h=gabarit(r,p),u=p.w+.21,k=famille(r)
   const apron=Math.max(h+.58,p.base-p.z+.35)
   // Set the dark opening just inside a projecting lintel. Wing walls
   // follow the grade of the approach rather than a fixed sea level.
   const outer=dir*.94
   if(!cut){
    bouche(r,p,dir,'survol',quad)
    encadrement(r,p,dir,'survol',quad)
    for(const side of [-1,1]){
     if(side<0&&commun(k))continue
     const x=side*u,y=side*(u-.52)
     quad(at(p,x,.05,outer),at(p,y,.66,outer),at(p,y,h-.44,outer),at(p,x,h,outer),0x495767,1,.09)
     block(p,x-.34,x+.34,-1.3,1.3,-.17,h+.62,stone,light)
     if(detail)for(let y=.45;y<2.3;y+=.84)block(p,x-.24,x+.24,dir*1.32,dir*1.38,y,y+.4,accent)
    }
    block(p,-u-.47,u+.47,-1.38,1.38,h,apron,0xb2b5ae,stone)
    block(p,-u-.56,u+.56,-1.51,1.51,apron-.24,apron+.07,frame,k==='pierre'?0xac957c:k==='berges'?0x92867e:0xc2c5bd)
    // Linteau et lèvre d'entrée lisibles en plongée, sans plan de fermeture au sol.
    quad(at(p,-u,.026,dir*.14),at(p,u,.026,dir*.14),at(p,u,.04,dir*2.35),at(p,-u,.04,dir*2.35),0x445667)
    quad(at(p,-u,apron+.091,dir*1.01),at(p,u,apron+.091,dir*1.01),at(p,u,apron+.091,dir*1.36),at(p,-u,apron+.091,dir*1.36),0x4e6270)
    if(detail&&r.k>=5)for(let i=0;i<r.n;i++){
     const x=(i+.5)*2*p.w/r.n-p.w
     block(p,x-.53,x+.53,dir*1.42,dir*1.46,h-.34,h+.25,frame)
     block(p,x-.22,x+.22,dir*1.47,dir*1.49,h-.2,h+.03,0xffd485)
    }
   }else for(let d of [-1,1])block(p,d*u-.19,d*u+.19,-.27,.27,0,h+.5,accent,light)
  }
  function sideWalls(a,b,under,r){
   for(const d of [-1,1]){
    if(d===-1&&(r.ramp&&r.one&&r.w<=4.2&&r.ref==='D 347'||under&&commun(famille(r))))continue
    const u=d*(a.w+.24),v=d*(b.w+.24)
    const cap=(p,x)=>{
     const q=at(p,x+d*.79)
     const dz=(get(q[0],q[1])-ref)*exag-p.z
     return Math.max(.22,dz+.25,under?1.1:0)
    }
    const l=cap(a,u),h=cap(b,v)
    if(!under&&Math.max(l,h)<.5)continue
    quad(at(a,u,-.17),at(b,v,-.17),at(b,v,h),at(a,u,l),under?0x61778a:0xc6c2b9,d>0?.76:.88)
    quad(at(a,u,l-.23),at(b,v,h-.23),at(b,v,h),at(a,u,l),under?accent:frame)
    quad(at(a,u-.31,l),at(b,v-.31,h),at(b,v+.31,h),at(a,u+.31,l),under?accent:stone)
   }
  }
  // Close the heads of a physical span. Neighbouring road sections may
  // be split in the source at a shared node or at a change of lane count.
  for(const {r,line} of items){
   if(r.kind!=='bridge'&&r.kind!=='deck')continue
   const depth=r.w<4?.45:r.w<9?.77:1.04
   for(const [p,sign]of [[line[0],-1],[line.at(-1),1]]){
    const joint=sign<0?r.jointStart:r.jointEnd
    if(!joint&&!r.shared){
     const u=p.w,low=Math.min(-depth-.12,Math.max(-8,p.base-p.z-.68))
     quad(at(p,-u,low),at(p,u,low),at(p,u,-.12),at(p,-u,-.12),0xa7a59a,.87)
     if(medium&&low<-depth-.38){
      for(const d of [-1,1]){
       const v=d*u,end=d*(u+.48),L=sign*Math.min(4.2,1.3-low*.39)
       quad(at(p,v,low),at(p,end,low,L),at(p,end,-.18,L),at(p,v,-.18),0xb7b5a9,d>0?.81:.91)
       quad(at(p,v,-.39),at(p,end,-.39,L),at(p,end,-.16,L),at(p,v,-.16),stone)
      }
     }
    }
   }
  }
  for(const item of items){
   const {r,pieces}=item
   if(r.kind==='wall')for(const [a,b] of pieces){
    for(const d of [-.33,.33])quad(at(a,d,a.low-a.z),at(b,d,b.low-b.z),at(b,d),at(a,d),0xb2a995,d<0?.85:.78)
    stripe(a,b,-.39,.39,.01,0xf6e8cd)
   }
   if(r.kind==='deck'||r.kind==='bridge'&&!r.shared)deck(item)
  }
  // At the two split carriageways of the A11 the slip roads have
  // differently skewed joints. Follow both real axes through the gore,
  // instead of closing the whole platform with a triangular kerb.
  function divide(main,ramp,high){
   const collect=id=>items.filter(t=>t.r.id===id&&['bridge','apron'].includes(t.r.kind)).flatMap(t=>t.line).sort((a,b)=>a.x-b.x).filter((p,i,v)=>!i||p.x-v[i-1].x>.01)
   const A=collect(main),B=collect(ramp)
   if(A.length<2||B.length<2)return
   const x0=Math.max(A[0].x,B[0].x),x1=Math.min(A.at(-1).x,B.at(-1).x)
   function point(P,x){
    let j=1;while(j<P.length-1&&P[j].x<x)j++
    const a=P[j-1],b=P[j]
    return mix(a,b,(x-a.x)/(b.x-a.x))
   }
   function edge(x){
    const p=point(A,x),q=point(B,x),dy=Math.sign(q.y-p.y)
    const v=p.y+dy*(p.w-.54),w=q.y-dy*(q.w-.43)
    return [[x,v,p.z+.022],[x,w,q.z+.024]]
   }
   const marks=[]
   for(let x=x0;x<x1;x+=1.2){
    const [a,b]=edge(x),[c,d]=edge(Math.min(x+1.2,x1))
    quad(a,c,d,b,0x63768a,1,.1)
    if(high===1&&detail&&x+2.3<x1&&Math.abs(a[1]-b[1])>1.3&&Math.round((x-x0)/1.2)%3===0)marks.push([a,b])
   }
   return ()=>{
    for(const [a,b] of marks){
     const m=[a[0]-1.16,(a[1]+b[1])*.5+.22,(a[2]+b[2])*.5+.084]
     for(const v of [a,b]){
      const U=[v[0],v[1],v[2]+.086],off=([x,y,z])=>[x+.48,y-.09,z]
      quad(U,m,off(m),off(U),light,1,.078)
     }
    }
    if(!high)for(let x=x0;x<x1;x+=2){
     const mid=(p,h)=>[p[0][0],(p[0][1]+p[1][1])*.5,(p[0][2]+p[1][2])*.5+h]
     const a=edge(x),b=edge(Math.min(x1,x+2))
     quad(mid(a,.12),mid(b,.12),mid(b,.63),mid(a,.63),0x52636c)
     quad(mid(a,.63),mid(b,.63),mid(b,.8),mid(a,.8),light)
    }
   }
  }
  // Fondre les derniers mètres du raccord dans la teinte réelle du sol
  // cartographique. Écarter le blanc des tirets, le vert et les ombres.
  function teinteAcces(base,a,b,length){
   const f=clamp(1-(length-(a.l+b.l)*.5)/Math.min(10,length*.65),0,1)
   if(!f||layers.photo||layers.heights)return base
   let R=0,G=0,B=0,N=0
   for(const d of [-.64,-.26,.26,.64]){
    const [x,y]=plan(at(b,b.w*d))
    if(x<0||x>=W||y<0||y>=T)continue
    const j=4*(Math.floor(y)*W+Math.floor(x))
    const r=src[j],g=src[j+1],h=src[j+2]
    if(r<65||r>174||g<r||h<g-3||h-r>54)continue
    R+=r;G+=g;B+=h;N++
   }
   if(!N)return base
   const c=(k,t)=>Math.round(lerp((base>>k)&255,t/N,f*f*(3-2*f)))
   return c(16,R)<<16|c(8,G)<<8|c(0,B)
  }
  const dividers=[divide(565956786,565956785,1),divide(565956787,565956789,0)]
  for(const {r,pieces,line} of items){
   if(r.kind==='wall'||r.kind==='deck')continue
   const under=buried(r),bridge=r.kind==='bridge',access=r.kind==='apron'
   if(r.kind==='covered'&&medium){
    const a=line[0],b=line.at(-1),h=r.k>=6?5.25:4.2
    for(const p of [a,b])for(const d of [-1,1])block(p,d*p.w-.12,d*p.w+.12,-.15,.15,0,h,basalt)
    for(const [a,b] of pieces){
     for(const d of [-1,1])quad(at(a,d*a.w,h-.36),at(a,d*a.w,h),at(b,d*b.w,h),at(b,d*b.w,h-.36),frame)
     quad(at(a,-a.w,h),at(a,a.w,h),at(b,b.w,h),at(b,-b.w,h),stone)
    }
   }
   if(under&&medium){
    if(r.start)portal(line[0],-1,r)
    if(r.end)portal(line.at(-1),1,r)
   }
   if(under&&!cut)continue
   for(const [a,b] of pieces){
    if(!bridge&&medium&&(under||r.ramp||r.bas||r.cut||r.kind==='cut'))sideWalls(a,b,under,r)
    if(!bridge&&!under&&!access)continue
    const level=couleurPont(r)
    const base=under?0x42566b:level
    const top=r.rail?.086:.028
    const length=line.at(-1).l
    const c=access&&r.k>=3&&!r.rail&&!r.between?teinteAcces(base,a,b,length):base
    if(access&&medium)for(const d of [-1,1]){
     const A=at(a,d*a.w,top),B=at(b,d*b.w,top)
     const limite=(p,P)=>Math.min(P[2]-.08,Math.max(P[2]-5,(get(P[0],P[1])-ref)*exag-.36))
     const y=limite(a,A),z=limite(b,B)
     if(Math.min(y-A[2],z-B[2])<-.22){
      const U=[A[0],A[1],y],V=[B[0],B[1],z]
      quad(A,B,V,U,r.rail?0x8e8477:0x9da29a,.83)
      if(detail)quad(A,B,at(b,d*b.w,-.14),at(a,d*a.w,-.14),r.rail?0xb7ac9a:0xd9d3c4)
     }
    }
    if(bridge&&r.shared&&r.flange){
     quad(at(a,-a.w,-.59),at(b,-b.w,-.59),at(b,b.w,-.59),at(a,a.w,-.59),0x52636c)
     // The mapped extent of a slab can stop short of the carried way.
     // Give each lane its own thin underdeck, with no internal parapets.
     for(const side of [-1,1]){
      const u=side*a.w,v=side*b.w
      quad(at(a,u,-.59),at(b,v,-.59),at(b,v,top-.003),at(a,u,top-.003),0x9ca6a6)
     }
    }
    const pad=r.rail?.018:.045
    const tile=grain&&!under&&bitume(r)&&grain(c)
    quad(at(a,-a.w-pad,top),at(b,-b.w-pad,top),at(b,b.w+pad,top),at(a,a.w+pad,top),c,1,.075,tile)
    markings(a,b,r,under,top+.036,length)
   }
  }
  if(medium)finitions(items,'survol',quad)
  if(medium&&!m.layers.recorded)zebrasPonts(items,quad)
  for(const draw of dividers)draw?.()
 }
 return {shadow,paint,clear}
}
