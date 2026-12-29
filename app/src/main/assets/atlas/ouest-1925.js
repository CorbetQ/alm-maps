// Les façades et les coiffes suivent les cartes de la place et du bourg.
// Repères métriques recalés sur les cinq emprises du bâti et sur les axes
// mesurés dans les maillages. Sources et limites dans Epoques/Ouest1925.md.
const ardoise=0x465978,pierre=0xe5d1ac,tuffeau=0xffebc6,schiste=0x887567,
      ombre=0x233440,bois=0x814537,verre=0x456071,zinc=0x9ba8a6
const pi=Math.PI,sens=[-1,1]
const rectangle=(x,y,w,d)=>[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]]
export function chantier(g){
 const {z,box,p,bar,quad,detail,socle,toit}=g
 // Un seul échantillon de couverture, orienté sur le fil des rampants.
 const uv=detail===2&&z.page?.piece('temps:ardoise-ouest',288,96,(c,w,h)=>{
  c.fillStyle='#dedede';c.fillRect(0,0,w,h)
  const gris=['#f1f1f1','#f5f5f5','#fbfbfb','#ededed','#f6f6f6']
  for(let j=0;j<h;j+=3)for(let i=-(j%2)*2;i<w;i+=4){
   c.fillStyle=gris[Math.abs((i*5+j*7+Math.floor(i*j*.067))%5)]
   c.fillRect(i,j,3.8,2.7)
  }
 })
 function pan(k,a,b,c,d){
  if(!uv){quad(k,a,b,c,d);return}
  const longueur=Math.hypot(a[0]-b[0],a[1]-b[1])
  const [u,v,U,V]=uv
  quad(k,a,b,c,d,[u,v,u+(U-u)*Math.min(1,longueur/26),V])
 }
 // Les façades des bras du transept sont perpendiculaires à celles de la nef.
 function corps(x,y,w,d,h,montee,k=pierre,travers=false,hip=false){
  socle(rectangle(x,y,w,d))
  box(x,y,-1.7,w,d,h+1.7,k)
  box(x,y,-.6,w+.12,d+.12,1.12,0xa4947e)
  box(x,y,h-.26,w+.26,d+.26,.33,tuffeau)
  if(!montee)return
  if(hip)toit(x,y,h,w+.28,d+.38,montee,ardoise,true)
  else if(!travers){
   // Le pignon reste en maçonnerie jusqu’au faîte, y compris derrière la rose.
   const a=x-w/2-.14,b=x+w/2+.14,c=y-d/2-.19,e=y+d/2+.19
   pan(0x364966,[a,c,h],[b,c,h],[b,y,h+montee],[a,y,h+montee])
   pan(0x54698b,[a,e,h],[b,e,h],[b,y,h+montee],[a,y,h+montee])
   if(detail)bar([a,y,h+montee],[b,y,h+montee],.085,zinc)
  }
  else{
   const a=x-w/2-.17,b=x+w/2+.17,c=y-d/2-.1,e=y+d/2+.1
   pan(0x364966,[a,c,h],[a,e,h],[x,e,h+montee],[x,c,h+montee])
   pan(0x5b7192,[b,c,h],[b,e,h],[x,e,h+montee],[x,c,h+montee])
   if(detail)bar([x,c,h+montee],[x,e,h+montee],.085,zinc)
  }
  if(!hip)for(const s of sens){
   const u=x+s*w/2,v=y+s*d/2
   if(travers)z.tri(p(x-w/2,v,h),p(x+w/2,v,h),p(x,v,h+montee),k)
   else z.tri(p(u,y-d/2,h),p(u,y+d/2,h),p(u,y,h+montee),k)
  }
 }
 // Ouvertures cintrées rapportées sur la maçonnerie, axes selon la normale.
 function baie(x,y,a,h,w,d,k=verre,cintre=.55){
  if(!detail)return
  const dx=Math.cos(a),dy=Math.sin(a)
  const point=(u,v,r)=>p(x+dx*r-dy*u,y+dy*r+dx*u,v)
  function face(W,H,B,r,c){
   const s=W*cintre,b=B+H-s
   z.quad(point(-W/2,B,r),point(W/2,B,r),point(W/2,b,r),point(-W/2,b,r),c)
   // Ogives distinguées du plein cintre roman.
   const arc=t=>point(W*.5*Math.cos(t),b+s*(cintre>=.8?Math.sin(t)**2/(1+.38*Math.abs(Math.cos(t))):Math.sin(t)),r)
   for(let j=0;j<8;j++)z.tri(point(0,b,r),arc(j*pi/8),arc((j+1)*pi/8),c)
  }
  face(w+.42,d+.38,h-.14,.035,tuffeau)
  face(w,d,h,.07,k)
  if(detail<2)return
  if(k===verre||k===bois){
   z.bar(point(0,h,.1),point(0,h+d-.06,.1),.047,k===bois?ombre:tuffeau,4)
   if(k===verre)z.bar(point(-w*.5,h+.35*d,.1),point(w*.5,h+.35*d,.1),.05,tuffeau,4)
  }else if(k===ombre)for(let t=.28;t<d-.42;t+=.36)
   z.bar(point(-w*.46,h+t,.09),point(w*.46,h+t,.09),.055,0x596068,4)
 }
 function rosace(x,y,h,r,a,horloge=false){
  if(!detail)return
  const point=(t,rayon,delta=.1)=>p(x+Math.cos(a)*delta-Math.sin(a)*rayon*Math.cos(t),
   y+Math.sin(a)*delta+Math.cos(a)*rayon*Math.cos(t),h+rayon*Math.sin(t))
  for(let i=0;i<24;i++){
   const t=i*pi/12,b=t+pi/12
   z.tri(point(0,0),point(t,r),point(b,r),horloge?tuffeau:verre)
   z.bar(point(t,r,.12),point(b,r,.12),.105,horloge?ombre:tuffeau,4)
   if(!horloge){
    const lobe=v=>point(v,r*(.69+.18*Math.cos(4*v)),.13)
    z.bar(lobe(t),lobe(b),.105,tuffeau,4)
    if(i%6===0)z.bar(point(0,0,.13),lobe(t),.046,tuffeau,4)
   }
   if(horloge&&i%2===0)z.bar(point(t,.73*r,.14),point(t,.9*r,.14),.045,ombre,4)
  }
  if(horloge)for(const t of [pi*.24,pi*.76])z.bar(point(0,0,.15),point(t,r*.69,.15),.066,ombre)
 }
 function fleche(x,y,h,l,r,tour=false){
  const n=tour?4:8,angle=t=>pi/4+2*pi*t/n
  const q=(i,w,b)=>p(x+w*Math.cos(angle(i)),y+w*Math.sin(angle(i)),b)
  const pied=tour?l*.79:l*.65,coude=tour?0:r*.17
  for(let i=0;i<n;i++){
   const c=[0x586884,0x536179,0x364765,0x2d3f5b,0x46506a,0x3e4f6b,0x59617a,0x526581][i]
   if(!tour)z.quad(q(i,pied,h),q(i+1,pied,h),q(i+1,l*.39,h+coude),q(i,l*.39,h+coude),c)
   const a=q(i,tour?pied:l*.39,h+coude),b=q(i+1,tour?pied:l*.39,h+coude)
   z.tri(a,b,p(x,y,h+r),c)
   if(detail===2&&!tour)z.bar(a,p(x,y,h+r),.026,zinc,4)
  }
  if(detail){
   bar([x,y,h+r-.24],[x,y,h+r+1.2],.062,ombre)
   bar([x-.38,y,h+r+.77],[x+.38,y,h+r+.77],.065,ombre)
  }
 }
 function tour(x,y,l,h,r,style){
  const carre=style==='carre',horloge=style==='horloge',bardage=style==='bois'
  const bas=bardage?12:horloge?0:carre?0:5
  const k=bardage?0x445161:horloge?schiste:pierre
  if(!bas)socle(rectangle(x,y,l,l))
  box(x,y,bas,l,l,h-bas,k)
  box(x,y,h-.48,l+.46,l+.46,.49,tuffeau)
  if(!bardage){
   const seuil=h-(carre?6:4.15)
   box(x,y,seuil-.28,l+.28,l+.28,.28,tuffeau)
   for(let i=0;i<4;i++){
    const a=pi*.5*i,dx=Math.cos(a),dy=Math.sin(a),X=x+l*.5*dx,Y=y+l*.5*dy
    const n=horloge?3:carre?2:1
    for(let j=0;j<n;j++){
     const off=(j-(n-1)/2)*l*.67/n
     baie(X-off*dy,Y+off*dx,a,seuil+.3,l*(n===1?.26:.41)/n,carre?4.7:2.68,ombre)
    }
    if(horloge&&(i===1||i===2))rosace(X,Y,seuil-2.17,1.05,a,true)
   }
   if(detail)for(const i of sens)for(const j of sens)
    box(x+i*(l/2-.16),y+j*(l/2-.16),bas,.54,.54,h-bas,tuffeau)
  }else if(detail===2)for(const s of sens)for(let i=0;i<6;i++)
   box(x,y+s*l/2,h-2.6+i*.34,l,.09,.13,ombre)
  fleche(x,y,h,l,r,carre)
 }
 function abside(x,y,l,h,haut,n,k=pierre){
  const pt=(i,z)=>[x+l*Math.cos(pi*(i/n-.5)),y+l*Math.sin(pi*(i/n-.5)),z]
  socle(Array.from({length:n+1},(_,i)=>pt(i,0).slice(0,2)))
  for(let j=0;j<n;j++){
   quad(k,pt(j,-1.6),pt(j+1,-1.6),pt(j+1,h),pt(j,h))
   z.tri(p(...pt(j,h)),p(...pt(j+1,h)),p(x,y,h+haut),j<n/2?0x354967:0x566785)
   if(detail)bar(pt(j,h),pt(j+1,h),.14,tuffeau)
   if(n<7||j%2){
    const R=l*Math.cos(pi/2/n),a=pi*((j+.5)/n-.5)
    baie(x+Math.cos(a)*R,y+Math.sin(a)*R,a,h*.32,.96,h*.54)
   }
  }
 }
 // Savennières. Alternance de lits obliques et de cordons à plat sur les
 // deux murs anciens. Motif dessiné en mémoire, repli sans texture au loin.
 function appareil(){
  const uv=detail===2&&z.page?.piece('temps:appareil-savennieres',256,224,(c,w,h)=>{
   c.fillStyle='#887567';c.fillRect(0,0,w,h)
   for(let j=0;j<h;j+=5){
    for(let i=-(j%2)*6;i<w;i+=12){
     c.fillStyle=['#7b695e','#927e6d','#836e60','#957f70'][(i*3+j*7)&3]
     c.fillRect(i,j,11,4)
    }
   }
   for(let j=21;j<h;j+=42){
    c.fillStyle='#9c513d'
    for(const delta of [-2,9])c.fillRect(0,j+delta,w,1.8)
    c.strokeStyle='#c48664';c.lineWidth=1.6
    for(let i=-6;i<w;i+=4){
     c.beginPath();c.moveTo(i,j);c.lineTo(i+3,j+4);c.lineTo(i,j+8);c.stroke()
    }
   }
  })
  if(uv){
   g.plaque(-14.602,1.45,.52,pi/2,10.89,8.32,[1,1,1],uv)
   g.plaque(-7.35,6.912,.52,0,14.48,8.32,[1,1,1],uv)
  }else if(detail)for(const h of [2.1,3.48,5.45]){
   box(-14.61,1.44,h,.05,10.8,.12,0xb3593d)
   box(-7.35,6.91,h,14.48,.05,.12,0xb3593d)
  }
 }
 return {box,corps,tour,abside,baie,rosace,detail,appareil}
}
function clement({box,corps,tour,abside,baie,rosace,detail}){
 corps(-4.65,0,36.3,10.4,12.1,5.9)
 corps(2.6,0,8.35,22.2,12.1,5.85,pierre,true)
 abside(13.5,0,4.7,11.9,5.98,5)
 tour(-19.99,0,6.12,26,1.9,'carre')
 baie(-23.06,0,pi,.15,2.48,5.6,verre,.85)
 if(detail){
  box(-23.21,0,.1,.11,2.54,3.55,bois)
  box(-23.25,0,3.65,.21,2.93,.18,tuffeau)
  rosace(-23.06,0,15.77,.67,pi,true)
 }
 baie(-23.06,0,pi,7.1,1.86,6.75,verre,.9)
 for(const s of sens){
  corps(11,s*7.9,8.5,6.1,5.3,3.8,pierre,false,true)
  baie(-23.06,s*.99,pi,17.24,1.14,2.31,0xb7aa96,.84)
  for(const x of [-22.35,-17.63,-12.1,-6.7,-1.85])
   box(x,s*5.45,-.4,.74,1.32,12.56,tuffeau)
  for(const x of [-15,-9.41,-4.24])baie(x,s*5.2,s*pi/2,3.1,1.83,7.6,verre,.9)
  for(const x of [.55,4.68])baie(x,s*11.11,s*pi/2,2.44,1.67,8.8,verre,.89)
  for(const y of [2.26,4.8])box(-23.25,s*y,-.8,1.03,.72,y===2.26?20.5:12.4,tuffeau)
  for(const x of [-1.12,2.64,6.65])box(x,s*11.37,-.6,.68,.96,12.58,tuffeau)
 }
 for(const h of [6.1,14.4,17.05])box(-23.09,0,h,.18,5.68,.22,tuffeau)
}
function lambert({box,corps,tour,baie,detail}){
 corps(-2.05,.51,30.7,8.55,6.35,4.93,0xc0ad8e)
 corps(4.79,.4,6.79,18.5,6.39,4.7,0xc0ad8e,true)
 corps(10.73,-6.24,5.05,4.5,4.26,2.7)
 tour(-14.65,.46,5.21,14.54,10.4)
 baie(-17.42,.5,pi,.09,2.05,3.86,bois,.84)
 baie(-7.3,4.8,pi/2,.08,.91,2.18,bois)
 for(const s of sens){
  box(-17.81,.5+s*2.03,-.21,1.15,.84,5.41,0xb9a682)
  box(-17.81,.5+s*2.03,5.2,1.26,.98,.17,ardoise)
  box(-14.11,.5+s*4.56,-.21,.88,1.13,5.41,0xb9a682)
  if(detail)box(-14.11,.5+s*4.56,5.2,.96,1.24,.17,ardoise)
  for(const x of [-10.09,.04])baie(x,.51+s*4.29,s*pi/2,2.47,1.2,3.14,verre,.82)
  for(const x of [-15.91,-5.7,-2.61])baie(x,.51+s*4.29,s*pi/2,4.54,.34,1.2)
  baie(4.8,.4+s*9.26,s*pi/2,1.8,1.7,5.85,verre,.84)
 }
}
function leger({corps,abside,tour,baie,box,detail}){
 corps(-3.3,.3,32.4,9.98,9.7,5.57)
 corps(3.43,.3,9.58,19.84,9.7,5.57,pierre,true)
 corps(10.7,-7,4.9,4.65,6,2.4)
 abside(12.9,.3,4.82,9.68,5.53,10)
 tour(-16.82,.3,3.81,19.34,8.8)
 baie(-19.53,.3,pi,.12,2.64,5.37,bois,.81)
 baie(-19.53,.3,pi,8.31,1.04,3.58,verre,.84)
 for(const s of sens){
  if(detail){
   for(const x of [-19.24,-16.22])for(let n=0;n<12;n++)
    box(x,.3+s*4.96,n*.78,.55,.18,.38,tuffeau)
   baie(-16.82,.3+s*1.93,s*pi/2,19.61,.68,1.42,bois,.82)
  }
  for(const x of [-17.96,-13.78,-8.46,-3.15])baie(x,.3+s*5,s*pi/2,4.4,1.27,3.68)
  baie(3.43,.3+s*9.93,s*pi/2,8.01,1.55,3.71)
 }
}
function martin({box,corps,tour,baie,rosace}){
 corps(.01,0,22.35,13.12,10.2,6.2)
 tour(-9.29,0,3.43,17.35,4.5,'bois')
 for(const y of [-4.47,0,4.47]){
  baie(-11.19,y,pi,.14,y===0?2.12:1.55,y===0?3.9:3.34,bois,.88)
  if(y===0)for(const s of sens)baie(-11.19,s*.7,pi,5.02,.92,3.26,verre,.83)
  else baie(-11.19,y,pi,4.2,1.21,4.28,verre,.85)
 }
 rosace(-11.19,0,11.7,1.55,pi)
 for(const s of sens){
  for(const y of [2.77,6.06])box(-11.33,y*s,-.6,.62,.48,10.34,tuffeau)
  for(const x of [-8.7,-3.15,2.4,7.95])baie(x,6.57*s,s*pi/2,2.18,1.48,6.1,verre,.85)
 }
}
function savennieres({corps,abside,tour,baie,box,appareil}){
 corps(-2.74,1.45,23.7,10.9,9.1,5.36,schiste)
 corps(-3.4,-5.76,22.4,5.3,6.4,3.2,0xa09282)
 corps(9.38,-1.16,4.29,11.59,7.6,4.62,schiste)
 corps(7.5,7.33,2.4,5.7,5.1,1.95,schiste)
 corps(9.7,5.55,3.65,2.98,5.64,2.25,schiste)
 abside(11.45,.56,3.7,7.38,4.86,9,schiste)
 appareil()
 box(-14.95,.62,-.3,.73,4.05,4.55,tuffeau)
 box(-14.95,.62,4.25,.84,4.25,.24,schiste)
 tour(3.17,7.42,6.75,18.45,12.8,'horloge')
 baie(-15.32,.62,pi,0,2.16,3.72,bois,.82)
 baie(-7.3,6.91,pi/2,.12,2.55,4.08,bois,.85)
 for(const y of [-1.12,2.3])baie(-14.61,y,pi,6.16,.85,1.68)
 for(const x of [-12.01,-8.75,-5.32,-1.84])baie(x,6.9,pi/2,6.71,.75,1.51)
}
// Rue de la Cure. Pignon central désaxé, deux travées à l'est de la porte,
// flanc ouest en biais vers la rue de la Mairie. L'arrière est extrapolé.
function mairie(g){
 const {socle,box,p,quad,bar,detail,z}=g
 const contour=[[-4.34,5.25],[-7.82,-3.48],[-1.28,-5.43],[7.43,-5.2],[7.76,5.25]]
 const bord=(i,h)=>[...contour[i%5],h],h=9.4
 socle(contour)
 for(let i=0;i<5;i++){
  const [x,y]=contour[i],[u,v]=contour[(i+1)%5]
  const angle=Math.atan2(v-y,u-x)
  quad([0xcebb9c,0xc8b395,0xc8b395,0xdbc8a7,pierre][i],
   bord(i,-1.7),bord(i+1,-1.7),bord(i+1,h),bord(i,h))
  for(const [alt,ep,c] of [[-.48,1.2,0xa08c74],[4.62,.17,tuffeau],[9.1,.37,tuffeau]])
   box((x+u)/2,(y+v)/2,alt,Math.hypot(v-y,u-x)+.13,.21,ep,c,angle)
 }
 // Arêtiers vers la ligne du faîte et souches de cheminée des deux versants.
 const a=[-2.18,0,13.43],b=[3.75,0,13.43]
 z.tri(p(...bord(0,h)),p(...bord(1,h)),p(...a),0x485674)
 z.tri(p(...bord(1,h)),p(...bord(2,h)),p(...a),0x435673)
 quad(0x3e5071,bord(2,h),bord(3,h),b,a)
 z.tri(p(...bord(3,h)),p(...bord(4,h)),p(...b),0x526581)
 quad(0x5b7192,bord(4,h),bord(0,h),a,b)
 for(const x of [-3.75,6.35]){
  box(x,2.4,9.12,.72,1.12,3.83,pierre)
  box(x,2.4,12.95,.87,1.27,.26,schiste)
 }
 const seuil=.06
 z.tri(p(-1.68,5.39,h),p(1.8,5.39,h),p(seuil,5.39,11.38),pierre)
 for(const s of sens){
  const u=[seuil+s*1.74,5.39,h],v=[seuil,5.39,11.38]
  z.tri(p(...u),p(...v),p(seuil,2.41,11.38),ardoise)
  bar(u,v,.145,tuffeau,4)
 }
 if(!detail)return
 const {baie}=chantier(g)
 baie(seuil,5.3,pi/2,.12,1.63,3.8,0x423e38,.51)
 for(const s of sens){
  box(seuil+s*1.19,5.33,.12,.43,.28,4.51,tuffeau)
  box(seuil+s*1.19,5.34,2.92,.56,.37,.18,0xcbbb9b)
 }
 if(detail===2)for(const x of [-4.02,-1.12,1.24,7.44])
  for(let k=0;k<11;k++)box(x,5.294,.94+k*.74,.56,.12,.38,0xf2debd)
 for(let i=0;i<3;i++)box(seuil,5.68-i*.12,i*.086,2.42-i*.16,.69,.095,0xb7a58d)
 box(seuil,5.31,4.82,2.53,.39,.39,tuffeau)
 function fenetre(x,y,a,t,volets){
  const dx=Math.cos(a),dy=Math.sin(a)
  const plaque=(u,l,r,k,bas=t,haut=2.2)=>box(x-u*dy+r*dx,y+u*dx+r*dy,bas,l,.075,haut,k,a-pi/2)
  plaque(0,1.36,.03,tuffeau,t-.16,2.52)
  plaque(0,1.14,.086,verre)
  if(detail===2){
   plaque(0,.068,.134,tuffeau)
   for(let i=1;i<4;i++)plaque(0,1.13,.135,tuffeau,t+i*.55,.061)
   for(const s of sens)plaque(s*.87,.43,.049,volets?0xbfaf95:tuffeau)
   plaque(0,1.58,.13,tuffeau,t-.2,.15)
  }
 }
 for(const t of [1.32,5.8]){
  for(const x of [-2.27,3.48,5.91])fenetre(x,5.25,pi/2,t,true)
  if(t>5){
   fenetre(seuil,5.25,pi/2,t,true)
   baie(seuil,5.34,pi/2,8.06,1.09,.67,verre,.5)
  }
  for(const f of [.28,.72]){
   fenetre(-4.34-3.48*f,5.25-8.73*f,pi-Math.atan2(3.48,8.73),t,true)
   fenetre(7.43+.33*f,-5.2+10.45*f,-.0316,t,true)
  }
  for(const x of [.27,2.9,5.57])fenetre(x,-5.43+.0264*(x+1.28),-pi/2+.0264,t,false)
 }
}
const eglises=[
 [44139947,'saint-clement',[-.74531545,47.5251955],-64.98,clement],
 [44506768,'saint-lambert',[-.67778919,47.48342599],-30.19,lambert],
 [44499817,'saint-leger',[-.70931478,47.45930995],42.58,leger],
 [44501526,'saint-martin',[-.70459828,47.43128063],28.12,martin],
 [44192768,'savennieres',[-.65677393,47.38290346],-3.07,savennieres]
]
export const eglisesOuest=new Set(eglises.map(s=>s[0]))
export function ouest1925(plan){
 const maquettes=eglises.map(([batiId,id,centre,a,faire])=>({
  id:'ouest-'+id,batiId,xy:plan(centre),a,r:32,debut:1925,fin:1926,
  empreintes:[],dessiner:g=>faire(chantier(g))
 }))
 maquettes.push({id:'ouest-mairie-savennieres',batiId:44192948,xy:plan([-.65701917,47.38308704]),
  a:-2.16,r:14,debut:1925,fin:1926,empreintes:[],dessiner:mairie})
 return maquettes
}
