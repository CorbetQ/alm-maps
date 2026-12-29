// Les polygones d’origine servent de gabarits de murs et de masques des
// matériaux de toit. Chaque texture suit les mètres du bâtiment, jamais
// ceux de l’écran. Relevés sur les vues IGN des fiches du rapport V9.
import {murPole} from './poles.js'
import earcut from './vendor/earcut.js'
import {color} from './formes.js'

function toiture(g,id,contour,h,k,peindre){
 const {z,p,socle}=g
 socle(contour)
 const sol=p(0,0)[2],sommets=contour.map(([x,y])=>p(x,y,h))
 const tri=earcut(contour.flat())
 const xx=contour.map(a=>a[0]),yy=contour.map(a=>a[1])
 const x=Math.min(...xx),y=Math.min(...yy),w=Math.max(...xx)-x,d=Math.max(...yy)-y
 const e=Math.min(6,832/Math.max(w,d))
 const uv=peindre&&z.page?.piece('releve-'+id,Math.ceil(w*e),Math.ceil(d*e),(c,W,H)=>{
  c.save();c.scale(W/w,H/d);c.translate(-x,-y)
  c.fillStyle='#'+k.toString(16).padStart(6,'0')
  c.fillRect(x-1,y-1,w+2,d+2)
  peindre(c)
  c.restore()
 })
 const tex=uv&&contour.map(([a,b])=>[uv[0]+(a-x)*(uv[2]-uv[0])/w,uv[1]+(b-y)*(uv[3]-uv[1])/d])
 for(let i=0;i<tri.length;i+=3){
  const u=tri[i],v=tri[i+1],j=tri[i+2]
  if(uv)z.tri(sommets[u],sommets[v],sommets[j],0xffffff,2,tex[u],tex[v],tex[j])
  else z.tri(sommets[u],sommets[v],sommets[j],k)
 }
 for(let i=0;i<sommets.length;i++){
  const a=sommets[i],b=sommets[(i+1)%sommets.length]
  if(z.page&&murPole(z,id,a,b,sol))continue
  const p0=[a[0],a[1],Math.min(sol,z.level(a[0],a[1]))-.5]
  const q0=[b[0],b[1],Math.min(sol,z.level(b[0],b[1]))-.5]
  z.quad(p0,q0,b,a,0xd7d9d4)
 }
}

// Les deux entailles du côté sud séparent trois travées de l’atelier.
// La BD TOPO les ferme par un unique rectangle. Cotes lues sur la fiche 181.
export function saintLaurent(g){
 // Aile ouest sur la tuile adjacente. Conserver la passerelle 44264009.
 toiture(g,44263940,[[-88,-33],[-63.5,-33],[-63.5,33],[-88,33]],6.3,0xe8e8e1)
 for(let i=0;i<8;i++){
  const y=-33+i*8.25
  g.quad(0xd0d5d9,[-88,y,6.31],[-63.5,y,6.31],[-63.5,y+1.23,7.01],[-88,y+1.23,7.01])
  g.quad(0xf2eee6,[-88,y+1.23,7.01],[-63.5,y+1.23,7.01],[-63.5,y+8.25,6.31],[-88,y+8.25,6.31])
  for(const a of [-88,-63.5])g.z.tri(g.p(a,y,6.31),g.p(a,y+1.23,7.01),g.p(a,y+8.25,6.31),0xd3cfc5)
  g.box(-75.75,y+.2,6.31,24.5,.36,.19,0x75828c)
 }
 const r=[[-48.6,-33],[48.6,-33],[48.6,33],[24,33],[24,1],[14.5,1],[14.5,33],
  [-9,33],[-9,-.6],[-18.5,-.6],[-18.5,33],[-48.6,33]]
 toiture(g,44263941,r,5.42,0xe5e4d8)
 for(let i=0;i<8;i++){
  const y=-33+i*8.25
  const spans=i<4?[[-48.6,48.6]]:[[-48.6,-18.5],[-9,14.5],[24,48.6]]
  for(const [x,X]of spans){
   const h=5.45,H=6.16
   g.quad(0xd0d5d9,[x,y,h],[X,y,h],[X,y+1.23,H],[x,y+1.23,H])
   g.quad(0xf2eee6,[x,y+1.23,H],[X,y+1.23,H],[X,y+8.25,h],[x,y+8.25,h])
   for(const a of [x,X])g.z.tri(g.p(a,y,h),g.p(a,y+1.23,H),g.p(a,y+8.25,h),0xd3cfc5)
   g.box((x+X)/2,y+.2,h,X-x,.36,.19,0x75828c)
  }
 }
}

// Les bandes bleues du Technocampus s'arrêtent à la traverse blanche.
// Le retrait de la façade nord et l'élargissement de la façade sud
// suivent les trois décrochements de l’emprise 21320518.
export function technocampus(g){
 const r=[[-30.5,-43],[19.4,-43],[19.4,-29],[23,-29],[26,-26],[26,-5],[29,-5],
  [32,-2],[32,19],[36,19],[39,23],[39,38],[-30.5,38]]
 toiture(g,21320518,r,5.6,0xe3e6e2)
 for(let i=0;i<9;i++){
  const x=-30.5+i*6.25,X=x+6.25,y=i<8?-43:-25,d=37.95,h=5.63,H=6.43
  g.quad(0xacc5da,[x,y,h],[x+5.33,y,H],[x+5.33,d,H],[x,d,h])
  g.quad(0x536982,[x+5.33,y,H],[X,y,h],[X,d,h],[x+5.33,d,H])
  for(const b of [y,d])g.z.tri(g.p(x,b,h),g.p(x+5.33,b,H),g.p(X,b,h),0x6a829b)
  if(g.detail)for(let t=y+7;t<d;t+=7.5)g.bar([x,t,h],[x+5.33,t,H],.052,0x748e9c,4)
 }
 toiture(g,3742162,[[-30.5,38],[39,38],[39,58.4],[-30.5,58.4]],10.3,0xedece5)
 g.box(3.9,38,10.32,69.5,.47,.24,0x758592)
 if(g.detail)for(let j=1;j<10;j++)g.box(-30.5+j*6.86,48.2,10.32,.17,20.2,.085,0xc8cdce)
}

function panneaux(c){
 // Fiche 180. Deux groupes de quatre champs séparés par une allée.
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){
  const u=-106+113*i,v=-103+49*j
  for(let m=0;m<4;m++)for(let t=0;t<10;t++){
   const x=u+9.92*t,y=v+10*m
   c.fillStyle='#404957';c.fillRect(x,y,9.12,8.7)
   c.fillStyle='#c9d0ce'
   if((m+t)%2===0)c.fillRect(x+4,y+.1,1.36,3.8)
   c.fillRect(x,y+4.18,9.12,.32)
  }
 }
}
function valeo(c){
 c.fillStyle='#5a606e'
 c.fillRect(22,-55,45,161);c.fillRect(-21,-1,20,45)
 c.fillStyle='#969fa7'
 for(let i=-108;i<128;i+=10)c.fillRect(-75,i,144,.88)
 c.fillStyle='#d5dbe0'
 for(let i=-50;i<103;i+=9)for(let j=27;j<65;j+=9)c.fillRect(j,i,2,2)
}
function scania(c){
 c.fillStyle='#d6d7d4'
 for(let i=-140;i<190;i+=17.8)c.fillRect(-80,i,192,.41)
 c.fillStyle='#a2afbb'
 for(let i=-100;i<146;i+=6.2)for(let j=-63;j<100;j+=20)c.fillRect(j,i,.88,1.53)
}
function espace(c){
 // Couverture orange sur le mail rectiligne et son retour courbe.
 c.fillStyle='#d4dae0'
 for(let i=-96;i<18;i+=9)for(let j=-130;j<80;j+=12){
  c.fillRect(j,i,2.1,2.5)
  if(i<-10)c.fillRect(j+3.1,i,2.1,2.5)
 }
 c.fillStyle='#f0eee9';c.fillRect(77,-99,77,97)
 c.fillStyle='#d17c57';c.fillRect(-67,9,180,11);c.fillRect(-67,51,54,23)
 c.beginPath();c.moveTo(-5,54);c.bezierCurveTo(25,54,64,42,110,7)
 c.lineWidth=7.6;c.strokeStyle='#c8704b';c.stroke()
 c.fillStyle='#e7e2d9';c.fillRect(-34,-26,113,3)
}
export function eau(g){
 // AquaVita. Les trois ailes longent le bassin extérieur. La coursive
 // et les tubes de sports-eau.js sont conservés.
 const {box,detail}=g
 const contour=[[19,61],[13.7,15],[13.7,-19],[-50,-18.6],[-50,-23.5],[19.5,-24.1],
  [19.5,-37.4],[-18.7,-47.1],[-6.6,-52.4],[31.6,-42.7],[31.8,-35.8],[62.1,-28.3],[62.5,61]]
 toiture(g,3786220,contour,8.8,0x825c50,c=>{
  c.fillStyle='#b8baba';c.fillRect(-51,-56,68,124)
  c.fillStyle='#e8dfd1'
  for(const y of [-35,6,40,59])c.fillRect(12,y,52,1.32)
  c.fillRect(41,-44,1.4,110);c.fillRect(12,-42,2,120)
 })
 for(const [x,y,a,l]of [[62.45,16.3,1.566,89],[13.59,-2,1.57,34],[-18.1,-18.65,-.01,63.8],[40.8,61.2,.005,43.5]]){
  box(x,y,.23,l,.42,3.45,0x48757e,a)
  box(x,y,3.68,l,.48,5.15,0xe0e2dd,a)
  box(x,y,5.33,l*.42,.55,.88,0x879697,a)
  if(detail)for(let u=-l*.5;u<l*.5;u+=2.6)box(x+u*Math.cos(a),y+u*Math.sin(a),.18,.089,.51,8.59,0xc0caca,a)
 }
 box(28.7,22.96,8.8,24,30,.46,0x744c43)
 // Joints de dilatation clairs et baies de toiture visibles dans le
 // décrochement de la halle orientale, le long de la façade d'accès.
 for(const y of [6,40,59])box(41.2,y+.68,8.81,41.4,1.32,.19,0xd8d4c8)
 box(41.69,9.83,8.81,1.38,99.9,.18,0xd8d4c8)
 if(detail)for(const y of [16.4,24.7,33.2]){
  box(54.2,y,8.8,9.4,2.47,.24,0x5c6978)
  for(const x of [51,54.2,57.4])box(x,y,9.04,2.98,2.27,.14,0xa2bdc7)
 }
 if(detail)for(let j=0;j<13;j++)box(17.2+j*1.89,22.9,9.26,.084,29.9,.047,0x9b7362)
}
// Les profils sous le mètre restituent une lecture en perspective des
// champs apparents sur l'orthophoto. Pentes et épaisseurs indicatives.
// Au loin le motif peint suffit, aucune géométrie par module.
function champs(g,h){
 for(let i=0;i<2;i++)for(let j=0;j<4;j++)for(let m=0;m<4;m++){
  const u=-106+113*i,y=-103+49*j+m*10
  // Les deux rives tiennent à l'intérieur du pan rectangulaire principal.
  for(let t=0;t<10;t++){
   const x=u+9.92*t,X=x+9.12
   const haut=h+.34,bas=h+.13
   g.quad(0x465565,[x,y,haut],[X,y,haut],[X,y+8.7,bas],[x,y+8.7,bas])
   g.quad(0x727d86,[x,y,h],[X,y,h],[X,y,haut],[x,y,haut])
   if((m+t)%2===0)g.box(x+4.68,y+1.98,h,1.36,3.8,.43,0xc3cbc9)
  }
  g.box(u+49.26,y+4.35,h+.26,98.46,.103,.057,0xa0a7ac)
 }
}
function shedsValeo(g,h){
 // Champs interrompus par la trame des baies hautes. Le toit reste opaque
 // entre les travées. Ne pas extrapoler une fonction photovoltaïque.
 for(let i=-105;i<=96;i+=10){
  g.box(2.4,i,h,118,.38,.21,0x8996a1)
  g.box(2.4,i+.36,h,118,.33,.15,0xc7cfd8)
 }
 for(let y=-50;y<97;y+=9)for(let x=27;x<=59;x+=9){
  g.box(x+1,y+1,h,2.13,2.13,.24,0x91a1ac)
  g.box(x+1,y+1,h+.24,1.91,1.91,.16,0xd5dfe7)
 }
}
function mail(g,h){
 // Espace Anjou. La ligne courbe rejoint la bande droite avant le
 // parvis oriental. Éviter la superposition des deux pans.
 const k=0xc8704b
 g.box(23,14.5,h,180,11,.72,k)
 g.box(-40,62.5,h,54,23,.71,0xcc7655)
 g.box(-8.5,54,h,9,7.63,.65,k)
 const q=(t,r,z)=>{
  const u=1-t,x=-5*u**3+75*t*u*u+192*t*t*u+110*t**3
  const y=54*u**3+162*t*u*u+126*t*t*u+7*t**3
  const a=Math.atan2(-24*t*u-35*t*t,30*u*u+78*t*u+46*t*t)
  return [x-r*Math.sin(a),y+r*Math.cos(a),h+z]
 }
 for(let i=0;i<30;i++){
  const a=i/30*.932,b=(i+1)/30*.932
  g.quad(k,q(a,-3.8,.65),q(a,3.8,.65),q(b,3.8,.65),q(b,-3.8,.65))
  for(const s of [-3.8,3.8])g.quad(0xa75e3f,q(a,s,0),q(a,s,.65),q(b,s,.65),q(b,s,0))
  if(g.detail===2)g.bar(q(a,-3.8,.68),q(a,3.8,.68),.039,0xad6242,4)
 }
 if(g.detail===2)for(let i=-66;i<112;i+=4)g.box(i,14.5,h+.72,.068,10.94,.04,0xa65d41)
}
export function usine(g,id,f,a){
 if(!f)return false
 const [x,y]=g.p(0,0),ca=Math.cos(a),sa=Math.sin(a)
 const r=f.lines[0].map(t=>[ca*(t.x-x)+sa*(t.y-y),ca*(t.y-y)-sa*(t.x-x)])
 if(r.length<4||f.lines.length!==1)return false
 r.pop()
 const choix={
  17961634:[0xeeeae3,panneaux],
  44933814:[0xeeeee8,valeo],
  44932910:[0xe6e5e2,scania],
  44290764:[0x59535a,espace]
 }
 const [k,peindre]=choix[id]
 const h=f.p.h
 toiture(g,id,r,h,k,peindre)
 if(id===44290764&&g.detail)mail(g,h)
 if(id===17961634&&g.detail===2)champs(g,h)
 if(id===44933814&&g.detail===2)shedsValeo(g,h)
}
// Bordure ajourée, extérieure aux retraits techniques des halles de l’Atoll.
// Laisser les passages ouverts aux deux extrémités.
export function atoll(g){
 const n=g.detail===2?120:g.detail?72:42,a=-.954,b=.969
 const point=(i,r,h)=>[-110+r*Math.cos(a+(b-a)*i/n),r*Math.sin(a+(b-a)*i/n),h]
 for(let j=0;j<n;j++){
  const A=(r,h)=>point(j,r,h),B=(r,h)=>point(j+1,r,h)
  g.quad(0xe4e5e1,A(192,10.8),B(192,10.8),B(190,12.42),A(190,12.42))
  g.quad(0xf4f1e9,A(190,12.42),B(190,12.42),B(186.2,12.42),A(186.2,12.42))
  g.quad(0x76828d,A(192,2.5),B(192,2.5),B(192,10.8),A(192,10.8))
  g.bar(A(192,2.48),B(192,2.48),.17,0xeee6db,4)
  if(g.detail){
   // La résille revient sous le bandeau. Les diagonales restent lisibles
   // à faible incidence sur la façade, sans nouvelle peau opaque.
   g.quad(0xabb1ac,A(192,2.5),B(192,2.5),B(189,2.78),A(189,2.78))
   g.bar(A(192.21,10.75),B(192.21,10.75),.095,0xf6f2e7,4)
   if(g.detail===2){
    g.bar(A(192.24,2.55),B(192.24,6.6),.065,0xe7e6e2,4)
    g.bar(A(192.24,10.7),B(192.24,6.6),.065,0xe7e6e2,4)
    g.bar(A(192.22,6.6),B(192.22,6.6),.058,0xdfded6,4)
   }
   g.bar(A(192.2,2.5),B(192.2,10.74),.116,0xeeeae3,4)
   g.bar(B(192.2,2.5),A(192.2,10.74),.094,0xdad7d0,4)
  }
  if(j%3===0)g.bar(A(191,-1),A(191,11.44),.27,0xd1d2cd,6)
 }
}
