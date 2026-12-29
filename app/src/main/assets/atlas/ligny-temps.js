// Îlots du quai de Ligny, entre les deux ponts. Voir Quais.md pour la
// lecture des clichés de 1923 et de juin 1949. L’axe u suit les façades
// vers Verdun et v progresse vers le château. Distances en mètres.
const angle=-41.5,rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
const enduits=[0xe8cda4,0xe9d9b8,0xd7b287,0xe5c69e,0xd4c7b2]
const toits=[0x49596e,0x40516a,0x52667b,0x475262,0x45596b]
const bois=['#435f5b','#63483b','#39505c','#7a4331','#596258']
const pierre=0xffe6bc,ardoise=0x465668,verre=0x314757

// Chaque rangée contient l’abscisse de départ, le nu de façade, puis
// les largeurs, profondeurs et nombres de niveaux des maisons accolées.
// Les ruptures ménagent les anciennes traverses et des cours en fond de lot.
const rangs=[
 ['basse',[
  [-213,20,[[10,11,3],[14,12,3]]],
  [-179,20,[[9,13,3],[10,12,4]]],
  [-169,33,[[9,8,2]]]
 ]],
 ['chateau',[
  [-154,20,[[12,11,3],[11,11,4],[10,11,4],[8,12,3],[11,12,3],[9,10,3],[10,10,3]]],
  [-123,34,[[13,7,2],[9,7,2],[10,7,2]]],
  [-91,30,[[8,9,2]]]
 ]],
 ['port',[
  [-73,19.5,[[8,11,3],[9,11,4],[7,11,4],[10,11,4],[10,11,3],[8,11,4],[8,11,4],[9,11,4],[8,11,3]]],
  [-73,33,[[12,10,2],[12,8,2],[10,7,2],[18,7,2],[12,7,2],[13,10,2]]]
 ]],
 ['ligny',[
  [10,20,[[12,11,3],[9,11,3],[11,12,3],[10,12,3],[8,13,4],[9,11,3],[12,11,3]]],
  [72,31,[[9,22,3]]],
  [10,33,[[10,8,2],[8,11,2]]],
  [32,34,[[9,13,2]]],
  [41,46,[[11,8,2],[9,8,3],[11,8,3]]]
 ]],
 ['cale',[
  [88,21,[[10,11,3],[9,11,3],[14,12,4],[9,10,3],[10,11,3]]],
  [88,34,[[13,7,2],[9,7,2],[20,7,2],[10,8,2]]]
 ]],
 ['pont',[
  [144,21,[[8,12,3],[8,12,3]]],
  [145,35,[[10,9,2]]],
  [173,21,[[8,10,3],[10,10,4]]],
  [182,32,[[9,13,3]]],
  [171,46,[[11,7,2],[9,7,2]]]
 ]]
]

// Texture réutilisée par travée, avec parement, chaînage sous la corniche,
// volets et devanture en bois. En l’absence d’atlas, les baies sont planes.
function travee(g,k,n,boutique){
 return g.z.page?.piece('temps:ligny:'+k+':'+n+':'+Number(boutique),72,n*76,(t,w,h)=>{
  const rect=(col,...p)=>{t.fillStyle=col;t.fillRect(...p)}
  const fond='#'+enduits[k].toString(16)
  rect(fond,0,0,w,h)
  for(let j=0;j<n;j++){
   const y=j*76
   rect('#c2a887',0,y,w,4)
   rect('#ffebcb',0,y+3,w,3)
   if(boutique&&j===n-1){
    rect(bois[k],0,y+4,w,72)
    rect('#e6c594',4,y+11,64,2)
    rect('#263f49',6,y+19,60,42)
    for(const x of [7,26,45,64])rect('#bda680',x,y+19,1.8,42)
    rect('#ad9369',7,y+30,58,2)
    rect('#503c32',0,y+66,w,3)
    continue
   }
   for(const x of [9,51])rect(bois[k],x,y+15,12,42)
   rect('#fff0ce',20,y+11,32,51)
   rect('#344d57',23,y+15,26,42)
   rect('#cfc8af',35,y+15,2,42)
   for(const k of [14,28])rect('#cfc8af',23,y+15+k,26,2)
   rect('#b29a7a',17,y+61,38,3)
   rect('#ffeac6',16,y+58,40,4)
  }
 })
}

function maison(g,x,y,w,d,n,k,rue,bout,retour){
 const {z,detail,p,socle,box,toit,plaque}=g
 const X=x+w/2,Y=y+d/2,pt=p(X,Y)
 // Le terrain 2D ne demande que les contours. En promenade, chaque
 // bâtiment rejoint le sol à sa propre cote, y compris au droit des rampes.
 socle([[x,y],[x+w,y],[x+w,y+d],[x,y+d]])
 if(!z.level)return
 const h=z.level(pt[0],pt[1])-pt[2]
 const haut=n*3.13+.48,H=h+haut,r=Math.min(d*.42,rue?4.7:3.3),pente=toits[k]
 box(X,Y,h-3,w,d,haut+3,enduits[k])
 if(retour){
  // Ailes de cour à faîtage perpendiculaire au quai.
  const a=p(x,y,H),b=p(x+w,y,H),e=p(x,y+d,H),f=p(x+w,y+d,H)
  const l=p(X,y,H+3.1),m=p(X,y+d,H+3.1)
  z.quad(a,l,m,e,pente);z.quad(l,b,f,m,ardoise)
  z.tri(a,b,l,enduits[k]);z.tri(f,e,m,enduits[k])
 }else toit(X,Y,H,w,d+.28,r,pente,bout)
 if(!detail)return
 const nombre=Math.max(2,Math.round(w/3.15))
 for(const cote of [-1,1]){
  const face=Y+cote*(d*.5+.026)
  const commerce=rue&&cote<0&&k!==4
  const uv=travee(g,k,n,commerce)
  for(let i=0;i<nombre;i++){
   const centre=x+(i+.5)*w/nombre
   if(uv)plaque(centre,face,h,0,w/nombre,haut,enduits[k],uv)
   else for(let j=0;j<n;j++)plaque(centre,face,h+.64+j*3.13,0,commerce&&!j?2.45:1.28,1.93,verre)
  }
  plaque(x+w*.5/nombre,face+cote*.055,h-.22,0,1.24,2.85,0x5c4237)
 }
 if(!retour){
  box(X,Y,H-.29,w,d+.24,.25,pierre)
  const sommet=H+r
  box(x+w*.72,Y+.65,sommet-1.6,.89,.53,2.27,0xac634a)
  if(detail===2){
   box(x+w*.72,Y+.65,sommet+.64,1,.65,.16,0x673c32)
   if(rue)for(let i=1;i<nombre;i+=2){
    const a=x+(i+.16)*w/nombre
    box(a,y+.83,H-.04,1.37,1.36,1.75,pierre)
    plaque(a,y+.126,H+.15,0,.98,1.31,verre)
    toit(a,y+.88,H+1.71,1.55,1.68,.74,ardoise,false)
   }
  }
 }
 if(detail===2&&bout){
  const u=x+(bout<0?-.04:w+.04)
  for(let j=0;j<n;j++)for(let v=1.6;v<d-1;v+=3.15)
   plaque(u,y+v,h+.69+3.13*j,Math.PI/2,1.17,1.84,verre)
 }
}

export function ligny(plan){
 const [X,Y]=plan([-.5597841,47.4717158])
 return rangs.map(([nom,groupes],i)=>{
  const pieces=[]
  for(const [a,y,lots] of groupes){
   let x=a
   for(const [j,[w,d,n]] of lots.entries()){
    pieces.push([x,y,w,d,n,(i+2*j)%5,y<25,j===0?-1:j===lots.length-1?1:0,d>1.4*w])
    x+=w
   }
  }
  const u=(Math.min(...pieces.map(([x])=>x))+Math.max(...pieces.map(([x,,w])=>x+w)))/2
  const v=(Math.min(...pieces.map(([,y])=>y))+Math.max(...pieces.map(([,y,,d])=>y+d)))/2
  for(const b of pieces){b[0]-=u;b[1]-=v}
  const empreintes=pieces.map(([x,y,w,d])=>[x+w/2,y+d/2,w,d])
  const r=Math.ceil(Math.max(...empreintes.map(([x,y,w,d])=>Math.hypot(Math.abs(x)+w/2,Math.abs(y)+d/2))))+1
  return {id:'ligny-'+nom,xy:[X+u*c-v*s,Y+u*s+v*c],a:angle,r,debut:1900,fin:1970,empreintes,
   dessiner(g){for(const b of pieces)maison(g,...b)}}
 })
}
