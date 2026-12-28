// Géométrie des bifurcations et des traversées de tablier.
// Stations dans les coordonnées locales de l'Atlas (mètres, y vers le sud).
const sat=t=>Math.max(0,Math.min(1,t))
const adoucir=t=>(t=sat(t),t*t*(3-2*t))
const s=p=>p.l??p.s
const route=r=>r.k>=3&&!r.rail
const anneau=new Set([4607726,188954620,188954623])
const jm=629275889,bc=629103823
const bifurcations=new Map([
 // Au noeud commun, les rives des deux branches doivent être exactement
 // celles de la section amont. [x,y,tangente du tronc, demi-largeur,
 // déport de la branche, distance de raccord, sens du chemin].
 [26495121,[-598.55,-34.31,.86655,.49909,1.25,-3.75,16,-1]],
 [629149382,[-598.55,-34.31,.86655,.49909,3.75,1.25,22,1]],
 [66395309,[673.47,-2129.01,.69288,.72105,3,1.5,10,1]],
 [334649033,[673.47,-2129.01,.69288,.72105,1.5,-3,9,-1]],
 [629098648,[75.05,-848.54,.83767,.54618,3,1.5,7,1]],
 [629098649,[75.05,-848.54,.83767,.54618,1.5,-3,6.6,-1]]
])
const troncs=new Map([[1280797266,[-.86655,-.49909]],[553857704,[-.83767,-.54618]],[97553947,[.69288,.72105]]])
const courbe=new Set([4682791,334649034,66395343,66395356,608678196,629149383,629275881,629275883])
const recale=r=>bifurcations.has(r.id)||anneau.has(r.id)||courbe.has(r.id)||troncs.has(r.id)
function axe(q,u,v){
 if('l'in q){q.dx=u;q.dy=v;q.skew=0}
 else{q.u=u;q.v=v;q.k=0}
}
// Ne pas altérer les axes OSM sources. La caméra, le plan et la coupe
// consomment les mêmes sections corrigées, dans leurs référentiels propres.
export function emprisePont(r,line){
 if(!recale(r)||r.kind!=='bridge'&&r.kind!=='apron')return line
 const L=s(line.at(-1)),acces=r.kind==='apron'
 if(anneau.has(r.id)){
  return line.map(p=>{
   const dx=p.x-708.6,dy=p.y+2097.8,R=Math.hypot(dx,dy),u=dx/R,v=dy/R
   const f=acces?1-adoucir(s(p)/L):1
   const q={...p,x:p.x+u*(23.56-R)*f,y:p.y+v*(23.56-R)*f,w:p.w+(4.2-p.w)*f}
   const d=acces&&r.back?-1:1
   let x=d*v*f+(p.dx??p.u)*(1-f),y=-d*u*f+(p.dy??p.v)*(1-f)
   const n=Math.hypot(x,y)||1
   axe(q,x/n,y/n)
   return q
  })
 }
 if(acces)return line
 // La bretelle ne se prolonge pas jusqu'à l'axe du giratoire. L'arrêter
 // sous l'anneau pour qu'une différence de dévers ne crée pas une pointe.
 if(r.id===629275883||r.id===629275881){
  const debut=r.id===629275881
  const i=debut?0:line.length-1
  const a=line[i],b=line[debut?1:i-1]
  const q={...a,x:a.x+(b.x-a.x)*.69,y:a.y+(b.y-a.y)*.69}
  return line.map((p,j)=>j===i?q:p)
 }
 const tronc=troncs.get(r.id)
 if(tronc)return line.map((p,i)=>{
  if(i!==(r.id===97553947?line.length-1:0))return p
  const q={...p};axe(q,...tronc);return q
 })
 const def=bifurcations.get(r.id)
 if(def)return line.map(p=>{
  const [x,y,u,v,w,d,len,dir]=def,t=dir>0?s(p):L-s(p)
  const f=1-adoucir(t/Math.min(len,L)),q={...p}
  q.x+=(x+t*u-d*v-p.x)*f
  q.y+=(y+t*v+d*u-p.y)*f
  q.w+=(w-p.w)*f
  const a=u*dir*f+(p.dx??p.u)*(1-f),b=v*dir*f+(p.dy??p.v)*(1-f),n=Math.hypot(a,b)||1
  axe(q,a/n,b/n)
  return q
 })
 return line
}
const normal=(p,d)=>[p.x+((p.skew??p.k??0)*(p.dx??p.u)-(p.dy??p.v))*d,p.y+((p.skew??p.k??0)*(p.dy??p.v)+(p.dx??p.u))*d]
const cle=(x,y)=>(x>>4)*65536+(y>>4)
function indexer(rows,profil){
 const grille=new Map()
 for(const r of rows){
  if(!route(r)||!['bridge','apron'].includes(r.kind)||r.doublon)continue
  const ligne=profil(r)
  for(let i=1;i<ligne.length;i++){
   const a=ligne[i-1],b=ligne[i],dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)
   if(n<.01)continue
   const seg={a,b,u:dx/n,v:dy/n,n,r},w=Math.max(a.w,b.w)+1.2
   for(let x=Math.floor((Math.min(a.x,b.x)-w)/16);x<=Math.floor((Math.max(a.x,b.x)+w)/16);x++)
    for(let y=Math.floor((Math.min(a.y,b.y)-w)/16);y<=Math.floor((Math.max(a.y,b.y)+w)/16);y++){
     const k=x*65536+y
     if(!grille.has(k))grille.set(k,[])
     grille.get(k).push(seg)
    }
  }
 }
 return (x,y,z,origine,marge)=>{
  const voisins=grille.get(cle(x,y))
  if(voisins)for(const {a,b,u,v,n,r}of voisins){
   if(r===origine)continue
   const t=(x-a.x)*u+(y-a.y)*v,h=t/n
   if(t<-.28||t>n+.28||z!=null&&Math.abs(z-a.z-(b.z-a.z)*h)>1.05)continue
   if(Math.abs((x-a.x)*v-(y-a.y)*u)<a.w+(b.w-a.w)*h+marge)return true
  }
  return false
 }
}
// Découper en intervalles d'abscisse de la ligne, indépendants du zoom.
// Un garde-corps est interrompu dès qu'un point de sa section entre dans
// le gabarit d'une autre chaussée au même niveau, jamais au niveau inférieur.
export function conflitsPonts(rows,profil){
 // Les sous-ensembles transférés au worker emportent déjà les intervalles
 // établis sur le réseau complet, y compris ceux vides.
 if(!rows.some(r=>r.kind==='bridge'&&!r.verifiePont))return
 const conflit=indexer(rows,profil)
 for(const r of rows){
  if(r.kind==='bridge')r.verifiePont=true
  const mur=r.kind==='wall',doux=(r.kind==='bridge'||r.kind==='apron')&&!route(r)&&!r.rail
  if(!mur&&!doux&&r.kind!=='deck'&&(r.kind!=='bridge'||r.shared))continue
  if(r.masquePont)continue
  const ligne=profil(r)
  const coupes=[[],[],[]]
  for(let i=1;i<ligne.length;i++){
   const a=ligne[i-1],b=ligne[i],A=s(a),B=s(b)
   for(const d of mur?[0]:doux?[-1,0,1]:[-1,1]){
    if(d&&(r.shared||r.kind==='apron'))continue
    const [x,y]=normal(a,d*(a.w-.11)),[X,Y]=normal(b,d*(b.w-.11))
    const n=Math.max(2,Math.ceil(Math.hypot(x-X,y-Y)/.52))
    for(let j=0;j<n;j++){
     const t=(j+.5)/n
     if(conflit(x+(X-x)*t,y+(Y-y)*t,mur?null:a.z+(b.z-a.z)*t,r,mur?.69:d?.24:.05)){
      coupes[d+1].push([A,B]);break
     }
    }
   }
  }
  if(coupes.some(a=>a.length))r.masquePont=coupes
 }
}
export function librePont(r,d,t){
 return !r.masquePont?.[d+1].some(([a,b])=>t>=a&&t<=b)
}
// Le passage sur la bretelle de rive appartient au plan de chaussée au
// sol. Conserver ses bandes, sans dérouler une seconde rampe piétonne.
export const pieceLibre=(r,a,b)=>!(r.kind==='apron'&&r.id===990069651)&&librePont(r,0,(s(a)+s(b))*.5)
export function dejaSurPont(index,r){
 const a=index.get(r.id)
 if(!a){index.set(r.id,[r]);return false}
 if(a.some(t=>t.w===r.w&&t.d===r.d&&t.xy.length===r.xy.length&&
  t.xy.every(([x,y],i)=>x===r.xy[i][0]&&y===r.xy[i][1])))return true
 a.push(r)
 return false
}
export function sansCoins(r){
 return r.kind==='bridge'&&(recale(r)||!!r.masquePont?.[1].length)
}
export function enJonction(r,a,b,j,bord){
 if(r.kind==='apron')return bord&&[629149383,629149382,608678196,629098648,629098649].includes(r.id)
 if(r.kind!=='bridge')return false
 if(r.id===629275883&&s(a)>10||r.id===629275881&&s(a)<10)return true
 if(r.id===629149382&&s(a)>19&&s(a)<29||r.id===66395309&&s(a)>7||r.id===334649034&&s(a)<2)return true
 if(anneau.has(r.id))return !bord||j!==0
 if(courbe.has(r.id)&&r.id!==629275883&&r.id!==629275881)return bord
 if(bifurcations.has(r.id)&&bord)return true
 return false
}
// Feux des traversées de Basse-Chaîne. Les tiges sont posées sur les
// refuges et perrés, sans altérer la position réutilisée par l’index.
const retraits=new Map([
 ['w981192645:p199:1',[-568.88,-17.07]],
 ['w981192645:p199:-1',[-576.56,-12.1]],
 ['w1280797268:p549:1',[-567.15,-25.25]],
 ['w1280797268:p549:-1',[-569.43,-19.29]]
])
export function feuPont(r){
 const p=retraits.get(r.id)
 if(!p)return r
 const dx=p[0]-r.xy[0][0],dy=p[1]-r.xy[0][1]
 const [x,y,a,b]=r.bounds
 return {...r,xy:[p,...r.xy.slice(1)],bounds:[x+dx,y+dy,a+dx,b+dy]}
}
// Bandes mesurées sur la BD ORTHO. Chaque paire d'extrémités est projetée
// sur le profil de la voie supérieure, sans capter la D323 en contrebas.
export const traversees=[
 [jm,[678.4,-2115.7],[686.3,-2125.5],2.65],
 [jm,[709,-2129.3],[715.1,-2126.5],2.45],
 [jm,[679.4,-2082.7],[682.8,-2080.9],2.48],
 [bc,[-577.1,-13.1],[-567.5,-24.4],2.7],
 [bc,[-568.7,-20.3],[-562.3,-23.9],2.2],
 [bc,[-574.6,-6.8],[-572.1,-5.7],2.6]
]
export function zebrasPonts(items,emit){
 if(!items.some(({r})=>r.group===bc||r.group===jm))return
 for(const [g,[x,y],[X,Y],w]of traversees){
  const n=Math.hypot(X-x,Y-y),u=(X-x)/n,v=(Y-y)/n
  for(let t=.5;t<n-.25;t+=1.02){
   const a=x+t*u,b=y+t*v
   let best=Infinity,centre
   for(const {r,line}of items){
    if(r.group!==g||!route(r)||r.kind!=='bridge')continue
    for(let i=1;i<line.length;i++){
     const p=line[i-1],q=line[i],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)
     if(l<.01)continue
     const f=sat(((a-p.x)*dx+(b-p.y)*dy)/(l*l))
     const d=Math.hypot(a-p.x-f*dx,b-p.y-f*dy)
     if(d>=best||d>p.w+(q.w-p.w)*f-.08)continue
     best=d;centre=[p.z+f*(q.z-p.z),(q.z-p.z)/(l*l),dx,dy]
    }
   }
   if(!centre)continue
   const [z,h,dx,dy]=centre
   const P=(m,k)=>{
    const ax=m*.245*u-k*v*w*.5,ay=m*.245*v+k*u*w*.5
    return [a+ax,b+ay,z+.084+(ax*dx+ay*dy)*h]
   }
   emit(P(-1,-1),P(1,-1),P(1,1),P(-1,1),0xfffaeb)
  }
 }
}
