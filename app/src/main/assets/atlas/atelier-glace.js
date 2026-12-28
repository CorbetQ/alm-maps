// IceParc et les Kalouguine. Coordonnées locales en mètres. Relevés et méthode dans
// docs/saint-aubin/glace.md. Une seule géométrie indépendante des deux caméras.
import {color} from './formes.js'

export const idsGlace=[17961197,21066817,21320591,44299079,21320685,21320686]
const pi=Math.PI,cos=Math.cos,sin=Math.sin
const blanc=0xe8ecf1,gris=0xb3bdc9
function arc(x,y,r,a,b,n=7){
 return Array.from({length:n+1},(_,i)=>[x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n)])
}
function iceParc(z){
 const angle=.56566865,u=cos(angle),v=sin(angle),h=z.level(460,-1124)
 // x le long de la façade du tram, y vers le fond du bâtiment.
 const P=(x,y,b)=>[395.797+x*u+y*v,-1094.288+x*v-y*u,h+b]
 const Q=(a,b,c,d,k)=>z.quad(P(...a),P(...b),P(...c),P(...d),k)
 const box=(x,y,b,w,d,H,k)=>z.box(...P(x,y,b),w,d,H,k,angle)
 const fin=!z.aerial||z.m.s>=2.1,proche=!z.aerial||z.m.s>=4
 const dalle=(contour,b,H,k,t,bas=false)=>{
  const top=([x,y])=>P(x,y,typeof H==='number'?H:H(x))
  const centre=contour.reduce(([x,y],[a,b])=>[x+a/contour.length,y+b/contour.length],[0,0])
  const M=top(centre),B=P(...centre,b)
  for(let i=0;i<contour.length;i++){
   const a=contour[i],c=contour[(i+1)%contour.length]
   const p=P(...a,b),q=P(...c,b),r=top(c),s=top(a)
   const dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy)
   if(l<.001)continue
   const lumière=.925+.105*(dx-.68*dy)/l
   z.quad(p,q,r,s,color(k,lumière))
   z.tri(M,r,s,t)
   if(bas)z.tri(B,q,p,0x8996a5)
  }
 }
 // Rubans extérieurs en porte-à-faux. La face arrière est visible depuis le parvis.
 function ruban(points,epaisseur,largeur,ouest=false){
  const pt=(x,y,b)=>ouest?P(y,x,b):P(x,y,b)
  for(let i=1;i<points.length;i++){
   const [x,a]=points[i-1],[X,A]=points[i],w=largeur
   const p=pt(x,0,a),q=pt(X,0,A),r=pt(X,0,A+epaisseur),s=pt(x,0,a+epaisseur)
   const P1=pt(x,w,a),Q1=pt(X,w,A),R1=pt(X,w,A+epaisseur),S1=pt(x,w,a+epaisseur)
   z.quad(p,q,r,s,ouest?0xd4dae5:0xf3f6f9)
   z.quad(P1,Q1,R1,S1,gris);z.quad(p,q,Q1,P1,0x919ead);z.quad(s,r,R1,S1,blanc)
   if(fin)z.quad(pt(x,-.01,a+1),pt(X,-.01,A+1),pt(X,-.01,A+1.035),pt(x,-.01,a+1.035),gris)
  }
 }
 const coque=[[0,0],...arc(72.5,3.2,3.2,-pi/2,0),...arc(70,120.8,5.1,0,1.3),
  [56,130.7],[29,130.7],[27.5,130.2],[26,129.1],[24.1,125.1],[2.9,84.3],[1.4,81.4],[.3,76.7],[-.5,69.3]]
 const base=[[5,35],[5,4.4],[55,4.4],...arc(55,3.55,.85,pi/2,0),[55.85,3.2],[56,2.1],[56.9,1.3],[58,.95],
  ...arc(72.1,4,3.05,-pi/2,0),[75.1,38],...coque.slice(9),[0,35]]
 z.footprint?.(base.map(([x,y])=>P(x,y,0)))
 dalle(base,-2.4,4.05,0xc3cbd2,gris)
 const etage=[[5,35],[5,4.5],...arc(69,8.5,4,-pi/2,0),[73,35],[75.2,35],...coque.slice(9),[0,35]]
 dalle(etage,4.04,11.02,0xc7d1dc,gris,true)
 dalle(coque,10.96,12.95,blanc,0x949eac,true)
 // Un acrotère fin suit le même contour que la dalle basse.
 function rive(contour,H,b){
  for(let i=0;i<contour.length;i++){
   const a=contour[i],c=contour[(i+1)%contour.length],p=H(a[0]),q=H(c[0])
   Q([...a,p],[...c,q],[...c,q+b],[...a,p+b],0xf6f7fa)
   if(fin){
    const l=Math.hypot(c[0]-a[0],c[1]-a[1])
    if(l<.001)continue
    const dx=(a[1]-c[1])*.27/l,dy=(c[0]-a[0])*.27/l
    Q([...a,p+b],[...c,q+b],[c[0]+dx,c[1]+dy,q+b],[a[0]+dx,a[1]+dy,p+b],blanc)
   }
  }
 }
 rive(coque,()=>12.95,.49)
 const pente=x=>18.56-.0368*x
 const arene=[...arc(14,36.8,4.8,pi,1.5*pi),...arc(67.4,36.8,4.8,-pi/2,0),[72.2,120.7],
  [72,122.4],[71.4,123.5],[70,124.4],[64,126],[61.5,126.3],[30,126.3],[28,126],[26.5,125],[25.5,123.6],[9.2,92]]
 dalle(arene,12.91,pente,0xd4dce6,0xc1ccda)
 rive(arene,pente,.38)
 if(fin)for(let y=46;y<123;y+=2.2){
  const l=Math.max(9.25,9.25+(y-92)*.516),r=71.96
  Q([l,y,pente(l)+.014],[r,y,pente(r)+.014],[r,y+.07,pente(r)+.014],[l,y+.07,pente(l)+.014],0xb3c1d0)
 }
 // Treillis ajouré en rive sud de la grande salle, 5 champs photovoltaïques sur le hall.
 const toit=(x,X,y,Y,c,k)=>Q([x,y,pente(x)+k],[X,y,pente(X)+k],[X,Y,pente(X)+k],[x,Y,pente(x)+k],c)
 toit(10.3,60,34,43.8,0x8298ab,.04)
 for(let x=1;x<60;x+=fin?1.32:2.6)for(let d=0;d<2;d++){
  const a=Math.max(10.3,x),b=Math.min(x+9.8,60),f=t=>d?34+t-x:43.8-t+x
  if(b-a>.3)Q([a,f(a),pente(a)+.11],[b,f(b),pente(b)+.11],[b,f(b)+.24,pente(b)+.11],[a,f(a)+.24,pente(a)+.11],0xf5f8fc)
 }
 for(const [x,X,y,Y]of [[11,30,16,30],[31,51,14,28.5],[52,72,14,28.5],[14,40.5,2.5,12.7],[45.5,71.8,2.5,12.7]]){
  box((x+X)/2,(y+Y)/2,12.98,X-x,Y-y,.19,0x2d4056)
  const ligne=(l,r,b,t)=>Q([l,b,13.19],[r,b,13.19],[r,t,13.19],[l,t,13.19],0x75889e)
  for(let b=y;b<Y-.4;b+=1.55)ligne(x,X,b,b+.14)
  if(fin)for(let a=x;a<X;a+=1.04)ligne(a,a+.052,y,Y)
 }
 for(const [x,y]of [[42.5,10],[42.5,5],[11,12],[12,7],[64,5]])box(x,y,13,1.65,1.6,.64,blanc)
 // Façade vitrée en retrait et boutique arrondie.
 function vitrage(A,B,b,t,n){
  const [x,y]=A,dx=(B[0]-x)/n,dy=(B[1]-y)/n
  const p=(j,h)=>P(x+j*dx,y+j*dy,h)
  for(let i=0;i<n;i++){
   const k=[0x3e5a71,0x48677d,0x466176,0x38536b,0x456479][i%5]
   z.quad(p(i,b),p(i+1,b),p(i+1,t),p(i,t),k)
   if(fin){
    z.quad(p(i,b),p(i+.044,b),p(i+.044,t),p(i,t),0x1e3445)
    z.quad(p(i,t-.84),p(i+1,t-.84),p(i+1,t-.77),p(i,t-.77),0x243b51)
    z.tri(p(i+.06,t-.03),p(i+.88,t-.03),p(i+.06,t-.74),0x60839b)
   }
  }
 }
 vitrage([5,4.34],[55,4.34],.12,3.93,34)
 vitrage([5,4.43],[49,4.43],6.1,9.23,29);vitrage([52,4.43],[69,4.43],6.1,9.23,11)
 vitrage([4.94,34],[4.94,4.42],6,8.42,19)
 vitrage([4.94,13],[4.94,4.42],.03,3.94,6)
 vitrage([4.94,34.9],[4.94,23.5],.4,3.35,8)
 // Grille ouest, bandeau ajouré et portail derrière les arceaux à vélos.
 box(4.91,17.92,-.27,.18,7.23,3.71,0x263244)
 box(4.91,19.74,9.1,.18,30.44,1.85,0x576473)
 if(fin){
  for(let i=0;i<32;i++)box(4.75,14.4+i*.226,-.15,.095,.044,3.56,0x949eac)
  for(let i=0;i<23;i++)box(4.75,4.75+i*1.35,9.1,.09,.06,1.9,0x808d9b)
 }
 // Les joints et ouïes du bardage se prolongent sur la courbe arrière.
 for(let i=9;i<coque.length-1;i++){
  const [x,y]=coque[i],[X,Y]=coque[i+1],l=Math.hypot(X-x,Y-y),u=(X-x)/l,v=(Y-y)/l
  const p=(j,b)=>P(x+j*u+v*.055,y+j*v-u*.055,b)
  for(let b=1.6;b<11;b+=1.55)z.quad(p(0,b),p(l,b),p(l,b+.039),p(0,b+.039),0x97a4b0)
  if(fin)for(let k=6;k<l;k+=6)z.quad(p(k,0),p(k+.04,0),p(k+.04,10.96),p(k,10.96),0x96a3b3)
 }
 for(let b=1.6;b<11;b+=1.55)Q([-.54,69,b],[-.095,35,b],[-.095,35,b+.038],[-.54,69,b+.038],0x9caab9)
 for(const y of [42,56,61,65,68]){
  const x=-(y-35)*.5/34
  box(x-.06,y,.12,.17,2.4,2.87,0x939fae)
  for(const a of [-.6,.6])box(x-.15,y+a,.2,.08,1.14,2.72,0xd3dce7)
  if(fin)for(let k=0;k<8;k++)box(x-.22,y,2.03+k*.081,.07,1.85,.04,0x738294)
 }
 vitrage([56.84,.85],[72.1,.85],.13,4,10)
 for(const [c,b,t]of [[arc(72.1,4,3.13,-pi/2,0),.13,4],[arc(69,8.5,4.08,-pi/2,0),6.1,9.23]]){
  for(let i=1;i<c.length;i++)vitrage(c[i-1],c[i],b,t,1)
  const [x,y]=c.at(-1);vitrage([x,y],[x,18],b,t,8)
 }
 // Le double chevron s'arrête au sol de part et d'autre du sas.
 ruban([[5,6.52],[16,6.52],[17,6.42],[18,6.05],[27.6,-.64],[31.7,-2.62]],2.42,4.52)
 ruban([[43,-2.55],[46,-.63],[56,3.98],[57,4.2],[58,4.27],[71.95,4.27]],2.06,4.5)
 // Enveloppe courbe de la boutique au sud-est et palier en saillie.
 dalle([[57,.14],...arc(71.8,3.9,3.8,-pi/2,0),[75.6,17],[72.65,17],[72.5,4.74],[57,4.74]],4.02,6.25,blanc,0xd3dce4,true)
 // Retour ouest triangulé, angle du pont et parc à vélos.
 ruban([[0,10.94],[4,6.1],[8.6,.38],[9.1,-.03],[9.7,-.24],[11,-.24],[11.8,-.04],
  [12.4,.4],[18.25,7.36],[19,7.86],[20,8],[42,8]],2.1,1.32,true)
 ruban([[0,10.94],[.56,10.74],[1.3,10.14],[4.92,6.55],[5.3,6.52]],2.1,1.3)
 // Porte d'accès au parc de stationnement et double grille de service.
 for(const x of [14.9,34.8,38.2,41.6]){
  const y=4.21
  box(x,y,.06,3.2,.16,2.52,0x243b51)
  for(const p of [-1.57,0,1.57])box(x+p,y-.11,.07,.095,.15,2.5,0xaab8c3)
  for(const b of [.09,1,2.49])box(x,y-.11,b,3.16,.11,.08,0xb6c4cf)
  if(fin)for(const p of [-.21,.21])box(x+p,y-.195,.97,.055,.05,.45,blanc)
 }
 for(const y of [98.6,103.3]){
  box(75.16,y,.02,.32,3.94,3.13,0x263344)
  if(fin)for(let k=-1.82;k<1.89;k+=.2)box(75.36,y+k,.05,.08,.048,3,gris)
  box(75.39,y,1.65,.085,3.96,.07,gris)
 }
 for(let y=42;y<=118;y+=8)box(75.27,y,3.35,.04,.055,7.65,0xafbbc7)
 for(let b=3.15;b<11;b+=1.55)box(75.23,74,b,.17,90,.045,0x9caab9)
 if(fin){
  for(let i=0;i<9;i++){
   const y=12+i*.87
   for(const x of [2,3])box(x,y,-.4,.075,.075,1.35,0x536675)
   box(2.5,y,.87,1.02,.08,.08,0x6a7e8d)
  }
  for(const [x,y,a,l]of [[4.8,26,-pi/2,17],[21.5,4.26,0,8],[64.2,.78,0,8]]){
   for(let j=0;j<l;j++){
    const dx=cos(a)*(j-l/2),dy=sin(a)*(j-l/2)
    box(x+dx,y+dy,.95,.25,.25,.065,0xe3e9ee)
   }
  }
  for(let x=4;x<72;x+=4)box(x,2,10.91,.26,.26,.055,0xffedc4)
 }
 function texte(s,x,y,b,w,d,side=false){
  const uv=z.page?.piece('glace-'+s,384,100,(c,W,H)=>{
   c.fillStyle=s==='IceParc'?'#eef2f6':'#263e50'
   c.fillRect(0,0,W,H)
   c.textAlign='center';c.textBaseline='middle'
   if(s==='IceParc'){
    c.fillStyle='#465873';c.font='bold 29px sans-serif';c.fillText('ANGERS',100,18,145)
    c.font='italic 900 78px sans-serif';c.fillText('ICEPARC',191,63,368)
   }else{
    c.fillStyle='#ffffff';c.font='bold 28px sans-serif';c.fillText(s,192,51,364)
   }
  })
  const p=(j,h)=>side?P(x,y-j*w,b+h):P(x+j*w,y,b+h)
  if(uv)z.quad(p(-.5,0),p(.5,0),p(.5,d),p(-.5,d),undefined,uv)
 }
 texte('IceParc',64.2,-.08,11,9.3,2.37)
 texte('IceParc',-.13,8,11,9.25,2.35,true)
 if(proche){
  texte('SÉANCES PUBLIQUES',35.52,4.1,2.7,4.45,1.08)
  texte('ÉVÉNEMENTS',40.75,4.1,2.7,4.17,1.08)
 }
}

// Restitution géométrique des gradins successifs à partir du MNS IGN.
// Par tour : id BD TOPO, centre, hauteur, rayons observés par niveau (dm).
const tours=[
[21320591,2658,-1993,17.2,[[152,152,120,135,122,152,100,152,152,152,135,152,152,152,122,152],[152,152,115,112,112,102,100,152,145,152,125,152,152,102,112,150],[152,152,112,90,92,102,100,120,145,122,118,152,152,95,98,150],[152,152,98,88,82,98,100,110,115,120,118,130,105,95,98,145],[152,152,92,88,82,90,95,90,75,58,52,60,45,72,98,140],[132,92,85,78,62,90,88,78,65,48,48,50,42,50,90,140]]],
[21320591,2681,-1989,14.2,[[152,152,130,152,152,115,112,125,152,152,152,152,95,125,92,115],[152,138,125,152,152,112,105,125,152,152,102,80,95,120,82,108],[145,128,122,135,152,112,105,118,152,152,90,80,95,88,82,90],[85,70,65,75,62,68,100,118,152,152,90,72,95,85,75,90],[45,60,58,65,52,58,78,118,152,152,75,72,85,80,75,42]]],
[21066817,2716,-1991,16.9,[[105,102,152,152,152,152,152,88,82,112,90,88,92,102,120,110],[95,95,140,152,152,148,122,88,82,92,88,88,92,92,115,100],[95,88,125,152,152,108,102,88,82,82,88,85,92,92,112,100],[95,80,78,152,152,102,80,78,82,82,78,85,92,90,108,90],[75,72,75,95,88,88,75,78,82,82,78,85,82,90,85,90],[65,72,68,90,88,80,75,78,72,75,58,78,82,80,80,80]]],
[21066817,2722,-1953,14.6,[[122,145,152,152,115,150,152,152,145,152,152,152,152,152,152,152],[122,135,152,122,105,138,150,152,135,152,140,152,152,138,152,118],[122,120,142,112,95,95,140,122,125,132,140,152,152,132,152,118],[112,118,60,58,55,95,112,102,105,118,118,130,152,125,130,108],[112,82,60,48,55,80,82,70,55,105,108,112,122,112,105,108]]],
[44299079,2629,-1945,22.5,[[135,152,152,152,152,152,152,152,142,135,142,152,152,152,150,140],[135,152,152,152,152,152,152,152,132,132,138,152,152,150,115,125],[135,152,152,148,148,140,152,120,122,128,138,150,112,100,105,122],[135,152,148,138,118,125,152,118,122,120,132,150,112,92,105,122],[125,152,145,135,108,95,130,118,122,120,128,142,112,92,105,120],[125,152,140,132,108,95,95,112,122,120,122,140,102,85,105,120],[125,150,132,132,108,85,88,112,122,120,115,118,102,85,95,120],[115,115,105,60,42,42,70,110,122,112,110,110,102,80,92,110]]],
[44299079,2610,-1909,15.3,[[140,130,125,142,152,152,152,152,152,148,152,152,152,152,152,140],[130,125,125,125,152,152,145,102,88,110,120,150,142,152,152,130],[120,122,122,112,108,128,118,102,88,110,115,140,122,135,152,130],[120,120,112,102,88,82,85,92,78,105,110,130,112,105,112,125],[110,115,112,102,88,75,42,42,78,100,110,130,112,102,108,108]]],
[21320685,2685,-1848,11.4,[[88,130,115,100,152,152,135,118,152,118,128,112,152,152,152,152],[78,125,115,92,152,152,135,118,120,112,122,110,142,152,105,92],[78,125,102,85,95,152,122,115,120,110,118,100,142,140,102,92],[78,122,102,70,75,140,100,110,110,110,110,100,132,132,95,92]]],
[21320685,2667,-1820,19.4,[[150,112,120,135,152,152,138,128,148,132,105,90,115,138,152,150],[140,110,115,125,135,138,132,115,108,128,105,82,105,115,152,140],[130,105,115,110,135,132,128,115,98,95,95,80,105,115,152,140],[110,100,105,110,125,128,120,115,98,85,95,80,105,112,125,138],[110,98,105,110,125,128,118,102,98,85,95,68,105,108,110,128],[110,98,88,80,125,125,115,102,98,85,90,68,105,108,100,125],[110,90,72,62,125,120,110,102,88,58,48,52,95,102,95,102]]],
[21320686,2628,-1825,14.5,[[138,125,110,130,152,142,152,138,110,115,112,105,148,152,125,125],[128,118,90,115,152,142,145,138,110,110,108,95,138,125,115,115],[128,108,82,115,152,132,108,105,110,110,105,95,138,120,112,115],[128,108,82,115,132,125,95,98,100,98,90,88,138,115,112,110],[118,98,75,105,132,118,88,95,100,92,65,88,108,92,108,105]]],
]
// Les retraits suivent la hauteur observée, puis la ligne des balcons
// s'épaissit localement. Les baies en retrait sont restituées par analogie.
function tour(z,x,y,h,coupes,j){
 const g=z.level(x,y),pas=h/coupes.length,proche=!z.aerial||z.m.s>2.65
 const fin=!z.aerial||z.m.s>1.3,detail=!z.aerial||z.m.s>4.5
 const n=fin?48:16,N=n/16
 const P=(i,r,b)=>{
  const a=i*2*pi/n
  return [x+cos(a)*r,y+sin(a)*r,g+b]
 }
 function anneau(k,r){
  const bas=k*pas,haut=bas+pas,dernier=k===coupes.length-1
  const centre=[x,y,g+haut],pied=[x,y,g+bas]
  const points=[]
  for(let i=0;i<n;i++){
   const a=Math.floor(i/N),t=(i%N)/N,d=t-.5
   // B-spline quadratique, un passage seulement pour préserver les retraits.
   const rayon=(r[(a+15)%16]*(1-t)**2+r[a]*(1+2*t-2*t*t)+r[(a+1)%16]*t*t)*.05
   const c=sin(i*8*pi/n+j+.54*k)+.49*cos(i*14*pi/n+2*k)
   const R=rayon+.39*c+.32*cos(i*12*pi/n+k),loge=.17+Math.max(0,c+.27)*1.47
   points.push([R,loge,.115*sin(i*10*pi/n+k+j)])
  }
  for(let i=0;i<n;i++){
   if(!i&&!k)z.footprint?.(points.map(([r,a],t)=>P(t,r-a,0)))
   const [r,a,q]=points[i],[s,b,w]=points[(i+1)%n]
   const U=(o,e)=>P(i,r+o,e),V=(o,e)=>P(i+1,s+o,e)
   const u=(o,e)=>U(o-a,e),v=(o,e)=>V(o-b,e)
   const l=.865+.155*sin((i+.5)*2*pi/n)+.072*cos((i+.5)*2*pi/n)
   const bande=(c,d,e,f,k)=>z.quad(c,d,e,f,color(k,l))
   // Dalle continue et sous-face plus chaude, terre cuite claire.
   const A=U(-.15,haut-.32+q),B=V(-.15,haut-.32+w),C=V(.17,haut+w),D=U(.17,haut+q)
   if(fin){
    // Nez de dalle arrondi et sous-face sombre en retrait.
    const S=U(.16,haut-.21+q),T=V(.16,haut-.21+w)
    bande(A,B,T,S,0xb5ab9a)
    bande(S,T,C,D,0xfffcf0)
   }else bande(A,B,C,D,0xf6f0dc)
   z.tri(centre,C,D,dernier?0xb9b7ac:0xc2bdb2)
   if(fin){
    z.tri([x,y,g+haut-.2],A,B,0xb7af99)
    bande(u(0,haut-.32+q),v(0,haut-.32+w),B,A,0xd7cfba)
   }
   const iv=U(0,bas),jv=V(0,bas)
   const hh=bas+pas*.32
   bande(u(0,bas-(k?.27:2.7)),v(0,bas-(k?.27:2.7)),v(0,haut+w),u(0,haut+q),a+b>1.6?0xb8ac99:0xf4eedc)
   if(fin&&k>0&&a>1.1&&i%5===0){
    // Piles laissées en avant du vitrage des terrasses.
    const E=U(-.24,bas-.11),F=U(-.24,haut-.18+q),G=U(-.5,haut-.18+q),J=U(-.5,bas-.11)
    const da=2*pi*i/n,off=(v,t)=>[v[0]-sin(da)*t,v[1]+cos(da)*t,v[2]]
    bande(off(E,-.18),off(E,.18),off(F,.16),off(F,-.16),0xf3eddb)
    bande(off(E,.18),off(J,.18),off(G,.16),off(F,.16),0xbab4a0)
    bande(off(E,-.18),off(J,-.18),off(G,-.16),off(F,-.16),0xc7c0ad)
   }
   if(a+b>1.36&&k>0){
    z.tri(pied,iv,jv,0xbeb9ac)
    const hautBalcon=hh+.11*(a+b-1)
    if((i+j+k)%5!==0||!proche){
     bande(iv,jv,V(-.05,hautBalcon+w),U(-.05,hautBalcon+q),0xf5eed8)
     if(proche)bande(U(-.05,hautBalcon+q),V(-.05,hautBalcon+w),V(-.21,hautBalcon+w+.04),U(-.21,hautBalcon+q+.04),0xfffaeb)
    }else{
     bande(U(0,hh),V(0,hh),V(0,hh+.065),U(0,hh+.065),0xebe7d9)
     for(let m=0;m<7;m++){
      const p=t=>[iv[0]+t*(jv[0]-iv[0]),iv[1]+t*(jv[1]-iv[1]),iv[2]]
      const A=p(m/7),B=p(m/7+.029)
      z.quad(A,B,[B[0],B[1],B[2]+hh-bas],[A[0],A[1],A[2]+hh-bas],0xcac8bd)
     }
    }
   }
   if(fin?(i+2*k+j)%3===1:(i+k+j)%2===0){
    const A=u(.045,bas),B=v(.045,bas)
    const fenetre=(t,T,h,H,k,d=.028)=>{
     const p=(s,v)=>[A[0]*(1-s)+B[0]*s+cos((i+s)*pi*2/n)*d,
      A[1]*(1-s)+B[1]*s+sin((i+s)*pi*2/n)*d,A[2]+v]
     bande(p(t,h),p(T,h),p(T,H),p(t,H),k)
    }
    const plancher=a+b>1.5?.15:.98
    const store=(j+5*k+2*i)%6===1
    fenetre(.102,.898,plancher,2.1,store?0xc0beb1:0x4d6376,0)
    if(proche){
     fenetre(.482,.518,plancher,2.12,0xfffcf3)
     fenetre(.102,.898,1.94,2.15,0x939fa1)
     fenetre(.102,.898,2.09,2.21,0xfdf7e9)
     fenetre(.06,.94,plancher-.085,plancher,0xede7d7)
    }
   }
   if(dernier){
    const terrasse=(i+2*j)%9<2
    const H=haut+(terrasse?.08:.72)
    bande(D,C,V(0,H+w),U(0,H+q),0xf9f3de)
    if(terrasse&&proche)bande(U(0,haut+.7),V(0,haut+.7),V(0,haut+.78),U(0,haut+.78),gris)
    if(detail)bande(U(0,H+q),V(0,H+w),V(-.22,H+w),U(-.22,H+q),0xfff9ef)
   }
  }
 }
 coupes.forEach((r,k)=>anneau(k,r))
 const a=[.17,.54,1.2,1.36,.44,.44,-1.05,-1.05,.44][j]
 // Les émergences de toiture se limitent aux parties centrales relevées.
 z.box(x,y,g+h-.14,3.8,2.1,j===4?2.77:.73,0xd9d5c9,a)
 if(fin)for(let k=-1;k<=1;k++)z.box(x+k*1.1,y-2.25,g+h-.15,.6,.51,.63,0xe9e5d8,a)
 const lien=(X,Y,b,d)=>{
  const dx=X-x,dy=Y-y
  z.box((X+x)/2,(y+Y)/2,g-1,Math.hypot(dx,dy)-7,d,b+1,0xd7d1be,Math.atan2(dy,dx))
 }
 if(j===4){
  lien(2610,-1909,2.6,13)
  // Portail bas de la rampe côté rue de l'Hôtellerie.
  const A=2611.7,B=-1931.5,H=z.level(A,B)
  const box=(s,t,b,w,d,l,k)=>z.box(A+s*cos(a)-t*sin(a),B+s*sin(a)+t*cos(a),H+b,w,d,l,k,a)
  box(2,0,-1.8,7.8,6.7,5.75,0xdad1bb)
  box(-1.96,0,-.8,.19,4.6,3.53,0x213040)
  for(let i=-10;i<=10;i++)box(-2.07,i*.21,-.85,.075,.05,3.52,0x71757c)
 }
 if(j===2)lien(2722,-1953,2.63,4.4)
 if(j===6)lien(2667,-1820,2.5,4.32)
}
// Pics du MNS recoupés avec les couronnes de la BD ORTHO. Le centre de la
// couronne est mesuré, l’emplacement exact du tronc sous celle-ci est estimé.
const arbres=[
 [2720,-1894,23],[2712,-1905,22.9],[2587,-1873,22.9],[2712,-1884,22.5],[2574,-1879,21.4],
 [2616,-1871,21.1],[2697,-1945,20.2],[2584,-1894,19.7],[2576,-1846,18.9],[2704,-1938,18.4],
 [2726,-1919,18.1],[2610,-1862,18.1],[2703,-1927,17.7],[2575,-1830,16.8],[2602,-1866,16.6],
 [2594,-1854,16.1],[2738,-1921,15.9],[2700,-1916,15.9],[2574,-1896,15.5],[2695,-1935,15.4],
 [2686,-1958,15.1],[2710,-1921,14.8],[2600,-1812,14.8],[2718,-1874,14.6],[2734,-1929,14.3],
 [2611,-1853,14.3],[2591,-1811,14.1],[2734,-1914,14.1],[2726,-1850,13.6],[2582,-1839,13.4],
 [2685,-1890,13.3],[2604,-1850,13.2],[2596,-1806,12.8],[2589,-1848,12.7],[2723,-1883,12],
 [2710,-1873,11.3],[2606,-1808,11.2],[2618,-1854,11],[2688,-1940,11],[2570,-1869,10.8]
]
function parc(z){
 if(z.aerial)z.code=0
 const sol=(x,y)=>z.z?z.z(x,y):z.level(x,y)
 const visible=(x,y)=>z.aerial?z.inView(x,y,15,28):z.close(x,y,(z.R||140)+12)
 if(z.m.layers?.trees!==false)arbres.forEach(([x,y,h],j)=>{
  if(!visible(x,y))return
  const n=z.aerial&&z.m.s<1.6?6:9,b=sol(x,y),r=h*.353
  const base=[0x679853,0x679f4b,0x78a45a,0x559556,0x60964b,0x7ca956][j%6]
  z.bar([x,y,b-.36],[x,y,b+h*.65],h*.017,0x836549,5,h*.007)
  const bas=[x,y,b+h*.25],sommet=[x,y,b+h]
  let prev
  for(let k=0;k<4;k++){
   const ring=[]
   for(let i=0;i<n;i++){
    const a=2*pi*(i+.33*(k%2))/n+.3*j
    const l=r*[.56,.95,1,.67][k]*(1+.105*sin(i*7.8+j+3*k))
    ring.push([x+l*cos(a),y+l*sin(a),b+h*([.32,.48,.72,.91][k]+.038*cos(i*5.2+k+j))])
   }
   for(let i=0;i<n;i++){
    const q=(i+1)%n,c=.13*sin(i*2*pi/n+.7*j)+.045*sin(i*.7+j*3)
    if(k)z.quad(prev[i],prev[q],ring[q],ring[i],color(base,.62+.15*k+c))
    else z.tri(ring[i],ring[q],bas,color(base,.61+c))
    if(k===3)z.tri(ring[i],ring[q],sommet,color(base,1.18+c))
   }
   prev=ring
  }
 })
 // Allées et poches de stationnement clairement identifiables, sans
 // inventer de passage à travers la pelouse centrale.
 const bande=(x,y,X,Y,w,k=0xbaafa2)=>{
  const l=Math.hypot(X-x,Y-y),n=Math.ceil(l/2.5),a=(y-Y)*w*.5/l,b=(X-x)*w*.5/l
  function P(i,s){
   const u=x+(X-x)*i/n+s*a,v=y+(Y-y)*i/n+s*b
   return [u,v,sol(u,v)+.105]
  }
  for(let i=0;i<n;i++)z.quad(P(i,-1),P(i,1),P(i+1,1),P(i+1,-1),k)
 }
 const grès=0xd9d2bc,parking=0x9ca1a6
 bande(2744,-1980,2712,-1850,1.62,grès)
 bande(2689,-2013,2676,-1999,2.4,grès)
 bande(2708,-2009,2700,-1994,2.3,grès)
 bande(2702,-1984,2688,-1962,2.1,grès)
 bande(2642,-1828,2656,-1822,8.5,grès)
 bande(2681,-1814,2701,-1808,3.8,parking)
 bande(2701,-1808,2708,-1832,5,parking)
 bande(2744,-1991,2739,-1972,6,parking)
 bande(2755,-1987,2750,-1970,5.5,parking)
 bande(2669,-2027,2686,-2016,5.4,parking)
 bande(2642,-1994,2637,-1985,2.25,grès)
 bande(2605,-1933,2616,-1928,5.8,parking)
 bande(2642,-1806,2646,-1817,2.7,grès)
}

export function glace(z,selection=false){
 const faits=[]
 if(z.m.layers?.buildings===false)return faits
 const prev=z.code
 const visible=(id,x,y,r)=> (selection||z.m.selected!==id)&&(z.aerial?z.inView(x,y,r,36):z.close(x,y,(z.R||140)+r))
 const noter=id=>{
  if(z.aerial)z.code=z.codes.get(id)||0
  faits.push(id)
 }
 try{
  if(visible(idsGlace[0],460,-1124,84)){
   noter(idsGlace[0])
   iceParc(z)
  }
  if(Math.abs(z.x-2660)<(z.aerial?z.range||Infinity:z.R||140)+180&&Math.abs(z.y+1913)<(z.aerial?z.range||Infinity:z.R||140)+180){
   for(let i=1;i<idsGlace.length;i++){
    const id=idsGlace[i]
    if(!tours.some(([bid,x,y])=>bid===id&&visible(id,x,y,26)))continue
    noter(id)
    tours.forEach(([bid,x,y,h,coupes],j)=>{if(bid===id)tour(z,x,y,h,coupes,j)})
   }
   parc(z)
  }
 }finally{if(z.aerial)z.code=prev}
 return faits
}
