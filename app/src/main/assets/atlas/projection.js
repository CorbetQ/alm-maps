import {renduLogiciel,lampesProches} from './perspective.js'
// Perspective camera, metres east / south / up. Both rasterizers consume the
// same triangles, UVs and vertex colours. Soft fallback needs only Canvas 2D.
const vs=`
attribute vec3 p;
attribute vec3 c;
attribute vec3 uv;
uniform vec3 eye;
uniform vec4 axis;
uniform vec2 focal;
uniform vec2 vent;
varying vec3 world;
varying vec3 col;
varying vec3 tex;
varying float depth;
void main(){
 vec3 a=p-eye;
 if(vent.y>0. && uv.z==0. && uv.x<0.){
  float t=vent.x+uv.y;
  a.xy+=vec2(.86,.42)*(-uv.x*vent.y)*(.63*sin(t)+.37*sin(2.2*t+.2));
 }
 vec2 r=vec2(dot(a.xy,axis.xy),dot(a.xy,vec2(axis.y,-axis.x)));
 float z=dot(vec2(r.y,a.z),axis.zw);
 float h=dot(vec2(a.z,-r.y),axis.zw);
 gl_Position=vec4(r.x*focal.x,h*focal.y,1.0008*z-0.18,z);
 world=p;col=c;tex=uv;depth=z;
}`
const fs=`
precision highp float;
varying vec3 col;
varying vec3 tex;
varying float depth;
uniform sampler2D ground;
uniform sampler2D walls;
uniform sampler2D pavement;
uniform sampler2D detail;
uniform sampler2D portrait;
uniform sampler2D closeup;
uniform vec2 centre;
uniform vec2 placage;
varying vec3 world;
uniform float night;
uniform vec3 lamps[8];
uniform vec4 beam;
void main(){
 vec3 c=col;
 // La couverture partage la page des façades mais ne contient pas de
 // fenêtres. L'ardoise bleue ne doit pas s'allumer à la tombée du jour.
 if(tex.z>6.5){
  float n=floor(tex.z+.5)-7.;
  vec2 coin=136.*vec2(mod(n,4.),floor(n*.25))+3.5;
  vec2 motif=placage+(coin+128.*fract(tex.xy))/2048.;
  #ifdef GRADIENTS
   // Les bordures recopiées mesurent 4 texels. En vue rasante, ne pas
   // laisser le filtre déborder sur une autre région de l'atlas.
   vec2 dx=clamp(dFdx(tex.xy)/16.,-1./1024.,1./1024.);
   vec2 dy=clamp(dFdy(tex.xy)/16.,-1./1024.,1./1024.);
   c*=texture2DGradEXT(walls,motif,dx,dy).rgb;
  #else
   c*=texture2D(walls,motif,-6.).rgb;
  #endif
 }
 else if(tex.z>4.5)c*=texture2D(portrait,tex.xy).rgb;
 else if(tex.z>3.5)c*=texture2D(detail,tex.xy).rgb;
 else if(tex.z>2.5){
  vec2 fine=(tex.xy-0.5)*3.25+0.5;
  float edge=max(abs(fine.x-.5),abs(fine.y-.5));
  vec2 uv=(tex.xy-centre)*14.375+.5;
  float rim=max(abs(uv.x-.5),abs(uv.y-.5));
  vec3 mid=mix(texture2D(pavement,fine).rgb,texture2D(ground,tex.xy).rgb,smoothstep(.41521739,.5,edge));
  c*=mix(texture2D(closeup,uv).rgb,mid,smoothstep(.365,.5,rim));
 }
 else if(tex.z>1.5)c*=texture2D(walls,tex.xy).rgb;
 else if(tex.z>.5)c*=texture2D(ground,tex.xy).rgb;
 float k=clamp((depth-25.)/117.,0.,1.);
 vec3 fog=vec3(.817,.879,.897);
 if(night>0.){
  vec3 dark=c*vec3(.23,.32,.49)+vec3(.019,.053,.13);
  fog=mix(fog,vec3(.195,.26,.4),night);
  bool facade=(tex.z>1.5&&tex.z<2.5)||(tex.z>3.5&&tex.z<4.5);
  if(facade&&c.b-c.r>.092&&c.g-c.r>.047&&c.b>.24&&c.r<.51){
   float room=fract(dot(floor(tex.xy*vec2(23.,26.)),vec2(.4721,.682)));
   if(room<.54)dark=vec3(1.,.735+.28*room,.43+.19*room);
  }
  if(tex.z==0.&&col.r>.98&&col.g>.90&&col.b>.65&&col.b<.85)dark=vec3(1.,.95,.68);
  for(int i=0;i<8;i++){
   vec3 d=lamps[i]-world;
   float halo=max(0.,1.-dot(d,d)*.13);
   float pool=max(0.,1.-dot(d.xy,d.xy)*.018)*smoothstep(1.,4.,d.z);
   dark+=vec3(.98,.68,.29)*(halo*halo*.51+pool*pool*.36)*(.52+.48*c);
  }
  vec2 q=world.xy-beam.xy;
  float t=dot(q,beam.zw);
  if(t>0.&&t<12.&&(tex.z==1.||tex.z==3.)){
   float across=abs(dot(q,vec2(-beam.w,beam.z)));
   dark+=vec3(.57,.48,.295)*(1.-t/12.)*(1.-smoothstep(.72,1.5+t*.27,across));
  }
  c=mix(c,dark,night);
 }
 gl_FragColor=vec4(mix(c,fog,k*k*(2.0-k)),tex.z < 0.0 ? -tex.z : 1.0);
}`
function shader(g,mode,src){
 const a=g.createShader(mode);g.shaderSource(a,src);g.compileShader(a)
 if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a))
 return a
}
function gpu(g){
 const pr=g.createProgram()
 // Les dérivées doivent suivre les coordonnées continues, même au
 // raccord des tuiles. Le filtre linéaire reste disponible sur WebGL 1.
 const grad=g.getExtension('OES_standard_derivatives')&&g.getExtension('EXT_shader_texture_lod')
 const extensions=grad?'#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n#define GRADIENTS\n':''
 for(const [k,s] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,extensions+fs]])g.attachShader(pr,shader(g,k,s))
 g.linkProgram(pr)
 if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr))
 g.useProgram(pr);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
 const buf=g.createBuffer(),glass=g.createBuffer(),actors=g.createBuffer()
 // Le programme ne change pas pendant la visite. Ne pas interroger le
 // pilote pour chaque uniforme, texture ou image.
 const uniforms=new Map()
 const loc=k=>{
  if(!uniforms.has(k))uniforms.set(k,g.getUniformLocation(pr,k))
  return uniforms.get(k)
 }
 const attributes=[]
 for(const [i,name]of ['p','c','uv'].entries()){
  const a=g.getAttribLocation(pr,name);g.enableVertexAttribArray(a);attributes.push(a)
 }
 const bind=b=>{
  g.bindBuffer(g.ARRAY_BUFFER,b)
  for(const [i,a] of attributes.entries())g.vertexAttribPointer(a,3,g.FLOAT,false,36,i*12)
 }
 bind(buf)
 const ex=g.getExtension('EXT_texture_filter_anisotropic')
 const aniso=ex?Math.min(8,g.getParameter(ex.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):0
 const distances=new Float64Array(8),lamps=new Float32Array(24)
 const textures=['ground','walls','pavement','detail','portrait','closeup'].map((k,i)=>{g.uniform1i(loc(k),i);return g.createTexture()})
 let prev,revision,wallsAt,pavingAt
 return {webgl:true,draw(scene,cam,w,h,f){
  bind(buf)
  if(prev!==scene||revision!==scene.revision){
   if(prev!==scene||scene.wallVersion>wallsAt+1)g.bufferData(g.ARRAY_BUFFER,scene.data,g.DYNAMIC_DRAW)
   else if(wallsAt!==scene.wallVersion){
    // Coalesce nearby UV edits. Updating the pavement alone sends no vertices.
    const offsets=scene.dirtyUV
    for(let i=0;i<offsets.length;i++){
     const start=offsets[i]
     while(i+1<offsets.length&&offsets[i+1]-offsets[i]<540)i++
     g.bufferSubData(g.ARRAY_BUFFER,start*4,scene.data.subarray(start,offsets[i]+54))
    }
   }
   for(let i=0;i<textures.length;i++){
    if(prev===scene&&!(i===3&&wallsAt!==scene.wallVersion||i===5&&pavingAt!==scene.pavingVersion))continue
    if(!scene.maps[i]){
     g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,textures[i])
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,null)
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);continue
    }
    const a=scene.maps[i],pow=(a.width&(a.width-1))===0&&(a.height&(a.height-1))===0
    g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,textures[i])
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,pow?g.LINEAR_MIPMAP_LINEAR:g.LINEAR)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,a)
    if(pow)g.generateMipmap(g.TEXTURE_2D)
    if(ex)g.texParameterf(g.TEXTURE_2D,ex.TEXTURE_MAX_ANISOTROPY_EXT,aniso)
   }
   if(prev!==scene&&scene.placage)g.uniform2f(loc('placage'),scene.placage[0],scene.placage[1])
   if(prev!==scene&&scene.glass?.length){
    g.bindBuffer(g.ARRAY_BUFFER,glass)
    g.bufferData(g.ARRAY_BUFFER,scene.glass,g.STATIC_DRAW)
   }
   prev=scene;revision=scene.revision;wallsAt=scene.wallVersion;pavingAt=scene.pavingVersion
  }
  g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  const night=scene.m.sky?.night||0
  g.uniform1f(loc('night'),night)
  g.uniform2f(loc('vent'),performance.now()*.0027,scene.forceVent?.()||0)
  if(night){
   // Les huit plus proches. Une égalité conserve l’ordre de la scène.
   if(!lampesProches(scene,cam,lamps)){
    lamps.fill(1000);distances.fill(Infinity)
    for(const [x,y,z] of scene.lamps||[]){
     const d=(x-cam.x)**2+(y-cam.y)**2
     if(d>=distances[7])continue
     let i=7
     while(i&&d<distances[i-1]){distances[i]=distances[i-1];i--}
     distances[i]=d
     if(i<7)lamps.copyWithin(3*i+3,3*i,21)
     lamps[i*3]=x-scene.x;lamps[i*3+1]=y-scene.y;lamps[i*3+2]=z
    }
   }
   g.uniform3fv(loc('lamps[0]'),lamps)
   g.uniform4fv(loc('beam'),scene.beam||[0,0,0,0])
  }
  g.uniform2f(loc('centre'),scene.innerUV[0],scene.innerUV[1])
  g.uniform3f(loc('eye'),cam.x-scene.x,cam.y-scene.y,cam.z)
  g.uniform4f(loc('axis'),Math.cos(cam.a),Math.sin(cam.a),Math.cos(cam.pitch),Math.sin(cam.pitch))
  g.uniform2f(loc('focal'),2*f/w,2*f/h)
  g.drawArrays(g.TRIANGLES,0,scene.data.length/9)
  if(scene.dynamic?.length){
   bind(actors);g.bufferData(g.ARRAY_BUFFER,scene.dynamic,g.DYNAMIC_DRAW)
   g.drawArrays(g.TRIANGLES,0,scene.dynamic.length/9)
  }
  if(scene.glass?.length){
   bind(glass);g.enable(g.BLEND);g.depthMask(false)
   g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA)
   g.drawArrays(g.TRIANGLES,0,scene.glass.length/9)
   g.depthMask(true);g.disable(g.BLEND)
  }
 },drop(detache=false){
  prev=null
  // Une cible retirée du DOM ne sera jamais réutilisée. Relâcher le
  // contexte complet sans resynchroniser ses tampons de présentation.
  if(detache){
   const perte=g.getExtension('WEBGL_lose_context')
   if(perte){perte.loseContext();return}
  }
  g.deleteBuffer(glass);g.deleteBuffer(actors);g.deleteBuffer(buf)
  for(const t of textures)g.deleteTexture(t)
  g.deleteProgram(pr)
 }}
}
export function soft(ctx,activer=true){
 let old,skins,revision,wallsAt,pavingAt,out,zbuf
 let natif=renduLogiciel(),actif=false
 return {soft:true,get wasm(){return actif},drop(){old=null;skins=null;out=null;zbuf=null;natif=renduLogiciel();actif=false},draw(scene,cam,W,H,F){
  const a=scene.data,co=Math.cos(cam.a),si=Math.sin(cam.a),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch)
  const dx=scene.x-cam.x,dy=scene.y-cam.y,near=.09
  const reutilise=out&&out.width===W&&out.height===H
  if(!reutilise){out=ctx.createImageData(W,H);zbuf=null}
  const pix=out.data
  actif=activer&&natif(scene,cam,W,H,F,pix)
  if(actif){
   old=null;skins=null;zbuf=null
   terminerImage(ctx,out,scene)
   return
  }
  if(reutilise)pix.fill(0)
  if(!zbuf)zbuf=new Float32Array(W*H)
  else zbuf.fill(0)
  if(old!==scene||revision!==scene.revision){
   skins=scene.maps.map((c,i)=>old===scene&&!(i===3&&wallsAt!==scene.wallVersion||i===5&&pavingAt!==scene.pavingVersion)?skins[i]:({w:c.width,h:c.height,data:c.getContext('2d').getImageData(0,0,c.width,c.height).data}));old=scene;revision=scene.revision;wallsAt=scene.wallVersion;pavingAt=scene.pavingVersion
  }
  function tri(p,q,r,tex){
   const ia=1/p[2],ib=1/q[2],ic=1/r[2]
   const x0=W/2+F*p[0]*ia,y0=H/2-F*p[1]*ia,x1=W/2+F*q[0]*ib,y1=H/2-F*q[1]*ib,x2=W/2+F*r[0]*ic,y2=H/2-F*r[1]*ic
   const l=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),rr=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)))
   const t=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),b=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)))
   if(rr<l||t>b)return
   const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)
   if(Math.abs(det)<.01)return
   const du=(y2-y0)/det,dv=(y0-y1)/det,eu=(x0-x2)/det,ev=(x1-x0)/det
   const tile=tex>=7?tex-7:-1
   const x0uv=tile>=0?scene.placage[0]+((tile%4)*136+3.5)/2048:0
   const y0uv=tile>=0?scene.placage[1]+((tile>>2)*136+3.5)/2048:0
   const skin=skins[tile>=0?1:tex-1],R=p[3],G=p[4],B=p[5]
   for(let y=t;y<=b;y++){
    let u=(l-x0)*du+(y-y0)*eu,v=(l-x0)*dv+(y-y0)*ev
    for(let i=y*W+l,j=l;j<=rr;j++,i++,u+=du,v+=dv){
     if(u<-.00001||v<-.00001||u+v>1.00001)continue
     const w0=(1-u-v)*ia,w1=u*ib,w2=v*ic,o=w0+w1+w2
     if(o<zbuf[i])continue
     if(tex>=0)zbuf[i]=o
     const d=1/o,kk=Math.min(1,Math.max(0,(d-25)/117)),k=kk*kk*(2-kk),j4=i*4
     let red=255,green=255,blue=255
     if(skin){
      const s=(w0*p[6]+w1*q[6]+w2*r[6])*d,t0=(w0*p[7]+w1*q[7]+w2*r[7])*d
      const u1=tile>=0?x0uv+(s-Math.floor(s))/16:tex===3?(s-.5)*3.25+.5:s
      const v1=tile>=0?y0uv+(t0-Math.floor(t0))/16:tex===3?(t0-.5)*3.25+.5:t0
      const U=Math.max(0,Math.min(skin.w-1.0001,u1*skin.w-.5))
      const V=Math.max(0,Math.min(skin.h-1.0001,v1*skin.h-.5))
      const X=U|0,Y=V|0,a=(X+Y*skin.w)*4,b=a+skin.w*4,P=skin.data,l=U-X,t=V-Y
      red=((1-l)*P[a]+l*P[a+4])*(1-t)+((1-l)*P[b]+l*P[b+4])*t
      green=((1-l)*P[a+1]+l*P[a+5])*(1-t)+((1-l)*P[b+1]+l*P[b+5])*t
      blue=((1-l)*P[a+2]+l*P[a+6])*(1-t)+((1-l)*P[b+2]+l*P[b+6])*t
      if(tex===3){
       const I=skins[5],S0=(s-scene.innerUV[0])*14.375,T0=(t0-scene.innerUV[1])*14.375
       const low=Math.max(Math.abs(S0),Math.abs(T0))
       if(low<.5){
        const m=Math.min(1,(.5-low)/.135),v=m*m*(3-2*m),x=Math.max(0,Math.min(1022.999,(S0+.5)*1024-.5)),y=Math.max(0,Math.min(1022.999,(T0+.5)*1024-.5))
        const i=x|0,j=y|0,f=x-i,g=y-j,k=(i+j*1024)*4,D=I.data
        const mix=(value,a)=>value*(1-v)+v*(((1-f)*D[a]+f*D[a+4])*(1-g)+((1-f)*D[a+4096]+f*D[a+4100])*g)
        red=mix(red,k);green=mix(green,k+1);blue=mix(blue,k+2)
       }
       const edge=Math.max(Math.abs(u1-.5),Math.abs(v1-.5)),v=Math.min(1,(edge-.41521739)/.08478261)
       if(v>0){
        const z=v*v*(3-2*v),S=skins[0],x=s*S.w-.5,y=t0*S.h-.5,i=x|0,j=y|0,f=x-i,g=y-j,k=(i+j*S.w)*4,D=S.data,H=S.w*4
        const mix=(value,a)=>value*(1-z)+z*(((1-f)*D[a]+f*D[a+4])*(1-g)+((1-f)*D[a+H]+f*D[a+H+4])*g)
        red=mix(red,k);green=mix(green,k+1);blue=mix(blue,k+2)
       }
      }
     }
     if(tex<0){
      const alpha=-tex,prior=pix[j4+3]/255*(1-alpha),A=alpha+prior
      pix[j4]=(pix[j4]*prior+R*255*alpha)/A
      pix[j4+1]=(pix[j4+1]*prior+G*255*alpha)/A
      pix[j4+2]=(pix[j4+2]*prior+B*255*alpha)/A
      pix[j4+3]=255*A
      continue
     }
     pix[j4]=R*red*(1-k)+208*k;pix[j4+1]=G*green*(1-k)+224*k;pix[j4+2]=B*blue*(1-k)+229*k;pix[j4+3]=255
    }
   }
  }
  const points=[new Float64Array(8),new Float64Array(8),new Float64Array(8)]
  for(const a of [scene.data,scene.dynamic||[],scene.glass||[]])for(let i=0;i<a.length;i+=27){
   let mask=31,clip=false
   for(let j=0,k=i;j<3;j++,k+=9){
    const x=a[k]+dx,y=a[k+1]+dy,z=a[k+2]-cam.z,d=si*x-co*y
    const p=points[j];p[0]=co*x+si*y;p[1]=cp*z-sp*d;p[2]=d*cp+z*sp
    if(p[2]<near)clip=true
    mask&=(p[2]<near?1:0)|(p[0]*F<-p[2]*W/2?2:0)|(p[0]*F>p[2]*W/2?4:0)|(p[1]*F<-p[2]*H/2?8:0)|(p[1]*F>p[2]*H/2?16:0)
   }
   if(mask)continue
   for(let j=0,k=i;j<3;j++,k+=9)for(let m=3;m<8;m++)points[j][m]=a[k+m]
   if(!clip)tri(points[0],points[1],points[2],a[i+8])
   else{
    const poly=[]
    for(let j=0;j<3;j++){
     let p=points[j],q=points[(j+1)%3]
     if(p[2]>=near)poly.push(p)
     if((p[2]>=near)!==(q[2]>=near)){
      const t=(near-p[2])/(q[2]-p[2])
      poly.push(p.map((v,k)=>v+t*(q[k]-v)))
     }
    }
    for(let j=2;j<poly.length;j++)tri(poly[0],poly[j-1],poly[j],a[i+8])
   }
  }
  terminerImage(ctx,out,scene)
 }}
}
function terminerImage(ctx,out,scene){
  const pix=out.data
  const night=scene.m.sky?.night||0
  if(night&&!eclairageNatif(pix,night))for(let k=0;k<pix.length;k+=4){
   const r=pix[k],g=pix[k+1],b=pix[k+2]
   const lamp=r>245&&g>229&&b>=164&&b<215
   pix[k]=r*(1-night)+night*(lamp?255:r*.23+5)
   pix[k+1]=g*(1-night)+night*(lamp?239:g*.32+14)
   pix[k+2]=b*(1-night)+night*(lamp?163:b*.49+32)
  }
  ctx.putImageData(out,0,0)
}
import {eclairageNatif} from './voirie-native.js'
import {disponible} from './vulkan.js'
import {preferenceWebGL} from './labo-mesures.js'
import {marcheNative} from './vulkan-pieton.js'
export function camera(el,force=false,nuit=0){
 if(!force&&disponible()){
  if(preferenceWebGL(nuit)){
   const g=el.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true})
   if(g)return classique(el)
  }
  return marcheNative(el,classique)
 }
 return classique(el,force)
}
export function classique(el,force=false){
 if(!force){
  try{
   const g=el.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true})
   if(g?.createShader&&g.getParameter(g.MAX_TEXTURE_SIZE)>=2048)return gpu(g)
   if(g?.createShader)throw Error('GPU')
  }catch(e){if(!el.getContext('2d'))throw e}
 }
 return soft(el.getContext('2d'))
}
export function focal(w,h){return Math.max(w*.581,h*.682)}
export function present(display,canvas,scene,cam,w,h,moving=false){
 const scale=Math.min(1.7,Math.sqrt((display.soft?(moving?175000:1300000):2300000)/(w*h)))
 const W=Math.round(w*scale),H=Math.round(h*scale)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 scene.focus?.(cam,W,H,focal(W,H),moving)
 display.draw(scene,cam,W,H,focal(W,H))
 if(display.webgl&&!display.confirme){
  display.confirme=true
  globalThis.Angers?.message?.(JSON.stringify(['projection','WebGL']))
 }
}
