// Les trois moteurs partagent les mêmes profils XY. Les altitudes viennent de
// la caméra active (relief, coupe ou promenade) et ne sont jamais mises en cache.
import {famille,commun,gabarit} from './profils-tunnels.js'
import {emprisePont,conflitsPonts,librePont,enJonction,sansCoins} from './carrefours-ponts.js'
const liens=new WeakMap(),lignes=new WeakMap()
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const idPoint=p=>p[0]+';'+p[1]
export const bitumePont=r=>r.id===629275883||r.id===629275881?0x9aa8b0:r.k===8?0x63768a:r.k===7?0x72879a:0x9aa8b0
export const couleurPont=r=>r.rail==='rail'?0x92867c:r.rail?0xb6b8aa:r.k>=3?bitumePont(r):r.k===0?0xe4d9c6:0xd7d2c7
const acces=r=>r.kind==='apron'
const fin=(r,i)=>i===r.xy.length-1
const axe=(r,i)=>i===0?r.axis:fin(r,i)?r.lastAxis:null
function origine(r,i,j){
 const [x,y]=r.xy[i],[X,Y]=r.xy[j],n=Math.hypot(X-x,Y-y)||1
 return [(X-x)/n,(Y-y)/n]
}
export function profilPlan(r){
 let line=lignes.get(r)
 if(line)return line
 let l=0
 line=r.xy.map(([x,y],i)=>{
  let dx,dy
  if(i)l+=Math.hypot(x-r.xy[i-1][0],y-r.xy[i-1][1])
  const dir=axe(r,i)
  if(dir)[dx,dy]=dir
  else{
   const [u,v]=i?origine(r,i,i-1):[0,0],[a,b]=fin(r,i)?[0,0]:origine(r,i,i+1)
   const n=Math.hypot(a-u,b-v)||1
   dx=(a-u)/n;dy=(b-v)/n
  }
  return {x,y,l,dx,dy,z:r.z?.[i]??0,w:(r.widths?.[i]||r.w)*.5,skew:r.skew?.[i]||0}
 })
 lignes.set(r,line)
 return line
}
export function rive(p,d,h=0){
 const u=p.dx??p.u,v=p.dy??p.v,k=p.skew??p.k??0
 return [p.x+(u*k-v)*d,p.y+(v*k+u)*d,p.z+h]
}
const l=p=>p.l??p.s
const point=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])]
const lift=(p,h)=>[p[0],p[1],p[2]+h]
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
function echantillon(line,s,offset){
 let i=1
 while(i<line.length-1&&l(line[i])<s)i++
 const a=line[i-1],b=line[i],t=clamp((s-l(a))/(l(b)-l(a)||1),0,1)
 return point(rive(a,offset(a)),rive(b,offset(b)),t)
}
// Index de topologie calculé au chargement du fichier complémentaire, une fois.
// Un raccord a son abscisse 0 du côté du pont, même en amont du sens de l'axe.
export function preparerOuvrages(rows){
 const ponts=new Map(),dalles=new Map(),voisins=new Map(),points=new Map()
 const entrees=new Set(),chaussees=new Set()
 const audit={axes:0,tabliers:0,raccords:0,jonctions:0,interieurs:0,branches:0,directs:0,ailes:0,interrompus:0}
 for(const r of rows){
  if(r.kind==='tunnel'){
   if(r.start)entrees.add(idPoint(r.xy[0]))
   if(r.end)entrees.add(idPoint(r.xy.at(-1)))
  }
  if(r.kind==='road'&&r.z)chaussees.add(r.id)
  if(r.kind==='deck'){dalles.set(r.id,r);audit.tabliers++}
  else if(r.kind==='bridge'){
   ponts.set(r.id,r);audit.axes++
   for(const i of [0,r.xy.length-1]){
    if(!(i?r.jointEnd:r.jointStart))continue
    const key=idPoint(r.xy[i])
    if(!points.has(key))points.set(key,[])
    audit.jonctions++
   }
  }else if(!acces(r)&&!r.ramp)continue
  liens.set(r,{ailes:[],coins:[],coupes:[[],[]]})
 }
 for(const r of rows){
  if(acces(r)&&chaussees.has(r.to))r.profilAval=true
  if(!r.ramp)continue
  if(entrees.has(idPoint(r.xy[0])))r.basAmont=true
  if(entrees.has(idPoint(r.xy.at(-1))))r.basAval=true
 }
 for(const r of ponts.values()){
  const line=profilPlan(r)
  for(let i=0;i<line.length;i++){
   const list=points.get(idPoint(r.xy[i]))
   if(!list)continue
   const p=line[i]
   if(i&&i<line.length-1)audit.interieurs++
   for(const sign of [-1,1]){
    if(!line[i+sign])continue
    const [u,v]=origine(r,i,i+sign)
    list.push({r,i,p,u,v,sign,angle:Math.atan2(v,u)})
   }
  }
 }
 for(const group of points.values()){
  group.sort((a,b)=>a.angle-b.angle)
  if(group.length===2)audit.directs++
  else audit.branches++
  for(let i=0;i<group.length;i++){
   const A=group[i],B=group[(i+1)%group.length]
   if(A.r===B.r||Math.abs(A.p.z-B.p.z)>.22)continue
   const a=rive(A.p,A.sign*A.p.w),b=rive(B.p,-B.sign*B.p.w)
   // Raccord angulaire entre les deux seules rives voisines, sans un disque
   // qui déborde sur le talus. Les sections simples coïncident déjà.
   if(distance(a,b)>.008&&A.u*B.u+A.v*B.v<.88){
    liens.get(A.r).coins.push({i:A.i,a,b})
   }
   if(group.length<3)continue
   // Ne pas fermer une bifurcation par une glissière traversant l’autre voie.
   for(const [p,q,d]of [[A,B,A.sign],[B,A,-B.sign]]){
    const c=p.u*q.v-p.v*q.u
    if(Math.abs(c)<.13||p.r.shared||p.r.rail)continue
    if((p===A?c:-c)<=0)continue
    const delta=clamp((q.p.w+p.p.w*(p.u*q.u+p.v*q.v))/Math.abs(c)+.4,.28,10)
    const s=p.p.l
    liens.get(p.r).coupes[d>0?1:0].push([Math.min(s,s+delta*p.sign),Math.max(s,s+delta*p.sign)])
    audit.interrompus++
   }
  }
 }
 for(const r of rows)if(acces(r)){
  const b=ponts.get(r.id)
  if(!b)continue
  audit.raccords++
  const longueur=profilPlan(b).at(-1).l
  r.span=longueur
  const support=b.shared?dalles.get(b.group):b
  if(!support||r.landing||r.between)continue
  if(!voisins.has(support))voisins.set(support,[])
  voisins.get(support).push({r,b})
 }
 // Chaque coin extérieur d'un tablier reçoit le meilleur raccord dans la
 // direction sortante. Les tronçons partagés ne créent pas de garde-corps interne.
 for(const [d,options]of voisins){
  const line=profilPlan(d)
  for(const [i,signe]of [[0,-1],[line.length-1,1]]){
   const p=line[i]
   if(!i&&!d.start||i&&!d.end)continue
   for(const side of [-1,1]){
    if(d.kind!=='deck'&&(side<0?d.edgeL:d.edgeR)===false)continue
    let best=Infinity,choix
    const coin=rive(p,side*p.w)
    for(const {r,b}of options){
     const way=profilPlan(r),a=way[0],L=way.at(-1).l
     if(L<2.1||Math.abs(p.z-a.z)>.86)continue
     const dot=p.dx*a.dx+p.dy*a.dy
     if(dot*signe<.84)continue
     const dir=side*signe,u=rive(a,dir*a.w)
     const delta=(coin[0]-u[0])*a.dx+(coin[1]-u[1])*a.dy
     const ecart=(coin[1]-u[1])*a.dx-(coin[0]-u[0])*a.dy
     if(Math.abs(ecart)>Math.max(3,Math.min(5,a.w))||Math.abs(delta)>Math.max(7,p.w*1.6))continue
     const début=Math.max(0,delta),fin=Math.min(L-.08,début+(r.rail?8:r.k>=7?12:r.k>=3?6:3))
     if(fin-début<1.6)continue
     const score=Math.abs(ecart)+Math.abs(delta)*.18+(1-dot*signe)*2
     if(score>=best)continue
     best=score
     choix={d,i,side,dir,début,fin,delta,ecart,b,r}
    }
    if(choix){liens.get(choix.r).ailes.push(choix);audit.ailes++}
   }
  }
 }
 if(rows.some(r=>routier(r)&&!r.longAcces&&r.to))partagerAcces(rows)
 verifierPiles(rows,dalles)
 conflitsPonts(rows,profilUtile)
 return audit
}
export const liaison=r=>liens.get(r)
// Variante historique sans changement de coordonnées ni de profil.
// La copie garde les jonctions calculées sur la géométrie commune.
export function varianteOuvrage(r,attributs){
 const v={...r,...attributs}
 if(liens.has(r))liens.set(v,liens.get(r))
 return v
}
export function riveLibre(r,d,s){
 const liste=liens.get(r)?.coupes[d>0?1:0]
 return librePont(r,d,s)&&!liste?.some(([a,b])=>s>=a&&s<=b)
}
// La ligne d’arrêt d’urgence et les séparateurs sont construits sur les mêmes
// bords que le revêtement. Les tirets traversent le joint sans repartir à zéro.
export function marquesPont(r,a,b,echelle,emit,hauteur=.064,sombre=false){
 if(r.doublon||r.rail||r.marking===false||r.k<3||r.w<3.2)return
 const n=r.n||1,rapide=r.k>=7,large=r.k===8&&!r.link&&r.one&&r.w>=n*3.35+1.4
 const inverse=r.reverse||false,ext=inverse?0:n
 const S=l(a),L=l(b),ds=L-S
 if(ds<.001)return
 const signe=acces(r)&&r.back?-1:1,origine=acces(r)&&!r.back?r.span||0:0
 for(let j=0;j<=n;j++){
  const bau=large&&j===ext,bord=j===0||j===n
  if(enJonction(r,a,b,j,bord)||bord&&r.k<5&&!sombre)continue
  if(r.retrait!=null&&S>=r.retrait)continue
  if(!bord&&r.voiesSol<n&&j>=r.voiesSol&&S>(r.longAcces||0)*.62)continue
  const fin=r.retrait==null?1:clamp((r.retrait-S)/ds,0,1)
  const w=Math.min(.39,Math.max(bau?.126:rapide?.09:.075,.36/echelle))
  function trace(p,t){
   const fondu=r.longAcces&&rapide?clamp((l(p)-r.longAcces+7)/7,0,1):0
   const marge=Math.min(rapide?.41-.07*fondu:.29,p.w*.17)
   const reserve=large?Math.min(2.05+.11*fondu,Math.max(marge,2*p.w-3.1*n-marge)):marge
   const gauche=-p.w+(inverse?reserve:marge),droite=p.w-(inverse?marge:reserve)
   return rive(p,gauche+(droite-gauche)*j/n+t,hauteur)
  }
  const A=trace(a,-w),B=trace(b,-w),C=trace(b,w),D=trace(a,w)
  const couleur=sombre&&bord?0xffac45:0xfff8e6
  if(bord&&!bau){emit(A,point(A,B,fin),point(D,C,fin),D,couleur);continue}
  const pas=bau?52:rapide?13:9.5,len=bau?39:3
  const phase=signe*origine+len*.5
  // Retrouver la phase du marquage de surface en fin d’accès, avec une
  // évolution monotone de l'abscisse. Jamais de tiret doublé au joint.
  let correction=0
  if(rapide&&r.longAcces>9&&!r.jointAcces&&r.retrait==null){
   const cible=r.sensSol>0?0:len-r.phaseSol
   const delta=cible-phase
   correction=clamp(delta-Math.round(delta/pas)*pas,-r.longAcces*.29,r.longAcces*.29)
  }
  const ratio=1+(correction?correction/r.longAcces:0),debut=S*ratio+phase,delta=ds*ratio
  for(let d=Math.floor(debut/pas)*pas;d<debut+delta;d+=pas){
   const u=Math.max(0,(d-debut)/delta),v=Math.min(fin,(d+len-debut)/delta)
   if(v>u+1e-6)emit(point(A,B,u),point(A,B,v),point(D,C,v),point(D,C,u),couleur)
  }
 }
}

// Déroule un chemin de fer, une glissière routière ou le muret d'un chemin.
// Extrémité abaissée sur le remblai. On ne prolonge ni les écrans acoustiques,
// ni les parapets pleins de maçonnerie, au-delà de leur emprise relevée.
function barriere(A,B,t,u,type,mode,emit){
 const L=distance(A,B)
 if(L<.01)return
 const dx=(B[1]-A[1])/L,dy=(A[0]-B[0])/L
 const p=(a,d,b)=>[a[0]+d*dx,a[1]+d*dy,a[2]+b]
 const w=type==='central'?.195:type==='route'?.155:.103
 const h=type==='rail'?1.16:type==='pied'?1.07:type==='central'?.83:.79
 const F=v=>h*(1-clamp((v-.72)/.28,0,1)*.86)
 const f=F(t),g=F(u)
 if(mode!=='plan'){
  if(type==='central'){
   for(const d of [-1,1])emit(p(A,.32*d,-.05),p(B,.32*d,-.05),p(B,w*d,g),p(A,w*d,f),d>0?0xc0c0b9:0x858d93)
  }else{
   const acier=type==='route'?0x74828a:0x465b68
   const e=type==='route'?.285:.095
   emit(lift(A,f-e),lift(B,g-e),lift(B,g),lift(A,f),acier)
   if(type==='rail')emit(lift(A,f*.55),lift(B,g*.55),lift(B,g*.55+.08),lift(A,f*.55+.08),acier)
   if(u<.95){
    const U=p(A,.068,-.06),V=p(A,-.068,-.06)
    emit(U,V,lift(V,f),lift(U,f),acier)
    const X=[U[0]+dy*.093,U[1]-dx*.093,U[2]]
    emit(U,X,lift(X,f),lift(U,f),0x92a1a5)
   }
  }
 }
 emit(p(A,-w,f),p(B,-w,g),p(B,w,g),p(A,w,f),mode==='plan'?0x596c73:0xe6e5d9)
}
function aile(meta,line,portee,mode,emit){
 const {d,i,side,dir,début,fin,delta,r}=meta,p=portee[i]
 if(!p)return
 const rail=r.rail==='rail',voie=r.k>=6&&!r.rail,type=rail?'rail':voie?'route':'pied'
 const bord=s=>echantillon(line,s,q=>dir*q.w)
 const A=rive(p,side*p.w),B=bord(début),C=rive(p,side*(p.w-.105))
 const D=echantillon(line,début,q=>dir*(q.w+.2))
 const k=rail?0xa9a199:r.k<3?0xd4cabb:0x8c969d
 // La section d'appui peut être oblique. Les deux côtés du même tablier
 // n'utilisent donc pas la même abscisse sur leurs voies respectives.
 const n=Math.max(3,Math.ceil((fin-début+Math.max(0,-delta))/1.86))
 let a=A,g=C,e=lift(B,-.02)
 const garde=(rail||voie||r.k<3&&!r.rail&&r.w<3.8)&&!r.link
 for(let j=1;j<=n;j++){
  const t=j/n,s=début+t*(fin-début),w=(1-t)*(1-t)*(1+2*t)
  const pointDécalé=(U,V,h)=>{
   const q=echantillon(line,s,p=>dir*(p.w+h))
   return [q[0]+(U[0]-V[0])*w,q[1]+(U[1]-V[1])*w,q[2]+(U[2]-V[2])*w]
  }
  const b=pointDécalé(A,B,0),h=pointDécalé(C,D,.2),f=lift(bord(s),-.02)
  const larg=Math.max(distance(a,e),distance(b,f))
  if(larg>.14&&meta.ecart*dir>=-.1){
   emit(lift(a,-.08),lift(b,-.08),f,e,k)
   if(mode!=='plan'){
    const U=lift(a,-.08),V=lift(b,-.08)
    emit(U,V,lift(V,-.27-.93*w),lift(U,-.27-1.08*(1-t+1/n)),j%2?0xa19e92:0xaaa79a)
    emit(lift(a,-.095),lift(b,-.095),lift(b,-.205),lift(a,-.205),0xd6d2c4)
   }
  }
  if(garde&&meta.ecart*dir>-.29)barriere(g,h,(j-1)/n,t,type,mode,emit)
  a=b;g=h;e=f
 }
}
// Les séparateurs centraux ne s'appliquent qu'aux deux chaussées opposées
// vérifiées du même ouvrage. Le point milieu suit chaque voie séparément.
function terrePlein(d,paires,mode,emit){
 if(d.k<7||paires?.length!==2||d.id===629274948)return
 const [a,b]=paires
 if(a.r.link||b.r.link||!a.r.one||!b.r.one)return
 const la=a.line,lb=b.line,L=l(la.at(-1)),M=l(lb.at(-1))
 if(L<5||M<5||Math.abs(L-M)>4)return
 const centre=(line,s)=>echantillon(line,s,()=>0)
 const A=centre(la,0),B=centre(lb,M),C=centre(lb,0)
 if(distance(A,C)<distance(A,B))return
 const mi=t=>{
  const U=centre(la,t*L),V=centre(lb,(1-t)*M)
  const largeur=distance(U,V)
  if(largeur<Math.min(a.r.w,b.r.w)*.76||largeur>(a.r.w+b.r.w)*.5+3.1||Math.abs(U[2]-V[2])>.63)return
  return point(U,V,clamp(.5+(a.r.w-b.r.w)/(4*largeur),.25,.75))
 }
 let P=mi(0)
 const n=Math.ceil(Math.max(L,M)/3)
 for(let i=1;i<=n;i++){
  const Q=mi(i/n)
  if(P&&Q)barriere(P,Q,0,0,'central',mode,emit)
  P=Q
 }
}
// Les retours des portails sont communs au plan, à la coupe et à la promenade.
export function bouche(r,p,sign,mode,emit){
 const h=gabarit(r,p),k=famille(r)
 const L=Math.min(8.5,Math.max(3,1.52*p.w))
 for(const d of [-1,1]){
  if(d<0&&commun(k))continue
  const at=(s,v,y)=>{
   const u=rive(p,d*(p.w+.25+v+.085*s),y)
   return [u[0]+sign*s*(p.dx??p.u),u[1]+sign*s*(p.dy??p.v),u[2]]
  }
  const H=t=>.28+(h+.23)*Math.max(0,1-t/L)**1.62
  for(let i=0;i<5;i++){
   const s=i*L/5,t=(i+1)*L/5
   const a=at(s,-.16,H(s)),b=at(t,-.16,H(t))
   emit(a,b,at(t,.22,H(t)),at(s,.22,H(s)),mode==='plan'?0x667882:0xd9d8c8)
   if(mode==='plan')continue
   emit(a,b,at(t,-.16,-.19),at(s,-.16,-.19),i%2?0xa1a8a7:0xadb4b4)
   emit(at(s,.22,H(s)),at(t,.22,H(t)),at(t,.22,-.19),at(s,.22,-.19),0x8d9394)
   emit(at(s,-.171,.28),at(t,-.171,.28),at(t,-.171,.41),at(s,-.171,.41),0xe5bb6a)
  }
 }
}
export function finitions(items,mode,emit){
 const index=new Map(),groupes=new Map()
 for(const {r,line}of items){
  index.set(r,line)
  if(r.kind==='bridge'&&r.shared&&r.k>=7){
   if(!groupes.has(r.group))groupes.set(r.group,[])
   groupes.get(r.group).push({r,line})
  }
 }
 for(const {r,line}of items){
  const options=liens.get(r)
  if(!options)continue
  if(r.kind==='deck')terrePlein(r,groupes.get(r.id),mode,emit)
  for(const meta of options.ailes){
   if(r.masquePont?.[1].length)continue
   const deck=index.get(meta.d)
   if(deck)aile(meta,line,deck,mode,emit)
  }
  if(sansCoins(r))continue
  for(const {i,a,b}of options.coins){
   const p=line[i],z=p.z+(r.rail?.082:.024)
   const A=[a[0],a[1],z],B=[b[0],b[1],z],O=[p.x,p.y,z]
   if(Math.abs((A[0]-p.x)*(B[1]-p.y)-(A[1]-p.y)*(B[0]-p.x))<.001)continue
   emit(O,A,B,O,couleurPont(r))
   if(mode!=='plan'&&!r.shared)emit(A,B,lift(B,-.37),lift(A,-.37),0x969990)
  }
 }
}
// Pas d'altitude routière fiable à l'autre bout d'un sentier de parc.
// Conserver l'ancrage en tête, amortir la fin du raccord dans le terrain local.
export function retourSol(r,i,z,ground){
 if(!r.graded||!acces(r)||r.profilAval||r.rail||r.between||r.landing||r.k>=3)return z
 const t=clamp((r.blend[i]-.42)/.58,0,1)
 return z+(ground-z)*t*t*(3-2*t)
}

// Sans MNT, ne surtout pas ajouter les cotes NGF à un sol local à zéro.
// Raccorder le fond fictif du tunnel (-5,8 m) au plan sur 48 m au plus.
export function rampePlane(r,i){
 if(!r.basAmont&&!r.basAval)return 0
 const line=profilPlan(r),L=line.at(-1).l,s=line[i].l
 const d=Math.min(r.basAmont?s:Infinity,r.basAval?L-s:Infinity)
 const t=clamp(d/Math.min(Math.max(L,.01),48),0,1)
 return -5.8*(1-t*t*(3-2*t))
}

// La voie basse est dans la collection complète, pas nécessairement dans
// le sous-ensemble envoyé au worker. Garder les exclusions sur le tablier.
function verifierPiles(rows,dalles){
 const grille=new Map(),cle=(x,y)=>x*4096+y
 for(const d of dalles.values()){
  if(!d.piers?.length||d.pilesEcartees)continue
  d.pilesEcartees=[]
  const ligne=profilPlan(d)
  for(const s of d.piers){
   const q=echantillon(ligne,s,()=>0),h=d.w*.5
   const positions=d.structure==='masonry'?[-.96,-.48,0,.48,.96]:d.id===629288328?[-.746,-.247,.247,.746]:h>6?[-.49,.49]:[0]
   const marge=d.id===745958113?.86:d.id===629288328?.87:clamp(h*.17,.65,1.67)
   for(const off of positions){
    const [x,y,z]=echantillon(ligne,s,p=>off*p.w)
    const k=cle(Math.floor(x/64),Math.floor(y/64))
    if(!grille.has(k))grille.set(k,[])
    grille.get(k).push({x,y,z,marge,d,s})
   }
  }
 }
 if(!grille.size)return
 for(const r of rows){
  if(!['road','cut','bridge'].includes(r.kind)||!r.rail&&r.k<3)continue
  for(let i=1;i<r.xy.length;i++){
   const [x,y]=r.xy[i-1],[u,v]=r.xy[i],dx=u-x,dy=v-y
   const w=Math.max(r.widths?.[i-1]||r.w,r.widths?.[i]||r.w)*.5,pad=w+2
   for(let a=Math.floor((Math.min(x,u)-pad)/64);a<=Math.floor((Math.max(x,u)+pad)/64);a++)
    for(let b=Math.floor((Math.min(y,v)-pad)/64);b<=Math.floor((Math.max(y,v)+pad)/64);b++){
     const candidats=grille.get(cle(a,b))
     if(!candidats)continue
     for(const p of candidats){
      if(r.group===p.d.id||p.d.pilesEcartees.includes(p.s))continue
      const t=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1),0,1)
      if(r.z&&r.z[i-1]+t*(r.z[i]-r.z[i-1])>p.z-1.6)continue
      if(Math.hypot(p.x-x-t*dx,p.y-y-t*dy)<w+p.marge*.8)p.d.pilesEcartees.push(p.s)
     }
    }
  }
 }
}
export const appuisLibres=(r,len)=>(r.piers||[]).filter(s=>s>1&&s<len-1&&!r.pilesEcartees?.includes(s)).sort((a,b)=>a-b)

// Les voies d'accès sont orientées du tablier vers la chaussée, quel que
// soit le sens de circulation. Délimiter une seule fois la zone du raccord.
// Les petites fiches numériques voyagent aussi vers le worker de relief.
export const routier=r=>r.kind==='apron'&&r.k>=3&&!r.rail
export function partagerAcces(rows){
 const groupes=new Map(),routes=new Map(),degres=new Map()
 for(const r of rows){
  if(routier(r)&&r.to){
   if(!groupes.has(r.to))groupes.set(r.to,[])
   groupes.get(r.to).push(r)
  }
  if(r.k<3||r.rail||!['road','bridge','bank','cut','tunnel','covered'].includes(r.kind))continue
  if(r.kind!=='bridge')routes.set(r.id,r)
  for(const p of [r.xy[0],r.xy.at(-1)]){
   const key=idPoint(p)
   degres.set(key,(degres.get(key)||0)+1)
  }
 }
 for(const [id,acces]of groupes){
  const voie=routes.get(id)
  if(!voie)continue
  const support=profilPlan(voie),L=support.at(-1).l
  for(const r of acces){
   const p=r.xy[0],debut=distance(p,voie.xy[0])<distance(p,voie.xy.at(-1))
   const A=debut?voie.xy[0]:voie.xy.at(-1),B=debut?voie.xy.at(-1):voie.xy[0]
   if(distance(A,p)>.15)continue
   const longueur=profilPlan(r).at(-1).l
   r.longAcces=longueur
   r.phaseSol=debut?0:L
   r.sensSol=debut?1:-1
   r.voiesSol=Math.max(1,voie.n||1)
   const jonction=voie.round||degres.get(idPoint(B))>2
   if(jonction&&L-longueur<6)r.retrait=Math.max(0,Math.min(longueur-.1,L-clamp(voie.w*.52,2.1,5.1)))
  }
  if(acces.length!==2)continue
  const [a,b]=acces
  if(!a.longAcces||!b.longAcces)continue
  if(a.sensSol===b.sensSol){
   if(distance(a.xy[0],b.xy[0])<.1&&distance(a.xy.at(-1),b.xy.at(-1))<.1){
    const score=r=>Math.abs(r.w-voie.w)+Math.abs((r.n||1)-(voie.n||1))*4+(r.link?1:0)
    const exclu=score(a)<=score(b)?b:a
    exclu.doublon=true
   }
   continue
  }
  if(a.longAcces+b.longAcces<=L+.015)continue
  // Le plan médian est partagé par les deux raccords, en sens opposé.
  const s=L*.5
  const [x,y]=echantillon(support,s,()=>0)
  const U=echantillon(support,s-.22,()=>0),V=echantillon(support,s+.22,()=>0),n=distance(U,V)
  if(n<.01)continue
  const z=(echantillon(profilPlan(a),s,()=>0)[2]+echantillon(profilPlan(b),s,()=>0)[2])*.5
  for(const r of [a,b])r.jointAcces={s,x,y,z,w:voie.w*.5,dx:r.sensSol*(V[0]-U[0])/n,dy:r.sensSol*(V[1]-U[1])/n}
 }
}
export function profilUtile(r,line=profilPlan(r),altitude=(z=>z)){
 if(r.doublon)return []
 const m=r.jointAcces
 if(!m)return emprisePont(r,line)
 const courte=line.filter(p=>l(p)<m.s-.001),k=Math.max(0,courte.length-1)
 const a=line[k],b=line[k+1],f=b?clamp((m.s-l(a))/(l(b)-l(a)||1),0,1):0
 const p={...a}
 if(b)for(const key of Object.keys(p))p[key]+=(b[key]-p[key])*f
 Object.assign(p,{x:m.x,y:m.y,w:m.w,z:altitude(m.z,p.z)})
 if('s'in p)Object.assign(p,{u:m.dx,v:m.dy,s:m.s,k:0})
 else Object.assign(p,{dx:m.dx,dy:m.dy,l:m.s,skew:0})
 courte.push(p)
 return courte
}
// Le sol reçoit seulement un fond uni sur les accès routiers. Aucun
// effacement du tablier projeté au sol : la voie inférieure doit rester lisible.
export function masqueAcces(c,model,s){
 c.save()
 for(const r of model){
  if(!routier(r)||r.doublon)continue
  const ps=profilUtile(r)
  if(ps.length<2)continue
  const marge=Math.min(.18,.58/s)
  c.beginPath()
  for(let i=0;i<ps.length;i++){
   const p=ps[i],[x,y]=rive(p,-p.w-marge)
   if(i)c.lineTo(x,y);else c.moveTo(x,y)
  }
  for(let i=ps.length-1;i>=0;i--){
   const p=ps[i],[x,y]=rive(p,p.w+marge)
   c.lineTo(x,y)
  }
  c.closePath()
  c.fillStyle='#'+couleurPont(r).toString(16).padStart(6,'0')
  c.fill()
 }
 c.restore()
}
