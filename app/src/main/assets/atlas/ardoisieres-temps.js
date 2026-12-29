// Les carreaux d'extraction de Trélazé. Repère centré sur l'axe du puits.
// X va du puits vers les machines. Y suit l'axe des molettes. En mètres.
// Les dates sont les seuils de la visite, sauf la pose de Monthibert 7.
// Sources et incertitudes par site dans versions/controles/Epoques/Ardoisieres.md.
const gris=0x465467,ardoise=0x374658,tole=0x8895a1,ocre=0xc6ac88,
      brique=0xa6664a,beton=0xb6b0a4,laiton=0xd4984b,verre=0x507585,ombre=0x263646
const signes=[-1,1]
const rectangle=(x,y,w,d)=>[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]]

function atelier(g,[x,y,l,d,h,n=1,teinte=ocre]){
 const {box,toit,socle,detail}=g
 socle(rectangle(x,y,l,d))
 box(x,y,-1.7,l,d,2.52,gris)
 box(x,y,.82,l,d,h-.82,teinte)
 // Travées parallèles avec lanternons sur les plus grands ateliers.
 const largeur=d/n
 for(let i=0;i<n;i++){
  const t=y-d/2+(i+.5)*largeur
  toit(x,t,h,l+.5,largeur+.08,Math.min(2.6,.24*largeur),i%2?gris:ardoise,false)
  if(detail&&l>13&&largeur>6)box(x,t,h+Math.min(2.6,.24*largeur)-.23,l*.7,1.3,.51,tole)
 }
 if(!detail)return
 const trav=Math.max(2,Math.round(l/4.2)),pas=l/trav
 for(const s of signes){
  const v=y+d/2*s
  for(let i=0;i<trav;i++){
   const u=x-l/2+pas*(i+.5)
   box(u,v,h*.31,pas*.58,.17,h*.48,verre)
   if(detail===2){
    box(u+pas*.5,v,.6,.23,.38,h-.6,brique)
    box(u,v,h*.3,.1,.23,h*.49,tole)
    box(u,v,h*.8,pas*.7,.32,.17,brique)
   }
  }
  box(x+s*l*.5,y,0, .28,Math.min(3.9,d*.57),Math.min(4.5,h*.81),ombre)
 }
}

function molette(g,v,h,r){
 const {detail,bar}=g
 // Profil ouvert de la gorge et rayons. Le nombre de facettes suit le zoom.
 const n=detail===2?20:10
 const p=i=>[r*Math.cos(Math.PI*2*i/n),v,h+r*Math.sin(Math.PI*2*i/n)]
 for(let i=0;i<n;i++){
  bar(p(i),p(i+1),.115,ardoise,4)
  if(i%2===0)bar([0,v,h],p(i),.062,gris,4)
 }
 bar([0,v-.23,h],[0,v+.23,h],.29,laiton,7)
}

function charpente(g,s,an,liee){
 const {box,bar,toit,detail,socle,nom}=g
 const {h,w,d,fer:k,pied:p,toiture}=s
 const x=w/2,y=d/2,haut=h-5,r=Math.min(d*.254,1.71)
 const nu=!toiture&&an>=2000
 socle(rectangle(0,0,w+.3,d+.3))
 box(0,0,-1.7,w+.7,d+.7,2.1,beton)
 box(0,0,.4,w*.76,d*.63,.24,ombre)
 if(an<=1980){
  box(0,0,.4,w+.28,d+.2,3.8,gris)
  for(const a of signes)box(0,a*(y+.17),.4,w*.61,.22,3.36,ombre)
 }
 // Quatre montants, deux jambes de force et leurs dés d'ancrage.
 for(const a of signes){
  for(const b of signes){
   box(a*x,b*y,0,.78,.78,1.14,beton)
   box(a*x,b*y,.55,.3,.3,h-1.24,k)
  }
  box(p,a*(y+.93),-.76,1.62,1.62,1.76,beton)
  bar([p,a*(y+.93),.88],[x,a*y,haut],.34,k,5)
  if(s.id==='monthibert-7'){
   // Le nouveau portique de 1976 a un deuxième étage en console.
   bar([p+.26,a*(y+.93),1.2],[x,a*y,haut-3.85],.28,k,5)
   box(0,a*y,haut-4.1,w+.8,.37,.45,k)
   box(a*x,0,haut-4.1,.37,d+.8,.45,k)
  }
  if(detail){
   bar([p-.9,a*(y+.93),.88],[x-.42,a*y,haut],.134,k,4)
   bar([x,a*y,haut*.49],[(x+p)/2,a*(y+.46),haut*.5],.15,k,4)
  }
 }
 const etages=detail?Math.max(3,Math.round(haut/4.4)):2
 for(let i=0;i<etages;i++){
  const bas=.65+(haut-.65)*i/etages,sommet=.65+(haut-.65)*(i+1)/etages
  for(const a of signes){
   box(a*x,0,sommet-.12,.2,d,.24,k)
   box(0,a*y,sommet-.12,w,.2,.24,k)
   if(detail||a===1){
    bar([-x,a*y,bas],[x,a*y,sommet],.105,k,4)
    bar([a*x,-y,bas],[a*x,y,sommet],.105,k,4)
   }
   if(detail===2){
    bar([x,a*y,bas],[-x,a*y,sommet],.09,k,4)
    bar([a*x,y,bas],[a*x,-y,sommet],.09,k,4)
   }
  }
  if(detail===2){
   const b=i%2?1:-1
   box(-x-.67,0,bas,1.1,d,.115,gris)
   bar([-x-.64,-b*y,bas],[-x-.64,b*y,sommet],.2,tole,4)
   bar([-x-1.08,-b*y,bas+1],[-x-1.08,b*y,sommet+1],.047,k,4)
  }
 }
 box(0,0,haut-.25,w+1.24,d+1.14,.36,k)
 if(s.id==='monthibert-7'){
  box(1.48,0,h-.86,w+4.9,d+1.56,.36,k)
  box(1.48,0,h-.49,w+5,d+1.66,.08,tole)
  for(const a of signes)bar([x,a*y,h-2.42],[x+2.86,a*y,h-.86],.115,k,4)
 }else if(!nu)toit(0,0,h-.68,w+1.7,d+1.63,.88,toiture||ardoise,false)
 else for(const a of signes){
  bar([-x-.4,a*y,h-.78],[0,a*y,h+.19],.13,k,4)
  bar([0,a*y,h+.19],[x+.4,a*y,h-.78],.13,k,4)
  box(a*x,0,h-.89,.2,d+.7,.24,k)
 }
 if(!detail)return
 if(s.id!=='monthibert-7')box(0,0,h+.04,.25,d+.53,.24,k)
 if(s.id==='hermitage-8-bis'||s.id==='hermitage-6'){
  // Montants inclinés avec réseau de croisillons visible sur la carte de l'Hermitage.
  for(const a of signes){
   const f=t=>[p+(x-p)*t,a*(y+.93-.93*t),.88+t*(haut-.88)]
   for(let j=0;j<7;j++){
    const u=f(j/7),v=f((j+1)/7)
    if(j%2)u[0]-=.78
    else v[0]-=.78
    bar(u,v,.095,k,4)
   }
  }
 }
 const axe=haut+.29+r
 bar([0,-y,axe],[0,y,axe],.165,k,6)
 for(const a of signes){
  molette(g,a*y*.42,axe,r)
  // Les câbles relient le tambour de la salle d'extraction au sommet des molettes.
  if(liee){
   bar([.57*r,a*y*.42,axe+.83*r],[liee[0]-.43*liee[2],liee[1]+a*y*.42,liee[4]*.64],.054,ombre,4)
   bar([-r,a*y*.42,axe],[-r,a*y*.42,.65],.044,ombre,4)
  }
  if(detail===2){
   box(0,a*(y+.47),haut+1.12,w+1.18,.065,.09,tole)
   box(a*(x+.48),0,haut+1.12,.065,d+1.01,.09,tole)
   for(let j=0;j<=4;j++){
    box((j-2)*(x+.5)/2,a*(y+.47),haut,.063,.063,1.16,tole)
    box(a*(x+.48),(j-2)*(y+.48)/2,haut,.063,.063,1.16,tole)
   }
  }
 }
 if(an<=1980)nom(s.plaque,0,y+.34,3.48,w*.91,.72)
}

// Position et dimensions de chaque salle reportées dans le repère du puits.
// Un lot par état attesté, pour retirer uniquement les emprises encore occupées.
const puits=[
 {id:'fresnais-25',plaque:'FRESNAIS 25',p:[-.4966915,47.4516023],a:201,
  h:24,w:7.3,d:7.5,fer:gris,pied:14,
  lots:[
   [1950,false,[[27,3,20,10,6],[12,-32,14,9,5]]],
   [1965,true,[[27,3,20,10,6],[12,-32,14,9,5],[-8,16,10,10,4.7]]],
   [1980,true,[[20,4,11,7,5],[-8,16,10,10,4.7]]],
   [2000,true,[]]]},
 {id:'fresnais-26',plaque:'FRESNAIS 26',p:[-.4948461,47.4517582],a:31,
  h:25,w:7,d:7.4,fer:0x47535d,pied:13,toiture:gris,
  lots:[[1950,false,[[24,3,14,11,5.6]]],
        [1965,true,[[24,3,14,11,5.6],[42,0,18,19,6,2,beton]]]]},
 {id:'monthibert-3',plaque:'MONTHIBERT 3',p:[-.4739302,47.4435813],a:-71,
  h:22.3,w:7.6,d:7.4,fer:0x384554,pied:12.4,
  lots:[[1950,true,[[28,0,14,12,6.6],[42,0,13,16,6.3,2],[-24,-28,11,9,4.9]]],
        [1980,true,[[28,0,14,12,6.6],[39,0,6,14,4.4]]]]},
 {id:'monthibert-7',plaque:'MONTHIBERT 7',p:[-.4719239,47.4424421],a:-73,
  h:25,w:7.7,d:7.4,fer:0xad4836,pied:14,toiture:0xa84937,
  lots:[[1950,false,[[6,30,17,13,6.1]]],
        [1976,true,[[32,-1,13,20,6.6,1,beton],[-16,34,32,8,4.8]]],
        [2010,true,[[32,-1,13,20,6.6,1,beton],[-16,34,32,8,4.8],[4,7,10,4,4.7,1,tole]]]]},
 {id:'champ-robert',plaque:'CHAMP ROBERT',p:[-.5032039,47.4593609],a:-154,
  h:22,w:6.7,d:6.4,fer:gris,pied:13.6,
  lots:[[1965,true,[[30,9,14,12,5.7],[35,-19,10,29,5.5],[30,-34,14,9,4.7],[-8,6,7,12,4.2]]],
        [2000,true,[[-8,6,7,12,4.2]]]]},
 {id:'grand-maison',plaque:'GRAND MAISON',p:[-.4705399,47.4470314],a:-71,
  h:21.3,w:6.9,d:7.4,fer:0x574d46,pied:10.7,toiture:ardoise,
  lots:[[1965,true,[[18,0,11,9,5.5],[0,-14,8,11,4.6],[-22,0,8,20,4.6],[-23,20,10,10,5.4]]],
        [2000,true,[[18,0,11,9,5.5],[0,-14,8,11,4.6]]]]},
 {id:'hermitage-6',plaque:'HERMITAGE 6',p:[-.4793805,47.4486204],a:104,
  h:22.8,w:7,d:6.6,fer:0x724b41,pied:14.5,
  lots:[[1950,true,[[43,0,15,14,7],[35,-12,10,8,4.7],[63,7,21,9,5.5],[54,15,12,8,5.1]]],
        [2000,true,[[43,0,15,14,7],[35,-12,10,8,4.7],[63,7,21,9,5.5]]]]},
 {id:'hermitage-8-bis',plaque:'HERMITAGE 8 BIS',p:[-.4806894,47.4454533],a:-66,
  h:24,w:7.5,d:7.1,fer:0x66787b,pied:13.1,
  lots:[[1950,true,[[40,-13,28,12,7],[-2,21,13,10,5.7],[-16,-23,10,49,6.7,4]]],
        [1980,true,[[40,-13,28,12,7],[-2,21,13,10,5.7]]],
        [2010,true,[[-2,21,13,10,5.7]]]]}
]

export function ardoisieres(plan){
 return puits.flatMap(s=>s.lots.map(([debut,tour,ateliers],i)=>{
  const emprises=ateliers.map(a=>a.slice(0,4))
  if(tour)emprises.push([0,0,s.w+.55,s.d+.55])
  const r=Math.ceil(Math.max(19,...emprises.map(([u,v,l,d])=>Math.hypot(u,v)+Math.hypot(l,d)*.5)))+3
  return {id:s.id+'-'+debut,xy:plan(s.p),a:s.a,r,debut,fin:s.lots[i+1]?.[0]??2011,
   empreintes:emprises,dessiner(g,an){
    for(const a of ateliers)atelier(g,a)
    const salle=ateliers[0]
    if(tour)charpente(g,s,an,an<=1980&&salle?.[0]>s.pied?salle:null)
   }}
 }))
}
