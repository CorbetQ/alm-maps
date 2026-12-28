// Bibliothèque Maison d’Adam. Identifiants IGN triés, masques de pans de
// longueur variable (y compris les bâtiments qui dépassent 32 arêtes).
import {facadeMesuree,arcadeMail} from './travees-mail.js'
import {prise} from './prises.js'
import {parement,tuileCanvas,plaque,patiner} from './parements.js'
import {cases,styles} from './styles-angers.js'
import {modules} from './modules-angers.js'
import {clamp,color} from './formes.js'
import {reprises,occulter,residentiel,store,tableaux,cotefond} from './menuiseries.js'

const raw=atob(cases),ids=new Uint32Array(165383),offsets=new Uint32Array(ids.length)
let pos=0
function integer(){
 let n=0,v,k=1
 do{v=raw.charCodeAt(pos++);n+=k*(v&127);k*=128}while(v&128)
 return n
}
for(let j=0,id=0;j<ids.length;j++){
 ids[j]=id+=integer()
 offsets[j]=pos++
 integer()
 while(raw.charCodeAt(pos++)>=128){}
 integer();integer()
}
if(pos!==raw.length)throw Error('Index des façades incomplet')
const memo=new WeakMap()
export function lecture(f){
 if(memo.has(f))return memo.get(f)
 let l=0,h=ids.length-1
 while(l<=h){
  const i=(l+h)>>1,id=ids[i]
  if(id===f.id){
   pos=offsets[i]
   const type=raw.charCodeAt(pos++),front=integer(),mask=pos
   while(raw.charCodeAt(pos++)>=128){}
   const g={kit:styles[type],pan:(front>>2)-1,origine:front&3,mask,end:pos,h:integer()/10,rise:integer()/10}
   if(f.p?.frontMns)g.h=f.p.frontMns
   memo.set(f,g)
   return g
  }
  if(id>f.id)h=i-1
  else l=i+1
 }
 return null
}
export function mitoyen(g,k){
 const n=g.mask+Math.floor(k/7)
 return n<g.end&&(raw.charCodeAt(n)&(1<<(k%7)))!==0
}
export const nbTravees=(s,w)=>clamp(Math.round(w/s.pas),1,30)
export const nbEtages=(p,h)=>{
 const n=p.niveauxMns||p.e||Math.round(h/3.15)||1
 return clamp(h/n<2.23||h/n>4.65?Math.round(h/3.15):n,1,16)
}
const html=k=>'#'+k.toString(16).padStart(6,'0')
const scale=128
const sheets=new Map()
// La même projection orthographique de chaque module Blender est utilisée
// par le raster aérien (worker sans DOM) et les UV de la promenade.
export function planche(s,part){
 const bois=part==='baie'?s.voletPhoto:s.boisMail
 const name=s.id+'/'+part+(bois?'/'+bois:'')
 if(sheets.has(name))return sheets.get(name)
 if(part==='bardage'){
  const sheet={pix:cotefond(s,scale)}
  sheets.set(name,sheet)
  return sheet
 }
 const [v,faces]=modules[s.id][part]
 const pix=new Uint32Array(scale*scale),depth=new Float32Array(scale*scale).fill(-100)
 const x=j=>(v[j*3]+160)*scale/320,y=j=>(320-v[j*3+2])*scale/320
 for(const [k,a,...face] of faces){
  for(let n=1;n<face.length;n++){
   const b=face[n-1],c=face[n]
   const ax=x(a),ay=y(a),bx=x(b),by=y(b),cx=x(c),cy=y(c)
   const u=bx-ax,t=by-ay,p=cx-ax,q=cy-ay,det=u*q-t*p
   if(Math.abs(det)<.001)continue
   const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(scale,Math.ceil(Math.max(ax,bx,cx)))
   const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(scale,Math.ceil(Math.max(ay,by,cy)))
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const dx=i+.5-ax,dy=j+.5-ay
    const l=(dx*q-dy*p)/det,r=(dy*u-dx*t)/det
    if(l<-.00001||r<-.00001||l+r>1.00001)continue
    const z=v[a*3+1]*(1-l-r)+v[b*3+1]*l+v[c*3+1]*r,index=j*scale+i
    if(z<depth[index])continue
    depth[index]=z;pix[index]=bois&&k===styles[s.id].accent?bois:k
   }
  }
 }
 reprises(bois?{...styles[s.id],accent:bois}:styles[s.id],part,pix,scale)
 // Les épaisseurs des cadres, appuis et volets sont celles des modules
 // Blender, en centimètres. Reporter les ombres sur les pièces en retrait
 // sans épaissir leurs silhouettes ni masquer les vitrages par une bordure.
 for(let j=1;j<scale;j++)for(let i=1;i<scale;i++){
  const m=j*scale+i,k=pix[m]
  if(!k)continue
  const z=depth[m]
  const top=Math.max(0,depth[m-scale]-z,depth[m-1]-z)
  const far=(j>=4&&i>=2)?Math.max(0,depth[m-4*scale-2]-z-5):0
  if(top<1&&far<1)continue
  const L=1-Math.min(.25,top*.022+far*.006)
  pix[m]=(Math.round((k>>16)*L)<<16)|(Math.round((k>>8&255)*L)<<8)|Math.round((k&255)*L)
 }
 const sheet={pix}
 sheets.set(name,sheet)
 return sheet
}
function travee(s,part,ferme){
 const sheet=planche(s,part)
 if(!ferme||part!=='baie')return sheet
 return sheet.volet??={pix:store(s,sheet.pix,scale)}
}
function vignette(s,part,ferme){
 const sheet=travee(s,part,ferme)
 if(!sheet.canvas){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=canvas.height=scale
  const im=ctx.createImageData(scale,scale)
  for(let j=0;j<sheet.pix.length;j++){
   const k=sheet.pix[j]
   if(!k)continue
   im.data[j*4]=k>>16;im.data[j*4+1]=k>>8&255;im.data[j*4+2]=k&255;im.data[j*4+3]=255
  }
  ctx.putImageData(im,0,0)
  sheet.canvas=canvas
 }
 return sheet.canvas
}
function choix(s,main,n,i,entree,shop){
 const industriel=s.id>=46
 const acces=entree!=null?Math.floor(clamp(entree,0,.99999)*n):s.id%2===0||industriel?Math.floor(n/2):0
 if((main||entree!=null)&&i===acces)return 'porte'
 if(industriel&&!shop&&(!main||Math.abs(i-acces)>Math.max(1,Math.floor(n*.23))))return 'bardage'
 if((main||shop)&&s.type==='commerce')return 'boutique'
 if(main&&n>1&&i===n-1&&(s.id===5||s.id===13))return 'garage'
 return 'baie'
}
export function travéesDuPan(id,k,g,len){
 if(!g?.kit)return null
 const s=facadeMesuree(id,k,g.kit,len)
 const voletPhoto=prise(id)?.volet
 return voletPhoto?{...s,voletPhoto}:s
}
export function colonne(f,pan,len,a,door,shop,g=f.style?.g,kit){
 if(f.style?.tech){
  const count=clamp(Math.round(len/4),1,30),t=clamp(a/len,0,.99999)*count
  return {mode:f.style.tech,x:t%1,entree:!mitoyen(g,pan)&&g.pan===pan&&g.origine!==0&&Math.floor(t)===Math.floor(count/2)}
 }
 if(!g?.kit)return null
 const s=kit||travéesDuPan(f.id,pan,g,len),main=g.pan===pan&&g.origine!==0,n=nbTravees(s,len)
 const phase=clamp(1-a/len,0,.99999)*n,i=phase|0
 const part=choix(s,main,n,i,door==null?null:1-door,shop)
 const blocked=mitoyen(g,pan)&&door==null&&!shop
 const high=planche(s,s.id>=46?'bardage':'baie').pix
 const base=travee(s,part,occulter(s,i,n,0)).pix
 const alt=residentiel(s)?travee(s,'baie',true).pix:high
 return {s,blocked,u:Math.min(127,(phase-i)*scale|0),base,high,alt,rythme:s.id+n+i*3}
}
export function teinte(c,t,wall){
 if(c.mode)return nuance(c.mode,c.x,t,wall,c.entree)
 if(c.blocked||t<0)return wall
 const y=t-Math.floor(t)
 if(c.s.bandeaux&&y>=.954)return c.s.cadre
 const k=(t<1?c.base:(c.rythme+Math.floor(t)*2)%7<2?c.alt:c.high)[(127-(y*scale|0))*scale+c.u]
 return k||wall
}
export function peindre(c,w,h,body,s,n,levels,main,blocked,door,shop,len=n*s.pas,height=levels*3.2,textures=true){
 const dx=w/n,dy=h/levels
 // Ancrage en pied du mur. La densité du parement dépend de la taille
 // réelle du pan et reste indépendante du nombre de fenêtres.
 const detail=textures&&len>0&&height>0&&Math.min(w/len,h/height)>=2.8
 if(detail){
  const motif=c.createPattern(tuileCanvas(parement({g:{kit:s}}),body),'repeat')
  motif.setTransform({a:w/(40*len),d:h/(40*height),f:h})
  c.fillStyle=motif
 }else c.fillStyle=html(body)
 c.fillRect(0,0,w,h)
 c.fillStyle='#372c3b38';c.fillRect(0,h-dy*.111,w,dy*.111)
 if(blocked)return
 for(let j=0;j<levels;j++){
  const y=h-(j+1)*dy
  if(j===0&&shop)continue
  for(let i=0;i<n;i++){
   const part=j?(s.id>=46?'bardage':'baie'):choix(s,main,n,i,door?.u,shop)
   c.drawImage(vignette(s,part,occulter(s,i,n,j)),i*dx,y,dx,dy)
   if(!j&&door?.num&&part==='porte'){
    c.fillStyle='#24577a';c.fillRect((i+.064)*dx,y+dy*.265,.17*dx,.127*dy)
    c.save();c.translate((i+.148)*dx,y+dy*.329);c.scale(dx/300,dy/300)
    c.font='bold 27px sans-serif';c.fillStyle='#ffffff';c.textAlign='center';c.textBaseline='middle'
    c.fillText(door.num,0,0,43);c.restore()
   }
  }
  if(s.bandeaux){
   c.fillStyle=html(s.cadre);c.fillRect(0,y,w,dy*.046)
   c.fillStyle='#37253530';c.fillRect(0,y+dy*.046,w,dy*.025)
  }
 }
 c.fillStyle='#25273539';c.fillRect(0,0,w,.05*dy)
}
// Les reliefs sont instanciés par pan. La profondeur reste en mètres,
// indépendamment de la largeur projetée et de la pente du terrain.
function poser(z,s,part,point,offset,bas,sx,sz,saillies=false){
 const [verts,faces]=modules[s.id][part],pts=[]
 const at=i=>pts[i]??=point(offset+verts[i*3]*sx*.01,verts[i*3+1]*.01,bas+verts[i*3+2]*sz*.01)
 for(const face of faces){
  if(saillies&&verts[face[1]*3+1]<18&&verts[face[2]*3+1]<18&&verts[face[3]*3+1]<18)continue
  const a=at(face[1]),b=at(face[2]),c=at(face[3])
  const x=b[0]-a[0],y=b[1]-a[1],h=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  const nx=y*w-h*v,ny=h*u-x*w,nz=x*v-y*u
  const k=color(face[0],.83+.18*(nz-.4*nx+.31*ny)/(Math.hypot(nx,ny,nz)||1))
  z.tri(a,b,c,k)
  if(face.length===5)z.tri(c,at(face[4]),a,k)
 }
}
function hauteur(mesh,x,y){
 const {v,q}=mesh
 for(let j=0;j<q.length;j+=3){
  const a=q[j]*3,b=q[j+1]*3,c=q[j+2]*3
  const u=v[b]-v[a],t=v[b+1]-v[a+1],p=v[c]-v[a],h=v[c+1]-v[a+1]
  const d=u*h-t*p
  if(!d)continue
  const dx=x*10-v[a],dy=y*10-v[a+1],l=(dx*h-dy*p)/d,r=(dy*u-dx*t)/d
  if(l>=0&&r>=0&&l+r<=1)return (v[a+2]*(1-l-r)+v[b+2]*l+v[c+2]*r)*.1
 }
}
export function reliefs(z,f,g,k,A,B,u,v,len,base,top,levels,shop,door=null,modele=null){
 if(!g.kit||len<2.48||top-base<2.18||mitoyen(g,k))return
 const s=travéesDuPan(f.id,k,g,len),main=g.pan===k&&g.origine!==0
 const x=(A[0]+B[0])*.5,y=(A[1]+B[1])*.5
 if(!z.close(x,y,62))return
 const P=(d,r,h)=>[A[0]+u*d+v*r,A[1]+v*d-u*r,h]
 // Les longs pans peuvent couvrir plusieurs hauteurs de gouttière.
 // Écarter les bandeaux qui traverseraient un versant plus bas.
 if(z.aerial&&z.m.layers.roofs&&!modele){
  const mesh=z.m.model.mesh.get(f.id)
  if(mesh&&mesh.q.length<5000){
   const offset=z.m.model.get(f.X,f.Y)-z.level(f.X,f.Y)
   let lowest=top
   for(const t of [.12,.5,.88]){
    const h=hauteur(mesh,...P(t*len,-.22,0))
    if(h!=null)lowest=Math.min(lowest,h-offset)
   }
   if(top-lowest>.72||lowest-base<2.18)return
   top=lowest
  }
 }
 arcadeMail(z,f.id,k,A,u,v,len,base,top,levels)
 const angle=Math.atan2(v,u),dy=(top-base)/levels,n=nbTravees(s,len),dx=len/n
 const band=(h,height,w,d,col)=>z.box(...P(len*.5,d*.37,h),w,d,height,col,angle)
 if(s.bandeaux)for(let j=1;j<levels;j++)band(base+j*dy-.07,.122,len,.208,s.cadre)
 band(top-.165,.146,len,.262,s.cadre)
 if(!shop)band(base+.024,.25,len,.085,0x928982)
 const close=z.aerial?z.m.s>=6:z.close(x,y,26)
 // Égout de couverture. Il faut une hauteur compatible tout le long du mur,
 // puis une montée vers l'intérieur. Les pignons et les façades mitoyennes
 // ne reçoivent ni chéneau ni descente. Pas de saillie sur les vitrines.
 const versant=modele||z.m.layers.roofs&&z.m.model.mesh.get(f.id)
 if(versant&&!versant.terrasse&&versant.q.length<2400&&len>=3.65&&len<=36&&g.rise>.8&&
    (z.aerial?z.m.s>=4.5:z.close(x,y,40))){
  const ref=z.aerial?z.m.model.get(f.X,f.Y)-z.level(f.X,f.Y):z.origin
  const eave=top+ref
  let libre=true
  for(const w of [.09,.5,.91]){
   const h=hauteur(versant,...P(len*w,-.12,0))
   if(h==null||Math.abs(h-eave)>.22){libre=false;break}
  }
  if(libre){
   const h=hauteur(versant,...P(len*.5,-1.16,0))
   if(h>eave+.27&&h<eave+1.85){
    const zinc=0x52667b
    z.box(...P(len*.5,.204,top-.119),len-.046,.154,.118,zinc,angle)
    if(close){
     z.box(...P(len*.5,.263,top-.045),len-.046,.062,.047,0xa6b8bf,angle)
     if(!shop&&dx>2.65){
      const pied=Math.min(base,z.level(A[0],A[1]))-.08
      const d=.142
      z.box(...P(d,.149,pied),.099,.123,top-.052-pied,zinc,angle)
      z.box(...P(d,.15,pied),.138,.144,.86,0x354858,angle)
      if(!z.aerial)for(let j=0;j<Math.min(levels,6);j++)
       z.box(...P(d,.133,base+(j+.53)*dy),.152,.204,.062,0x374852,angle)
     }
    }
   }
  }
 }
 if(s.balcons&&dx>=2.4&&(main||s.moderne||shop||f.id===44275329||f.id===44274913)&&levels>1){
  for(let j=1;j<levels;j++)for(let i=0;i<n;i++){
   const mid=(i+.5)*dx,h=base+dy*j
   if(close)poser(z,s,'balcon',P,mid,h,dx/3.2,1)
   else{
    z.box(...P(mid,.31,h),dx*.88,.68,.16,s.cadre,angle)
    z.box(...P(mid,.608,h+.16),dx*.85,.07,.63,s.accent,angle)
   }
  }
 }
 if(close&&dx>=2.42&&n*levels<=72)for(let j=0;j<levels;j++){
  if(!j&&shop)continue
  for(let i=0;i<n;i++){
   // Le placage de façade est lu depuis B. Même colonne, mêmes
   // coordonnées que la texture, y compris pour les portes décalées.
   const part=j?(s.id>=46?'bardage':'baie'):choix(s,main,n,n-1-i,door?.u,shop)
   if(part==='bardage')continue
   const mid=(i+.5)*dx
   poser(z,s,part,P,mid,base+dy*j,(part==='porte'?-dx:dx)/3.2,dy/3.2,true)
   if(z.aerial?z.m.s>=7.5:z.close(x,y,18))tableaux(z,s,part,P,mid,base+dy*j,dx,dy)
  }
 }
 if(!s.lucarnes||!main||dx<2.53||g.rise<1.38||!z.m.layers.roofs)return
 const mesh=modele||z.m.model.mesh.get(f.id)
 if(!mesh||mesh.q.length>4800)return
 // Une lucarne ne peut reposer que sur un versant mesuré orienté vers la rue.
 for(let i=0;i<n;i++){
  if(s.id===18?i!==Math.floor(n/2):n>3&&i%2!==1)continue
  const mid=(i+.5)*dx
  const a=hauteur(mesh,...P(mid,-.28,0)),b=hauteur(mesh,...P(mid,-2.16,0))
  if(a==null||b==null||b-a<.86||b-a>2.66)continue
  // La travée centrale seule ne détecte pas les lucarnes posées à cheval
  // sur un arêtier. Vérifier les deux joues, la portée et la remontée.
  let appui=a
  for(const d of [mid-.66,mid+.66]){
   const pied=hauteur(mesh,...P(d,-.28,0))
   const aval=hauteur(mesh,...P(d,-1.34,0))
   if(pied==null||aval==null||Math.abs(pied-a)>.20||aval-pied<.31||aval-pied>1.61){
    appui=null;break
   }
   appui=Math.min(appui,pied)
  }
  if(appui==null)continue
  const anchor=appui-(z.aerial?z.m.model.get(f.X,f.Y)-z.level(f.X,f.Y):z.origin)
  if(Math.abs(anchor-top)>1.16)continue
  const echelle=clamp((b-a)/1.31,.84,1.14),pied=anchor-.064
  poser(z,s,'lucarne',(d,r,h)=>P(d,r-.28,h),mid,pied,1,echelle)
  if(close){
   // Deux jambages et traverse alignés sur la menuiserie de la lucarne.
   for(const sign of [-1,1])z.box(...P(mid+sign*.465,-.211,pied+.17*echelle),.091,.15,1.04*echelle,s.cadre,angle)
   z.box(...P(mid,-.202,pied+1.201*echelle),1.09,.164,.087*echelle,s.cadre,angle)
  }
 }
}

// Les hangars et annexes ne reçoivent ni travées résidentielles ni balcons.
export function usage(p){
 if(p.n==='Serre')return 'serre'
 if(p.u==='Industriel'||p.u==='Agricole'||p.u==='Sportif')return 'halle'
 if(p.u==='Annexe'||p.m2<15||(p.u==='Indifférencié'&&p.h<2.72))return 'annexe'
 return null
}
export function nuance(mode,x,r,wall,entree){
 // Modules de 4 m. L'ossature légère, le linteau et le rejingot
 // se lisent selon le même profil dans le worker et en promenade.
 if(r<.09)return r<.064?0x88867f:0xb8b3a5
 if(mode==='serre'){
  if(x<.031||x>.979||r>.949||Math.abs(r-.59)<.014)return 0xe1e5d7
  if(x<.053||r>.90||Math.abs(x-.5)<.013)return 0x65818a
  return r>.59?r>.81?0xb7d2ce:0x99b7b9:x+r>.86?0x7fa7ab:0x719498
 }
 if(entree&&x>.09&&x<.91&&r<.84){
  if(x<.135||x>.865||r>.80)return r>.818?0x85969a:0x526372
  if(r<.15||x<.17||r>.76)return 0x778893
  if(mode==='halle'&&r>.56&&r<.68)return (x*5)%1<.12?0x93a4ab:0x38596b
  return r*12%1<.16?0x839396:r*12%1>.89?0xcbd1c7:0xaab5b4
 }
 if(mode==='halle'){
  if(r>.64&&r<.78)return x<.04||x>.95||x*3%1<.042?0xb8c3c6:r>.74?0x38576e:0x50788a
  if(r>.622&&r<=.64)return 0xe6e1d3
  if(x<.043||r>.963)return 0x687988
 }
 if(mode==='annexe'&&r>.918)return r>.956?0xb8b5aa:0x9b9586
 return wall
}
export function bardage(c,w,h,body,mode,n,main,len=n*4,height=4,textures=true){
 const W=Math.max(40,n*64),H=96,canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(W,H)
 const t=textures&&len>0&&height>0&&mode!=='serre'&&plaque(parement({tech:mode}),Math.min(w/len,h/height,W/len,H/height))
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const base=nuance(mode,i%64/64,1-j/H,body,main&&Math.floor(i/64)===Math.floor(n/2)),off=(i+j*W)*4
  const k=t&&base===body?patiner(body,t,i*len/W,(j/H-1)*height):base
  im.data[off]=k>>16;im.data[off+1]=k>>8&255;im.data[off+2]=k&255;im.data[off+3]=255
 }
 ctx.putImageData(im,0,0)
 c.drawImage(canvas,0,0,w,h)
}
