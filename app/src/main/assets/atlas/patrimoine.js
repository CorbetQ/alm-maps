// Élévations illustrées. L’emprise et l’orientation sont celles des pans BD TOPO.
// Les proportions des moulures viennent des vues locales, sans relevé de détail.
import {color,clamp} from './formes.js'

const ivory=0xffefcf,stone=0xe6d2b2,ochre=0xb99f79,iron=0x485363,slate=0x44556a
export const remparts=new Set([44273380,44273379,44273385,44273381,44278306,44273378,44273359,44273364])

// La porte des Champs a de hauts parements calcaires. Les tours voisines et
// les courtines alternent schiste et tuffeau. Ne pas étirer les lits de pierre
// dans la pente des douves, même lorsque les deux sommets diffèrent.
export function courtine(z,id,A,B,a,b,length,light,dist){
 const gate=id===44273364
 const src=z.m.model.materials?.tiles
 const uv=z.page.piece(gate?'porte-champs':'appareil-angevin',192,576,(c,w,h)=>{
  const fill=(x,y,b,d,k)=>{c.fillStyle=k;c.fillRect(x,y,b,d)}
  for(let j=0;j<20;j++){
   const y=29*j,band=gate&&j>=5&&j<14
   fill(0,y,w,29,band?'#cfbd9d':'#645e59')
   const img=src?.[band?'calcaire':'schiste']
   if(img){c.save();c.globalAlpha=.44;c.drawImage(img,0,y,w,29);c.restore()}
   for(let line=0;line<4;line++){
    const t=y+line*7
    fill(0,t,w,.65,'#352f304d')
    for(let x=(line%2)*6;x<w;x+=12)fill(x,t,.72,7,'#34232836')
   }
   if(!band){
    fill(0,y+3,w,7,'#cab995');fill(0,y+4,w,1,'#e2d3bb')
    fill(0,y+10,w,1,'#41362a')
    for(let x=j%2*4;x<w;x+=11)fill(x,y+3,1,7,'#48382e55')
   }
  }
  for(const [x,y] of [[37,96],[128,178],[80,267],[156,342]]){
   fill(x-2,y-2,9,24,'#c7b698');fill(x,y,5,21,'#30323a');fill(x,y,2,21,'#1c2125')
  }
 })
 const k=color(uv?0xffffff:gate?0xc7b598:0x736b65,light)
 if(uv){
  // One texel grid per 10.7 × 32 m. V follows local altitude rather than
  // the depth of the foundation. The same scale applies to short facets.
  const [u,v,U,V]=uv,N=Math.max(1,Math.ceil(length/10.7))
  const top=Math.max(A[2],B[2]),span=Math.max(32,top-Math.min(a[2],b[2]))
  const T=p=>v+clamp((top-p[2])/span,0,1)*(V-v)
  const mix=(p,q,t)=>p.map((m,i)=>m+(q[i]-m)*t)
  const right=u+(U-u)*Math.min(1,length/(N*10.7))
  for(let i=0;i<N;i++){
   const L=mix(a,b,i/N),R=mix(a,b,(i+1)/N),r=mix(A,B,(i+1)/N),l=mix(A,B,i/N)
   z.tri(L,R,r,k,2,[u,T(L)],[right,T(R)],[right,T(r)])
   z.tri(r,l,L,k,2,[right,T(r)],[u,T(l)],[u,T(L)])
  }
 }else z.quad(a,b,B,A,k)
 if(dist>112||length<.22)return
 const angle=Math.atan2(B[1]-A[1],B[0]-A[0])
 const steps=Math.max(1,Math.round(length/2.5))
 for(let i=0;i<steps;i++){
  const t=(i+.5)/steps,b=length/steps
  const x=A[0]+(B[0]-A[0])*t,y=A[1]+(B[1]-A[1])*t,H=A[2]+(B[2]-A[2])*t
  z.box(x,y,H-.27,b+.08,.89,.41,0x897c68,angle)
  z.box(x,y,H+.12,b+.08,.91,.095,0xcab993,angle)
  if(gate||b<1.6)continue
  z.box(x,y,H+.2,Math.min(b*.44,1.08),.8,.4,0x74685b,angle)
  z.box(x,y,H+.58,Math.min(b*.47,1.16),.86,.11,0xcab698,angle)
 }
}

// Jardin et château de Pignerolle, photo Eusebius. Quatre colonnes sur un
// unique perron de pierre. L'image de référence masque les deux topiaires.
export function pignerolle({box,bar,line,W}){
 const w=10.14
 for(let i=0;i<11;i++){
  const h=i*.154,depth=5.71-i*.351
  box(0,depth/2,h-.27,w+.36-i*.045,depth,.43,0xc9b596)
  box(0,depth,h+.126,w+.38-i*.045,.095,.044,0xf5dfb9)
 }
 for(const x of [-4.3,-1.43,1.43,4.3]){
  box(x,1.1,1.68,1.02,1.02,.29,stone)
  bar(x,1.1,1.93,2.13,.49,ivory,.43)
  bar(x,1.1,2.12,10.68,.37,stone,.301,16)
  bar(x,1.1,10.63,10.93,.36,ochre,.49)
  box(x,1.1,10.91,1,1,.21,ivory)
  for(const i of [-1,1])line(x+i*.35,1.46,10.8,x+i*.35,1.58,10.8,.108,stone)
 }
 box(0,.84,11.1,w,1.93,1.01,stone)
 for(const [y,b,d,width,col]of [[11.19,.13,2.08,w,ivory],[11.74,.17,2.24,w+.13,ochre],[12.06,.28,2.41,w+.34,ivory]])box(0,.87,y,width,d,b,col)
 box(0,.04,12.33,W+.33,.7,.27,stone)
 box(0,-8.58,12.11,W-.76,16.33,.51,0x596675)
 for(const i of [-1,1]){
  box(i*(W/2-.28),.04,.02,.37,.45,12.31,stone)
  const x=i*8.75
  box(x,.66,-.3,1.88,1.38,1.1,0x806b55)
  box(x,.66,.68,2,1.5,.18,0xbda280)
  bar(x,.66,.85,3.8,.096,0x76513a)
  for(let j=0;j<4;j++){
   const h=1.02+j*.88,r=1.19-.19*j
   bar(x,.74,h-.24,h+.24,r*.72,0x42633d,r,10)
   bar(x,.74,h+.24,h+.65,r,0x688244,r*.55,10)
  }
 }
 for(const [x,y,b]of [[0,1.82,10.32],[-8.81,.1,7.17],[8.81,.1,7.17]]){
  const count=Math.ceil(b/.28)
  box(x,y,12.52,b,.49,.21,0xc6b08c)
  for(let i=0;i<=count;i++){
   const d=x-b*.5+b*i/count
   if(i%8===0||i===count)box(d,y,12.69,.29,.39,.69,stone)
   else bar(d,y,12.69,13.3,.078,stone,.052,6)
  }
  box(x,y,13.27,b+.22,.47,.12,ivory)
 }
}

// Tour médiane et flèches ajourées de Saint-Maurice. Élévations illustrées
// d’après le cliché du portail ouest, adaptées aux deux empreintes du modèle.
export function couronnement({box,bar,line,arch}){
 for(const x of [-9,9]){
  for(const h of [29.37,30,37.9,38.67])box(x,-3.39,h,7.92,8.48,.23,h<31?stone:ivory)
  for(const i of [-1,1])for(const offset of [1,3.13]){
   const u=x+i*offset
   box(u,.7,30,.31,.52,8.29,stone)
   box(u,.75,37.07,.5,.5,.26,ivory)
  }
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,X=r=>x+r*Math.cos(a),Y=r=>-3.3+r*Math.sin(a)
   line(X(4.29),Y(4.29),39.89,x,-3.3,63.09,.135,ivory)
   line(X(4.28),Y(4.28),40.2,X(2.86),Y(2.86),48.29,.34,stone)
   bar(X(3.8),Y(3.8),39.83,45,.49,stone,.22,6)
   bar(X(3.8),Y(3.8),45,47.02,.38,ochre,.05,6)
  }
  for(let i=1;i<=5;i++){
   const h=39.9+i*3.59,r=4.14*(63.25-h)/23.3
   bar(x,-3.3,h,h+.13,r+.15,ochre,r+.12,8)
  }
  for(let j=0;j<2;j++){
   const h=11.9+j*8
   box(x,.63,h-3.02,2.88,.17,3.32,0xad9777)
   for(let t of [-1,1]){
    box(x+.65*t,.74,h-2.95,.66,.13,3.2,0x4c4945)
    arch(x+.65*t,.86,h+.2,.48,.116,ivory)
    box(x+1.12*t,.8,h-3.06,.15,.19,3.34,ivory)
   }
   box(x,.89,h-3.23,3.42,.37,.21,ivory)
  }
 }
 box(0,-3.08,30.23,8.63,7.35,1.34,stone)
 for(const i of [-1,1])for(const n of [1,2,3])box(i*n,.83,30.39,.37,.14,.56,iron)
 box(0,-3.08,31.42,8.98,7.71,.27,ivory)
 // Octagonal lantern and projecting cornices. The small crown clears the nave.
 for(const [h,H,r,t,k]of [[31.67,36.03,3.91,3.91,stone],[36,36.37,4.16,4.16,ivory],
  [36.35,38.8,4.04,1.86,slate],[38.76,41.02,1.79,1.76,stone],
  [41,41.24,2.03,2.03,ivory],[41.24,42.7,2.04,.14,slate],[42.68,43.56,.075,.075,ochre]])bar(0,-3.16,h,H,r,k,t,8)
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/4,u=Math.cos(a),v=Math.sin(a)
  for(const [r,h,w,t]of [[3.63,32.04,1.34,3.29],[1.66,39.14,.69,1.68]]){
   const H=h+t-w*.5
   line(u*r,v*r-3.16,h,u*r,v*r-3.16,H,w*.43,0x555149,8)
   line(u*r,v*r-3.16,H,u*r,v*r-3.16,H+w*.44,w*.43,0x69604e,6)
  }
 }
 box(0,.7,35.87,8.13,.5,.31,ivory)
}

// Les pignons montent jusqu’au faîtage. Plaquer une seule image sur un
// trapèze rendait les fenêtres obliques et comprimait le pan de bois.
export function pignon(z,q,{P,box,line,W}){
 const adam=q.id==='maison-adam',david=q.id==='galerie-david'
 const image=z.m.model.materials?.tiles['site-'+q.id]
 const g=adam?.43:david?.77:.81,b=-.26,A=W*.5
 const eave=adam?14.23:david?12.17:13.12,H=adam?21.19:david?19.1:24.83
 const material=adam?0xe2cab0:0xdfcfaf
 const uv=image&&z.page.piece('pignon-'+q.id,image.width,image.height,(c,w,h)=>{
  c.fillStyle=adam?'#d9c5a4':'#e2d0b1';c.fillRect(0,0,w,h)
  c.globalAlpha=.94;c.drawImage(image,0,0,w,h)
 })
 const foot=(x,h)=>P(x,g,h)
 const l=foot(-A,eave),r=foot(A,eave),tip=foot(0,H)
 if(uv){
  const [u,v,U,V]=uv,t=V-(V-v)*(eave-b)/(H-b)
  z.quad(foot(-A,b),foot(A,b),r,l,undefined,[u,t,U,V])
  z.tri(l,r,tip,undefined,2,[u,t],[U,t],[(u+U)/2,v])
 }else{
  z.quad(foot(-A,b),foot(A,b),r,l,material)
  z.tri(l,r,tip,material)
 }
 for(const i of [-1,1]){
  const side=P(i*A,-.4,eave)
  z.quad(foot(i*A,b),P(i*A,-.4,b),side,foot(i*A,eave),material)
  z.quad(foot(i*A,eave),side,P(0,-.4,H),tip,slate)
  line(0,g+.05,H,i*A,g+.05,eave,.125,adam?0x563526:stone)
 }
 if(!adam)return
 for(const h of [2.28,6.17,9.69,12.79]){
  box(0,g+.05,h,W,.31,.16,0x684433)
  for(let i=-3;i<=3;i++)line(i,g,h-.48,i,g+.18,h,.069,0x805038,5)
 }
 for(const i of [-1,0,1]){
  const x=i*(A-.12)
  box(x,g+.048,0,.17,.22,i?eave:H-.08,0x5d4031)
  for(const h of [2.22,6.11,9.63,12.73]){
   box(x,g+.13,h-.32,.23,.27,.25,0x8c6448)
   box(x,g+.13,h-.08,.31,.34,.1,0x4c3527)
  }
 }
}

// Pavillon de l’entrée double du Plessis-Bourré, au droit des deux axes OSM
// de pont-levis (1395766816, 1521337549). Couverture et mâchicoulis stylisés.
export function plessis(z,{box,line,arch,P},sol){
 const mid=-6.22,b=(z.m.layers.relief?30.39-z.m.model.get(802.9,-14619.8):.45)
 box(mid,2,b-2,7.53,4.7,11.36,0xe6d6b7)
 box(mid,2.1,9.21,8.35,5.47,1.56,stone)
 for(let i=-6;i<=6;i++){
  const x=mid+.62*i
  box(x,4.48,8.51,.27,.87,1.05,0xc0ad8e)
  box(x,4.79,9.28,.45,.32,.19,ivory)
  if(i%3===0)box(x,4.85,9.78,.14,.08,.54,0x354757)
 }
 const pts=[P(mid-4.39,-.9,10.72),P(mid+4.39,-.9,10.72),P(mid+4.39,5.11,10.72),P(mid-4.39,5.11,10.72)]
 for(let i=0;i<4;i++)z.tri(pts[i],pts[(i+1)%4],P(mid,1.88,16.76),[0x47546c,0x536179,0x475578,0x374460][i])
 for(const [x,r]of [[-5,1.47],[-7.48,.67]]){
  const h=b+(r>1?2.45:1.75)
  box(x,4.37,b-.14,2*r,.11,h-b+.2,0x3c3028)
  for(let i=0;i<12;i++){
   const arc=n=>P(x+r*Math.cos(n*Math.PI/12),4.43,h+r*Math.sin(n*Math.PI/12))
   z.tri(P(x,4.43,h),arc(i),arc(i+1),0x3c3028)
  }
  arch(x,4.48,h,r+.1,.134,ivory)
  for(let i of [-1,1]){
   box(x+i*(r+.09),4.44,b-.14,.22,.21,h-b+.18,ivory)
   if(r>1)box(x+i*1.52,4.39,h+1.66,.19,.15,3.55,0x313947)
  }
  box(x,4.56,b-.23,r*2+.09,.48,.23,0xa08c71)
 }
}

// La galerie de Saint-Jean est un objet distinct du grand pignon. Le retour
// laser du mur voisin dessinait de grandes pointes sur ce toit de faible pente.
export function galerie(z,{P,box,arch,bar,line,W}){
 const left=-W*.5,step=W/11
 box(0,1.69,4.02,W+.3,3.16,.19,ochre)
 z.quad(P(left-.15,.68,5.72),P(-left+.15,.68,5.72),P(-left+.15,3.34,4.21),P(left-.15,3.34,4.21),0x746e64)
 for(let i=0;i<=11;i++){
  const x=left+step*i
  bar(x,3,-.24,3.56,.177,stone,.15,8)
  box(x,3,3.35,.49,.5,.21,ivory)
  if(i<11)arch(x+step*.5,3,3.1,step*.5,.135,stone)
 }
 for(const i of [-1,1]){
  const x=2.5*step*i
  line(x,3.11,6.71,x-1.42,3.11,4.16,.12,ivory)
  line(x,3.11,6.71,x+1.42,3.11,4.16,.12,ivory)
  z.tri(P(x-1.4,3.08,4.07),P(x+1.4,3.08,4.07),P(x,3.08,6.7),stone)
 }
}
