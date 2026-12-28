// Orthophotographies et photos municipales référencées dans
// docs/observations/references.json, entrées parc-delibes et grelories.
// Mesures dans le repère métrique de l’atlas, x est et y sud.
// Délibes, Verrières-en-Anjou, image publiée le 29 octobre 2025.
// Contrôle complémentaire IGN BD ORTHO en EPSG 3857, fenêtre de 1 200 px
// [-51483.13749,6027393.92536,-51299.69907,6027577.36379].
// Les deux axes OSM encadrent un palier carré plein sur la photo aérienne.
// L’intervalle des piles, les sections de bois et les hauteurs sont estimés.
// Le point blanc du palier, non identifiable, n’est pas reproduit.
export const passerelleDelibes=r=>r.kind==='bridge'&&(r.id===976307934||r.id===976307936)
const A=Math.atan2(41.2,10.8),u=Math.cos(A),v=Math.sin(A)
const xy=(s,d)=>[7016.8+u*s-v*d,-5689.8+v*s+u*d]
const north=41.64,south=47.18,end=71.28
// Stations de la passerelle, ordonnées transversales aux deux extrémités.
const strips=[[0,north,-.95,.95,-.95,.95],[north,south,-.95,4.7,-.95,4.7],
 [south,end,2.8,4.7,3.57,5.47]]
const railing=[
 [[0,-.95],[north,-.95],[south,-.95],[south,2.8],[end,3.57]],
 [[0,.95],[north,.95],[north,4.7],[south,4.7],[end,5.47]]
]
// Complément au sol de collision des deux axes OSM, au centre du palier.
export function palierDelibes(origin){
 return [north,south].map(s=>{
  const [x,y]=xy(s,1.875)
  return {x,y,z:42-origin,w:2.825,k:0}
 })
}
function planPont(c,scale){
 c.fillStyle='#998c7c'
 for(const [a,b,l,h,L,H] of strips){
  c.beginPath();c.moveTo(...xy(a,l));c.lineTo(...xy(a,h));c.lineTo(...xy(b,H));c.lineTo(...xy(b,L));c.closePath();c.fill()
 }
 c.lineWidth=.14;c.strokeStyle='#4e4e48'
 for(const line of railing){
  c.beginPath();c.moveTo(...xy(...line[0]))
  for(const p of line.slice(1))c.lineTo(...xy(...p))
  c.stroke()
 }
 if(scale<4)return
 c.lineWidth=.035;c.strokeStyle='#72675d'
 for(const [a,b,l,h,L,H] of strips){
  const n=Math.ceil((b-a)/.19)
  c.beginPath()
  for(let i=1;i<n;i++){
   const t=i/n,s=a+t*(b-a)
   c.moveTo(...xy(s,l+t*(L-l)));c.lineTo(...xy(s,h+t*(H-h)))
  }
  c.stroke()
 }
}
// Profil NGF simplifié des points MNS de 976307934 dans ouvrages.bin.
// Le palier reste au niveau commun de 42 m et relie les deux volées.
const profile=[[0,42.4],[2.89,42.46],[8.65,42.32],[11.54,42.07],[14.43,42],
 [25.96,42.04],[28.85,42.22],[37.51,42.04],[north,42],[south,42],
 [51,41.93],[56.9,41.81],[62.6,41.98],[68.4,42.08],[end,42.1]]
function height(s){
 for(let i=1;i<profile.length;i++)if(s<=profile[i][0]){
  const [a,h]=profile[i-1],[b,H]=profile[i]
  return h+(H-h)*(s-a)/(b-a)
 }
 return 42.1
}
function pont(z){
 const scale=z.aerial?z.m.s:Infinity
 const exag=z.aerial?(z.m.layers.relief?z.m.exaggeration:0):1
 const top=s=>exag*(height(s)-z.origin)+.035+(exag?0:.28)
 const point=(s,d,h=0)=>[...xy(s,d),top(s)+h]
 const near=scale>=3.3,detail=scale>=5
 const grey=0x5d5c56,wood=0x817566
 for(const [a,b,l,h,L,H] of strips){
  const n=Math.ceil((b-a)/(detail?.19:near?.57:2))
  for(let i=0;i<n;i++){
   const t=i/n,q=(i+1)/n,s=a+t*(b-a),S=a+q*(b-a)
   const left=l+t*(L-l),right=h+t*(H-h),Left=l+q*(L-l),Right=h+q*(H-h)
   z.quad(point(s,left),point(s,right),point(S,Right),point(S,Left),[0xa49a89,0x948978,0xa4998b,0x9d9383][i%4])
   if(detail&&!z.aerial)z.quad(point(s,left,.002),point(s,right,.002),point(s+.012,right,.002),point(s+.012,left,.002),0x554f48)
  }
  // Piles rectangulaires en retrait et sommiers transversaux.
  const bays=Math.ceil((b-a)/6)
  for(let i=0;i<bays;i++){
   const t=(i+.5)/bays,s=a+(b-a)*t,d=(l+h+t*(L+H-l-h))*.5
   z.box(...xy(s,d),top(s)-1.44,.68,h-l+.12,1.18,0x787c72,A)
   if(near)z.box(...xy(s,d),top(s)-.31,.8,h-l+.38,.25,grey,A)
  }
 }
 for(const [side,line] of railing.entries())for(let j=1;j<line.length;j++){
  const [a,l]=line[j-1],[b,L]=line[j],n=Math.ceil(Math.hypot(b-a,L-l)/2.23)
  for(let i=0;i<n;i++){
   const s=a+(b-a)*i/n,d=l+(L-l)*i/n,S=a+(b-a)*(i+1)/n,D=l+(L-l)*(i+1)/n
   z.quad(point(s,d,-.29),point(S,D,-.29),point(S,D),point(s,d),side?grey:wood)
   if(scale<1.6)continue
   z.box(...xy(s,d),top(s)-.25,.13,.13,1.35,grey,A)
   if(i===n-1&&j===line.length-1)z.box(...xy(S,D),top(S)-.25,.13,.13,1.35,grey,A)
   for(const h of near?[.32,.62,.9]:[.86]){
    z.quad(point(s,d,h),point(S,D,h),point(S,D,h+.134),point(s,d,h+.134),side?wood:grey)
   }
   z.bar(point(s,d,1.07),point(S,D,1.07),.078,0x998e7c,4)
   if(near&&b>a){
    const outside=side?.42:-.42
    z.bar(point(s,d,.31),point(s,d+outside,-.26),.072,wood,4)
    z.bar(point(s,d,-.26),point(s,d+outside,-.26),.068,grey,4)
   }
  }
 }
}

// Grélories, Longuenée-en-Anjou, photos de Nathalie Pommier, mars 2018.
// La pergola suit le trait sombre à l’ouest de l’étang. Le banc est calé
// entre deux arbres relevés, la table de l’autre côté du chemin. Mobilier,
// nombre de montants et longueur des haies sont interprétés. Les toiles
// blanches visibles sur une seule ortho ne sont pas traitées comme du bâti.
const trellis=[-8680.5,-10094.21,Math.atan2(12.81,3.07)]
const bench=[-8669.4,-10072.9,1.34]
const picnic=[-8677,-10071,1.34]
const hedge=[
 [[-8673.6,-10095],[-8673.8,-10101],[-8672.7,-10106],[-8670.5,-10109],[-8668,-10110.4],[-8665,-10110.8],[-8660.9,-10109]],
 [[-8669.6,-10083],[-8667.5,-10075]],
 [[-8639.6,-10068.4],[-8640.5,-10076.7],[-8642.4,-10083]]
]
const reeds=[
 [[-8671.1,-10099.4],[-8670.9,-10095.3],[-8670,-10091.8]],
 [[-8668.6,-10090.3],[-8667.1,-10084.4]],
 [[-8666.5,-10077.6],[-8664.9,-10073.4]]
]
function verge(c,lines,w,col){
 c.lineWidth=w;c.strokeStyle=col
 for(const line of lines){
  c.beginPath();c.moveTo(...line[0])
  for(const p of line.slice(1))c.lineTo(...p)
  c.stroke()
 }
}
export function planReleve(c,m,key){
 if(key==='parc-delibes')planPont(c,m.s)
 if(key!=='grelories'||m.s<.45)return
 verge(c,hedge,1.45,'#658041');verge(c,reeds,.55,'#acaa57')
 for(const obj of [trellis,bench,picnic]){
  const [x,y,a]=obj
  c.save();c.translate(x,y);c.rotate(a)
  if(obj===trellis){
   c.fillStyle='#77984c';c.fillRect(0,-.55,13.2,1.1)
   c.fillStyle='#875c3e';c.fillRect(0,-.14,13.2,.28)
   if(m.s>2)for(let i=0;i<34;i++)c.fillRect(.4*i,-.67,.09,1.34)
  }else{
   c.fillStyle='#82573a';c.fillRect(-.98,-.28,1.96,.56)
   if(obj===picnic)for(const d of [-.7,.7])c.fillRect(-1,d-.14,2,.28)
  }
  c.restore()
 }
}
function furniture(z,obj,near){
 const [x,y,a]=obj,c=Math.cos(a),s=Math.sin(a)
 const P=(u,v)=>[x+c*u-s*v,y+s*u+c*v]
 const H=u=>z.level(...P(u,0))
 const wood=0x8c633e,rail=0x414f4b,tan=0xb69b6b
 if(obj===trellis){
  const n=6,L=13.2/n
  for(let i=0;i<=n;i++){
   const k=i*L,h=H(k)
   z.box(...P(k,0),h-.22,.155,.16,2.88,tan,a)
   if(i===n)continue
   const end=H(k+L)
   z.bar([...P(k,0),h+2.55],[...P(k+L,0),end+2.55],.13,wood,4)
   for(let j=0;j<(near?6:3);j++){
    const t=j/(near?6:3),u=k+L*t,b=h+(end-h)*t
    z.box(...P(u,0),b+2.61,.11,1.34,.12,tan,a)
    if(!near)continue
    z.bar([...P(u,0),b+.02],[...P(u,.07),b+.7+.23*Math.sin(u*3)],.27,0x849170,6,.37)
   }
   if(!near)continue
   for(let j=0;j<6;j++){
    const vine=t=>[...P(k+.5-.5*t+.14*Math.sin(t*9),.145*Math.cos(t*9)),h+t*2.65]
    z.bar(vine(j/6),vine((j+1)/6),.059,0x72583d,5)
    z.bar([...P(k+j*.34,.02),h+2.39],[...P(k+j*.34,.04),h+2.63],.24,j%2?0x658449:0x7d9954,6,.18)
   }
  }
  z.box(...P(13.2,0),H(13.2)+2.61,.11,1.34,.12,tan,a)
  return
 }
 const h=H(0),seat=obj===bench
 for(const u of [-.68,.68]){
  if(seat){
   z.box(...P(u,.2),h-.12,.078,.07,1.01,rail,a)
   z.box(...P(u,-.19),h-.12,.078,.07,.53,rail,a)
   z.box(...P(u,0),h+.36,.078,.51,.055,rail,a)
  }else{
   for(const d of [-1,1])z.bar([...P(u,d*.62),h-.1],[...P(u,-d*.29),h+.72],.085,wood,4)
   z.box(...P(u,0),h+.31,.11,1.67,.1,wood,a)
  }
 }
 if(seat){
  for(const h0 of [.57,.76])z.box(...P(0,.15),h+h0,1.93,.064,.148,wood,a)
  for(const d of [-.159,0,.159])z.box(...P(0,d),h+.41,1.95,.145,.06,wood,a)
 }else{
  for(const d of [-.7,.7])z.box(...P(0,d),h+.41,2,.285,.062,wood,a)
  for(let i=-2;i<=2;i++)z.box(...P(0,i*.16),h+.71,2,.148,.064,wood,a)
 }
}
function border(z,lines,near,reed){
 for(const line of lines)for(let i=1;i<line.length;i++){
  const [x,y]=line[i-1],[X,Y]=line[i],a=Math.atan2(Y-y,X-x),L=Math.hypot(X-x,Y-y),n=Math.ceil(L/(reed?.22:near?.94:2.1))
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,u=x+t*(X-x),v=y+t*(Y-y),h=z.level(u,v)
   if(reed){
    for(let d=-1;d<=1;d++){
     const U=u+d*.17,V=v+.12*Math.cos(j)
     z.bar([U,V,h-.12],[U+d*.13,V+.05,h+.48+.3*Math.sin(j*d)**2],.04,d?0xc1ac61:0x859552,3,.014)
    }
   }else{
    z.box(u,v,h-.16,L/n+.12,1.37,.91,j%2?0x617c42:0x60773d,a)
    if(near)z.box(u,v,h+.71,L/n+.09,1.24,.104+.032*Math.sin(j),0x769149,a)
   }
  }
 }
}
export function parcReleve(z,key){
 if(key==='parc-delibes'&&(z.aerial?z.inView(7024,-5655,39,7):z.close(7024,-5655,145)))pont(z)
 if(key!=='grelories'||(z.aerial?!z.inView(-8660,-10089,32,8)||z.m.s<1.1:!z.close(-8660,-10089,140)))return
 const near=z.aerial?z.m.s>=4:z.close(-8660,-10089,65)
 for(const obj of [trellis,bench,picnic])furniture(z,obj,near)
 border(z,hedge,near,false)
 if(near)border(z,reeds,true,true)
}
