// Éléments fixes réinterprétés sur sept vues rapprochées.
// Repère de prise de vue [X est, Y sud, azimut compté depuis le nord].
// Les décalages latéraux suivent les bords de chaussée et les îlots relevés.
const sites={
 mon:[-946.48,-491.64,163],maine:[452.8,-682.36,220],
 aubin:[-1183.72,-2556.98,151],doutre:[-393.84,-491.77,112],
 mairie:[587.57,-157.89,90],tram:[28.24,-1934.37,324],
 chateau:[-227.72,105.73,303]
}
const dark=0x344653,steel=0x889da1,cream=0xfff3d9,white=0xfffef2
function local(z,x,y,bearing){
 const a=bearing*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 const pos=(r,f)=>[x+r*u+f*v,y+r*v-f*u]
 const place=(r,f)=>{
  const [X,Y]=pos(r,f),h=z.z(X,Y)
  const p=(j,l,t)=>[X+u*j+v*l,Y+v*j-u*l,h+t]
  const line=(i,j,w,col,n=6,m=w)=>z.bar(p(...i),p(...j),w,col,n,m)
  const box=(j,l,t,w,d,H,k)=>z.box(...p(j,l,t),w,d,H,k,a)
  const pole=(H,w,k=dark)=>line([0,0,-.09],[0,0,H],w,k,9)
  const shade=(w,d)=>{
   for(const c of (z.aerial?[z.ctx]:[z.ctx,z.nearby])){
    c.save();c.fillStyle='rgba(40,39,48,.23)';c.beginPath()
    c.ellipse(X+.13,Y+.16,w,d,a,0,Math.PI*2);c.fill();c.restore()
   }
  }
  return {p,line,box,pole,shade}
 }
 function bollard(r,f,k=dark,light=true){
  const {pole,line,shade}=place(r,f)
  pole(.93,.048,k);line([0,0,.91],[0,0,.95],.058,k,8)
  if(light)line([0,0,.84],[0,0,.924],.051,white,8)
  shade(.15,.16)
 }
 function board(r,f,kind){
  const {p,pole,box,shade,line}=place(r,f)
  pole(2.44,.038,steel)
  shade(.17,.13)
  if(kind==='ped'){
   box(0,0,1.98,.61,.062,.61,steel);box(0,-.04,2,.56,.03,.57,0x325195)
   z.tri(p(-.245,-.065,2.074),p(.245,-.065,2.074),p(0,-.065,2.49),white)
   for(let i=-1;i<=1;i++)box(.134*i,-.069,2.08,.087,.013,.028,dark)
   for(const [x,h,X,t] of [[.02,2.34,-.03,2.23],[-.03,2.23,-.115,2.13],[-.03,2.23,.081,2.13],[.01,2.31,.102,2.23]]){
    line([x,-.078,h],[X,-.078,t],.016,dark)
   }
   line([.031,-.084,2.364],[.031,-.1,2.364],.027,dark,8)
  }else if(kind==='bike'){
   box(0,0,1.97,.59,.056,.59,0x345f9a)
   for(const i of [-1,1])for(let n=0;n<10;n++){
    const f=j=>[i*.13+.073*Math.cos(j*.62832),-.05,2.19+.073*Math.sin(j*.62832)]
    line(f(n),f(n+1),.012,white,4)
   }
   line([-.13,-.05,2.19],[.04,-.05,2.31],.014,white)
   line([.13,-.05,2.19],[.04,-.05,2.36],.014,white)
   line([-.01,-.05,2.19],[-.074,-.05,2.33],.014,white)
  }else{
   const disk=(rad,d,k)=>{
    for(let i=0;i<24;i++){
     const q=j=>p(rad*Math.cos(j*Math.PI/12),d,2.32+rad*Math.sin(j*Math.PI/12))
     z.tri(p(0,d,2.32),q(i),q(i+1),k)
    }
   }
   disk(.343,.06,steel);disk(.336,-.055,cream);disk(.314,-.062,0xcf373b)
   box(0,-.073,2.258,.526,.016,.124,white)
   if(kind==='except'){
    box(0,-.034,1.65,.53,.06,.285,cream)
    const uv=z.page.piece('sauf-velo',112,60,(c,w,h)=>{
     c.fillStyle='#fffeec';c.fillRect(0,0,w,h);c.fillStyle='#334155'
     c.font='bold 23px sans-serif';c.textAlign='center'
     c.fillText('SAUF',56,24);c.fillText('VÉLOS',56,50)
    })
    if(uv)z.quad(p(-.25,-.07,1.66),p(.25,-.07,1.66),p(.25,-.07,1.92),p(-.25,-.07,1.92),undefined,uv)
   }
  }
 }
 function lamp(r,f,h,dx){
  const {line,box,shade}=place(r,f)
  line([0,0,-.14],[0,0,h],.101,dark,8,.048)
  if(dx)line([0,0,h],[dx,0,h+.14],.042,dark,6)
  box(dx,0,h+(dx?.075:-.07),.51,.23,.093,dark)
  box(dx,0,h+(dx?.054:-.095),.39,.19,.031,0xffedb5)
  shade(.23,.2)
 }
 function grasses(r,f,n=8){
  const {line}=place(r,f)
  for(let i=0;i<n;i++){
   const j=i*2.39,x=Math.cos(j),y=Math.sin(j),h=.21+.14*Math.sin(i*.47)**2
   line([.065*x,.065*y,-.04],[.176*x,.176*y,h],.045,i%2?0xa9b567:0x899f52,4,.008)
  }
 }
 return {place,bollard,lamp,board,grasses,pos}
}
function garden(z){
 // The centre and twelve subordinate OSM nodes are one monument.
 const x=-247.32,y=91.33
 const f=z.F.street
 f.extra=f.extra.filter(t=>!(t.type==='artwork'&&Math.hypot(t.xy[0][0]-x,t.xy[0][1]-y)<1.9))
 const {place}=local(z,x,y,28)
 const {box,line,shade}=place(0,0)
 const patina=0x52726a
 for(const [w,h,b,k]of [[3.52,.23,-.07,0xc1b896],[3.22,.31,.16,0xded1ae],[2.98,.22,.47,0xf5ebd6],[2.56,1.56,.69,0xbfb28e],[2.92,.17,2.25,0xe5dec5],[2.64,.18,2.42,0xc3b396],[2.27,1.08,2.60,patina],[2.52,.15,3.68,0xe1dfb9],[1.73,.27,3.83,0x678276]])box(0,0,b,w,w,h,k)
 for(const i of [-1,1])for(const j of [-1,1]){
  line([i*1.22,j*1.22,.68],[i*1.22,j*1.22,2.25],.104,0xe4dabb,8)
 }
 for(let i=-1;i<=1;i++)for(const j of [-1,1]){
  box(i*.72,j*1.15,2.82,.52,.08,.64,0x759385)
  box(j*1.15,i*.72,2.82,.08,.52,.64,0x759385)
 }
 // Drape, cloak, head and short sceptre. Stylised statue at the resolved scale.
 line([0,0,4.07],[0,0,5.56],.68,0x496a62,12,.375)
 line([0,0,5.54],[0,0,6.32],.36,patina,10,.48)
 for(let i=-1;i<=1;i+=2){
  line([.36*i,0,6.16],[.58*i,-.14,5.61],.146,patina,8)
  line([.58*i,-.14,5.62],[.41*i,-.38,5.92],.115,0x6a8b7b,8)
 }
 line([.43,-.4,4.2],[.43,-.4,6.58],.039,0x708575,6)
 line([0,0,6.28],[0,-.045,6.81],.21,0x62917f,9,.235)
 line([0,-.05,6.77],[0,-.05,6.93],.254,0x769c82,9)
 shade(1.95,1.9)
 // Low woven fencing and beds are anchored to the OSM garden outline.
 const pts=[[-229.69,91.34],[-239.68,99.66],[-257.87,93.66]]
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i-1],[u,v]=pts[i],D=Math.hypot(x-u,y-v),steps=Math.floor(D/.185)
  for(let j=0;j<steps;j++){
   const X=x+(u-x)*j/steps,Y=y+(v-y)*j/steps,b=z.z(X,Y)
   z.bar([X,Y,b-.04],[X+.031*Math.sin(j),Y+.044*Math.cos(j),b+.38+.045*Math.sin(j*.6)],.024,0x9a734a,4)
  }
 }
 const bloom=[0xe8c9a1,0xf0edde,0xdbc0cc,0xf3da9e,0xefe9d4]
 for(let j=0;j<16;j++)for(let i=0;i<8;i++){
  const x=-239.64+.456*j-.61*i+.103*Math.sin(i*j),y=98.78-.381*j-.225*i+.12*Math.sin(2*i+6*j)
  const b=z.z(x,y),H=.26+.12*Math.sin(i*9+j*41)**2
  z.bar([x,y,b-.05],[x,y,b+H],.153,(i+j)%3?0x8d995d:0x719557,5,.078)
  z.bar([x,y,b+H-.036],[x+.02,y,b+H+.081],.082,bloom[(i*3+j)%5],5,.069)
 }
}

export function reperes(z){
 if(!z.F.street)return
 for(const [name,q] of Object.entries(sites)){
  if(!z.close(q[0],q[1],87))continue
  const {bollard,lamp,board,place,grasses}=local(z,...q)
  switch(name){
   case 'mon':
    // Tall single-arm streetlight on the second refuge. Two contrast posts
    // flank the first dropped kerb, beside the existing pedestrian signals.
    lamp(-2.01,17.26,8.35,1.42)
    bollard(-4.18,7.99);bollard(-5.09,9.52)
    break
   case 'maine':
    board(3.96,4.14,'except')
    bollard(3.47,5.08);bollard(3.04,7.39)
    bollard(-3.17,4.36);bollard(-3.54,7.24)
    break
   case 'aubin':
    board(3.29,5.57,'bike')
    for(let i=0;i<10;i++){
     grasses(4.14+.27*Math.sin(i),-.73+.39*i)
     grasses(-9.67+.26*Math.cos(i),-.45+.39*i)
    }
    break
   case 'doutre':
    // White collars along rue Beaurepaire, aligned with the left kerb.
    bollard(2.54,13.61)
    bollard(3.05,15.03)
    break
   case 'tram':{
    // Round-topped light and pale service cabinet at the car park. Existing
    // contact-wire support retained even though the panorama shows an offset.
    const {pole,line}=place(-8.64,16.56)
    pole(6.65,.066,0x69716c)
    line([0,0,6.59],[0,0,6.67],.265,dark,12,.184)
    line([0,0,6.54],[0,0,6.59],.195,cream,12)
    const cabinet=place(-7.65,16.75)
    cabinet.box(0,0,-.04,.63,.44,.95,0xcec9ae)
    cabinet.box(0,0,.91,.69,.49,.06,0x9d9f8c)
    cabinet.box(0,-.23,.12,.48,.032,.64,0x909681)
    break
   }
   case 'mairie':{
    board(-6.49,15.53,'entry')
    board(-1.86,12.77,'ped')
    // Unadorned silver posts protecting the near edge of the tram island.
    for(const [r,f]of [[-5.01,14.69],[-3.72,14.1]])bollard(r,f,steel,false)
    break
   }
   case 'chateau':{
    garden(z)
    const tap=local(z,-226.86,100.78,303).place(0,0)
    tap.pole(1.02,.101,0x34604c)
    tap.line([0,0,1.02],[0,0,1.1],.106,0x437b62,9,.066)
    tap.line([0,0,.87],[0,-.16,.85],.027,0x789888,8)
    bollard(5.43,5.33,0x94533c,false)
    const {box}=place(8.81,14.11)
    box(0,0,-.04,.35,.28,2.38,0x90503d)
    box(0,-.145,1.41,.335,.043,.6,0xb73335)
    break
   }
  }
 }
}

