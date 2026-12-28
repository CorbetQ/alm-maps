import {measured,reserver} from './reservations.js'
import {dejaPeint} from './traits-releves.js'
const peinture=new Set(['line','dash','arrow','chevron','hatch','bar','crosswalk'])
// Géométrie du réseau rapide dans le repère métrique commun aux trois vues.
// Les voies en sens opposés ne sont jamais confondues. Un pont ou un tunnel
// contraint le profil à son entrée mais conserve son propre plan de roulement.
const cle=p=>p[0]+','+p[1]
const code=r=>r.id+'@'+cle(r.xy[0])+'>'+cle(r.xy.at(-1))
const fondu=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
export const rapide=r=>r.k>=7&&r.one&&!r.rail&&!r.round&&['road','cut','bank'].includes(r.kind)
const liens=new Map()
function station(r,i){
 const [x,y]=r.xy[i],b=r.xy[i?i-1:1],h=Math.hypot(b[0]-x,b[1]-y)||1
 return {r,x,y,u:(b[0]-x)/h,v:(b[1]-y)/h,fin:!!i}
}
export function construireReseau(rows){
 liens.clear();memo=new WeakMap()
 const sommets=new Map(),liste=[],anneaux=new Map()
 for(const r of rows)if(r.round&&!r.rail&&r.xy.length>1&&r.kind==='road'){
  for(let i=0;i<r.xy.length;i++){
   const k=cle(r.xy[i])
   if(!anneaux.has(k))anneaux.set(k,[])
   const a=anneaux.get(k)
   for(const j of [i-1,i+1])if(r.xy[j]){
    const x=r.xy[j][0]-r.xy[i][0],y=r.xy[j][1]-r.xy[i][1],l=Math.hypot(x,y)
    if(l>.05)a.push({u:x/l,v:y/l,w:r.w,k:r.k})
   }
  }
 }
 for(const r of rows){
  if(!rapide(r)&&!(r.k>=7&&['bridge','tunnel','covered'].includes(r.kind)))continue
  if(r.xy.length<2)continue
  if(rapide(r))liste.push(r)
  for(const i of [0,r.xy.length-1]){
   const k=cle(r.xy[i])
   if(!sommets.has(k))sommets.set(k,[])
   sommets.get(k).push(station(r,i))
  }
 }
 for(const r of liste){
  const bouts=[]
  for(const i of [0,r.xy.length-1]){
   const a=station(r,i),c=sommets.get(cle(r.xy[i]))
   let voisin,score=.54,branche=false,sortie=false
   for(const b of c){
    if(b.r===r)continue
    if(b.r.link&&!r.link)sortie=true
    if(!b.r.link&&r.link){branche=true;continue}
    const dot=-(a.u*b.u+a.v*b.v)
    if(dot>score){voisin=b;score=dot}
   }
   // Entre bretelles, conserver la paire qui prolonge le mieux la tangente.
   // Le rameau restant a sa propre largeur et s'efface au droit du raccord.
   const fourche=c.length>2
   if(fourche){
    let meilleur=-1
    for(const o of c)for(const p of c)if(o!==p&&o.r.link===p.r.link)
     meilleur=Math.max(meilleur,-o.u*p.u-o.v*p.v)
    if(!voisin||score<meilleur-.00001){voisin=null;branche=true}
    else sortie=true
   }
   const signe=i?-1:1
   let dx=a.u*signe,dy=a.v*signe,w=r.w
   if(voisin){
    const b=voisin
    // Les deux extrémités reçoivent exactement la même section.
    if(rapide(b.r)){
     const n=Math.hypot(a.u-b.u,a.v-b.v)||1
     dx=(a.u-b.u)*signe/n;dy=(a.v-b.v)*signe/n
     w=(r.w+b.r.w)*.5
    }else w=b.r.w
   }
   const anneau=r.link&&anneaux.get(cle(r.xy[i]))
   const marge=anneau?.length?Math.min(11,anneau[0].w*.5/Math.max(.45,Math.abs(a.u*anneau[0].v-a.v*anneau[0].u))+.8):0
   bouts.push({nx:-dy,ny:dx,w,branche,sortie,fourche,anneau,marge,voisin:voisin?.r.id})
  }
  liens.set(code(r),bouts)
 }
 // Origine des tirets indépendante des tuiles chargées et du sens de la caméra.
 const suite=new Map(),origines=new Map(),origine=new Set()
 for(const r of liste){
  const n=sommets.get(cle(r.xy.at(-1)))
  if(n.length!==2)continue
  const t=n.find(b=>b.r!==r&&!b.fin&&rapide(b.r))?.r
  if(!t||t.link!==r.link||!liens.get(code(r))[1].voisin)continue
  suite.set(r,t);origine.add(t)
 }
 for(const r of liste.filter(q=>!origine.has(q)).concat(liste)){
  let t=r,d=0
  while(t&&!origines.has(t)){
   origines.set(t,d)
   liens.get(code(t))[0].phase=d
   for(let i=1;i<t.xy.length;i++)d+=Math.hypot(t.xy[i][0]-t.xy[i-1][0],t.xy[i][1]-t.xy[i-1][1])
   t=suite.get(t)
  }
 }
 return liste
}
let memo=new WeakMap()
export function sections(r){
 if(memo.has(r))return memo.get(r)
 const b=liens.get(code(r)),p=r.xy
 if(!b)return
 const d=[0]
 for(let i=1;i<p.length;i++)d.push(d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 const total=d.at(-1),long=Math.min(total*.5,r.link?17:45)
 if(long<.02)return
 const list=[]
 for(let i=1;i<p.length;i++){
  const [x,y]=p[i-1],[u,v]=p[i],l=d[i]-d[i-1]
  if(l<.001)continue
  const pas=Math.ceil(l/2)
  for(let j=0;j<pas;j++){
   const k=j/pas,t=d[i-1]+k*l
   const w=r.w+(b[0].w-r.w)*fondu(1-t/long)+(b[1].w-r.w)*fondu(1-(total-t)/long)
   list.push({x:x+k*(u-x),y:y+k*(v-y),t,w})
  }
 }
 list.push({x:p.at(-1)[0],y:p.at(-1)[1],t:total,w:b[1].w})
 for(let i=1;i<list.length-1;i++){
  const a=list[i-1],s=list[i],z=list[i+1],m=s.t-a.t,n=z.t-s.t
  const x=(s.x-a.x)/m+(z.x-s.x)/n,y=(s.y-a.y)/m+(z.y-s.y)/n,h=Math.hypot(x,y)||1
  s.nx=-y/h;s.ny=x/h
 }
 Object.assign(list[0],b[0]);Object.assign(list.at(-1),b[1])
 memo.set(r,list)
 return list
}
const position=(a,e)=>[a.x+a.nx*e,a.y+a.ny*e]
function chemin(list,offset,visible){
 const p=new Path2D()
 let on=false
 for(const a of list){
  if(visible&&!visible(a)){on=false;continue}
  const [x,y]=position(a,offset(a))
  if(on)p.lineTo(x,y);else p.moveTo(x,y)
  on=true
 }
 return p
}
function nappe(c,line,e,col){
 const p=chemin(line,a=>-a.w/2-e)
 for(let i=line.length-1;i>=0;i--)p.lineTo(...position(line[i],line[i].w/2+e))
 p.closePath();c.fillStyle=col;c.fill(p)
}
// Un tiret photographié et son intervalle sont prioritaires. Le trait
// calculé reprend à sa phase initiale après la zone masquée.
export function traceLibre(c,line,fn,test,dash,proche){
 const masque=[]
 let ouvert
 if(proche)for(const q of line){
  const [x,y]=position(q,fn(q))
  if(proche(x,y,1.64,peinture))ouvert=reserver(masque,ouvert,q.t,2.85,Math.min(11,dash[1]||6))
 }
 let j=0,p
 const fin=()=>{if(p)c.stroke(p);p=null}
 for(const q of line){
  while(j<masque.length&&q.t>masque[j][1])j++
  if((masque[j]&&q.t>=masque[j][0])||!test(q)){fin();continue}
  const [x,y]=position(q,fn(q))
  if(p)p.lineTo(x,y)
  else{
   p=new Path2D();p.moveTo(x,y)
   c.lineDashOffset=dash.length?(line[0].phase+q.t)%(dash[0]+dash[1]):0
  }
 }
 fin()
}
export function corridors(c,s,items,observations=[]){
 const routes=[]
 for(const {r} of items)if(rapide(r)){
  const line=sections(r)
  if(line)routes.push({r,line})
 }
 if(!routes.length)return
 c.save();c.lineJoin='round';c.lineCap='butt'
 // Les enveloppes sont réunies avant les enrobés, puis la peinture. Les
 // tronçons voisins ne se coupent donc jamais par un trait de bordure.
 const proche=observations?.length?measured(observations.filter(r=>!dejaPeint.has(r.uid))):null
 const blanc='#fffdf2',normal=Math.max(.15,.83/s)
 for(const {r,line} of routes)nappe(c,line,r.link?.35:.58,'#b7bda9')
 for(const {line} of routes)nappe(c,line,.19,'#485d6c')
 for(const {r,line} of routes){
  const a=line[0],b=line.at(-1),teinte=r.k===8?'#63768a':'#72879a'
  nappe(c,line,.018,teinte)
  // Limiter la transition à l'abscisse curviligne. Une boucle peut revenir
  // derrière le départ du dégradé alors qu'elle a déjà parcouru 300 m.
  for(const q of [a,b])if(q.marge){
   const k=q.anneau[0].k,autre=k===8?'#63768a':k===7?'#72879a':'#9aa8b0'
   if(autre===teinte)continue
   const zone=line.filter(p=>Math.abs(p.t-q.t)<=Math.min(b.t*.5,19))
   if(zone.length<2)continue
   const dernier=q===a?zone.at(-1):zone[0]
   const g=c.createLinearGradient(q.x,q.y,dernier.x,dernier.y)
   if(g){g.addColorStop(0,autre);g.addColorStop(.32,autre);g.addColorStop(1,teinte);nappe(c,zone,.018,g)}
  }
 }
 // Les deux tangentes de l'anneau recouvrent le bref trait transversal qui
 // fermait les bretelles. Ne prolonger aucune rive blanche dans le giratoire.
 for(const {line} of routes)for(const p of [line[0],line.at(-1)])if(p.marge){
  const k=p.anneau[0].k
  c.strokeStyle=k===8?'#63768a':k===7?'#72879a':'#9aa8b0'
  c.lineWidth=Math.max(.5,p.anneau[0].w-.14)
  c.beginPath()
  for(const z of p.anneau){
   const e=Math.min(p.w*.55+1.1,5.25)
   c.moveTo(p.x,p.y);c.lineTo(p.x+z.u*e,p.y+z.v*e)
  }
  c.setLineDash([]);c.stroke()
 }
 for(const {r,line} of routes){
  const a=line[0],b=line.at(-1),fin=b.t
  const sens=r.reverse?-1:1,n=Math.max(1,r.n||1)
  const bau=r.k===8&&!r.link&&r.w-n*3.35>1.4
  if(r.marking===false)continue
  const clair=q=>q.t>=a.marge&&fin-q.t>=b.marge&&(!a.branche||q.t>=Math.min(19,fin*.78))&&(!b.branche||fin-q.t>=Math.min(19,fin*.78))
  const libre=q=>clair(q)&&(!a.sortie||q.t>=Math.min(14,fin*.42))&&(!b.sortie||fin-q.t>=Math.min(14,fin*.42))
  const trace=(fn,col,large,dash=[],test=clair)=>{
   c.setLineDash(dash);c.lineWidth=large;c.strokeStyle=col;if(col===blanc)traceLibre(c,line,fn,test,dash,proche)
   else c.stroke(chemin(line,fn,test))
  }
  const int=q=>-sens*(q.w/2-.34),ext=q=>sens*(q.w/2-(bau?2.16:.34))
  if(bau)trace(q=>sens*(q.w/2-1.08),'#566c80',1.98,[],libre)
  trace(int,blanc,normal,[],q=>clair(q)&&(!a.fourche||q.t>5)&&(!b.fourche||fin-q.t>5))
  trace(ext,blanc,bau?Math.max(.235,1/s):normal,bau?[39,13]:[],libre)
  for(let j=1;j<n;j++){
   // Une voie supplémentaire s'ouvre côté extérieur. Les divisions
   // intérieures restent alignées durant le changement de largeur.
   trace(q=>int(q)+sens*j*Math.min(3.55,(r.w-(bau?2.5:.68))/n),blanc,normal,[3,10],
    q=>clair(q)&&Math.abs(ext(q)-int(q))-j*Math.min(3.55,(r.w-(bau?2.5:.68))/n)>1.65)
  }
 }
 c.restore()
}
