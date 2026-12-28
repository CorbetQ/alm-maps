// Exécuter depuis la racine du dépôt ALM avec Node 24, après extraction des données.
// node /chemin/rejeu.mjs [racine-du-depot] [axes.csv] > bilan.json
// Les fichiers de l'application sont chargés sans modification.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.','app/src/main/assets/atlas')
const src=name=>import(pathToFileURL(dir+'/'+name+'.js').href)
const {construireReseau,sections,corridors}=await src('corridors')
const {preparerOuvrages}=await src('raccords-ouvrages')
const {dejaPeint}=await src('traits-releves')
const {measured}=await src('reservations')
const read=name=>JSON.parse(gunzipSync(readFileSync(dir+'/data/'+name+'.bin')))
const cells=JSON.parse(readFileSync(dir+'/data/sols/index.json')).cells
const byId=new Map()
let raw=0
for(const key of cells)for(const r of read('sols/'+key)){
 if(r.kind==='ink'){
  raw++
  byId.set(r.uid,r)
 }
}
const paints=[...byId.values()]
const allowed=new Set(['line','dash','arrow','chevron','hatch','bar','crosswalk'])
const used=paints.filter(r=>!dejaPeint.has(r.uid)&&allowed.has(r.type))
const close=measured(used)
// Second indicateur indépendant. Sonde des bandes calculées sur les traits
// mesurés. Respecter les extrémités franches et les polygones pleins.
const sidePx=5.75
const xr=new Map()
const step=(x,y)=>Math.floor(x/8)*100000+Math.floor(y/8)
for(const r of used){
 const [x,y,a,b]=r.bounds
 for(let i=Math.floor((x-1)/8);i<=Math.floor((a+1)/8);i++)for(let j=Math.floor((y-1)/8);j<=Math.floor((b+1)/8);j++){
  const k=i*100000+j
  if(!xr.has(k))xr.set(k,[])
  xr.get(k).push(r)
 }
}
function pigment(x,y){
 for(const r of xr.get(step(x,y))||[]){
  let z=false
  const p=r.xy
  if(r.closed){
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[u,v]=p[j]
    if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)z=!z
   }
   if(z)return true
   continue
  }
  const w=Math.max(.72/sidePx,Math.round(r.w*100)/100)/2
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[u,v]=p[i],dx=u-a,dy=v-b,n=dx*dx+dy*dy
   if(!n)continue
   const h=((x-a)*dx+(y-b)*dy)/n
   if(h>=0&&h<=1){
    if((a+dx*h-x)**2+(b+dy*h-y)**2<=w*w)return true
   }else if(i>1&&(a-x)**2+(b-y)**2<=w*w)return true
  }
 }
 return false
}

const rows=read('ouvrages')
preparerOuvrages(rows)
const routes=construireReseau(rows)
assert.equal(routes.length,685)
let km=0
const traces=[]
for(const r of routes){
 const line=sections(r)
 km+=line.at(-1).t/1000
 if(r.marking===false)continue
 const n=Math.max(1,r.n||1)
 const bau=r.k===8&&!r.link&&r.w-n*3.35>1.4
 const sens=r.reverse?-1:1
 // Ces offsets servent uniquement à identifier l'abscisse de chaque sommet
 // réellement dessiné par corridors. Les décisions de masquage appartiennent
 // intégralement au module de l'application.
 const inter=q=>-sens*(q.w/2-.34)
 const ext=q=>sens*(q.w/2-(bau?2.16:.34))
 const add=(side,offset)=>traces.push({r,line,side,offset})
 add('interieur',inter)
 add(bau?'bau':'exterieur',ext)
 for(let j=1;j<n;j++)
  add('file'+j,q=>inter(q)+sens*j*Math.min(3.55,(r.w-(bau?2.5:.68))/n))
}
// Spy Canvas. Une série de traits est ouverte par chaque affectation de blanc,
// même si aucune portion n'est ensuite soumise au canvas par traceLibre.
globalThis.Path2D=class{
 constructor(){this.xy=[]}
 moveTo(x,y){this.xy.push([x,y])}
 lineTo(x,y){this.xy.push([x,y])}
 closePath(){}
}
function render(observations){
 const sequence=[]
 const c={
  save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},fill(){},
  setLineDash(d){this.dash=d},createLinearGradient(){return {addColorStop(){}}},
  set strokeStyle(v){
   this.serie=null
   if(v==='#fffdf2'){
    this.serie={dash:this.dash,width:this.lineWidth,parts:[]}
    sequence.push(this.serie)
   }
  },
  stroke(p){if(this.serie)this.serie.parts.push({phase:this.lineDashOffset,xy:p.xy})}
 }
 corridors(c,5.75,routes.map(r=>({r})),observations)
 assert.equal(sequence.length,traces.length)
 return sequence
}
const base=render([]),res=render(paints)
const eps=1e-6
const mod=(a,m)=>(a%m+m)%m
function paint(dash,phase,length){
 if(!dash.length)return length
 const [a,b]=dash,m=a+b
 const n=x=>Math.floor(x/m)*a+Math.min(x%m,a)
 return n(phase+length)-n(phase)
}
const phaseErrors=[]
function analyse(seq,trace){
 const {line,offset}=trace,{dash}=seq,m=dash.length?dash[0]+dash[1]:0
 const segments=new Map()
 let i=0
 for(const part of seq.parts){
  const xy=part.xy
  const match=([x,y])=>{
   const q=line[i]
   if(!q)return false
   const e=offset(q)
   return Math.abs(x-(q.x+q.nx*e))<eps&&Math.abs(y-(q.y+q.ny*e))<eps
  }
  while(i<line.length&&!match(xy[0]))i++
  assert.ok(i<line.length,'Une branche ne correspond pas au tracé de production')
  if(xy.length>1&&m){
   const expected=(line[0].phase+line[i].t)%m
   if(Math.abs(expected-part.phase)>eps)phaseErrors.push({id:trace.r.id,expected,phase:part.phase})
  }
  let phase=part.phase
  for(let j=1;j<xy.length;j++){
   const [x,y]=xy[j-1],[u,v]=xy[j]
   const l=Math.hypot(u-x,v-y)
   segments.set(i,{x,y,u,v,l,phase,first:j===1,ink:paint(dash,phase,l)})
   if(m)phase=(phase+l)%m
   i++
   assert.ok(match(xy[j]))
  }
  i++
 }
 return segments
}
const make=()=>({
 traces:0,departs:0,portions:0,segmentsAvant:0,segmentsRetires:0,longueurAvant:0,longueurRetiree:0,
 blancAvant:0,blancApres:0,blancRetire:0,blancVoisin:0,prochesConserves:0,reprises:0,reprisesTiret:0,
 contactAvant:0,contactApres:0,segmentsAvantContact:0,segmentsApresContact:0,traitsContact:0,ecart25:0,ecart50:0,ecart100:0
})
const total=make(),parType={},parAxe=new Map(),ecarts=[]
let nonVides=0,proches=0,prochesApres=0
const keys=Object.keys(total)
for(let t=0;t<traces.length;t++){
 const trace=traces[t],{r,side,line}=trace,dash=base[t].dash
 const before=analyse(base[t],trace),after=analyse(res[t],trace)
 for(const i of after.keys())assert.ok(before.has(i))
 const m=dash.length?dash[0]+dash[1]:0
 const stats=make()
 if(before.size)nonVides++
 stats.traces=1
 stats.segmentsAvant=before.size
 let removed=false,prev=-10
 for(const [i,p]of before){
  const q=after.get(i)
  if(i!==prev+1)removed=false
  prev=i
  stats.longueurAvant+=p.l;stats.blancAvant+=p.ink
  const near=close(p.x,p.y,1.64)||close(p.u,p.v,1.64)
  if(near)proches++
  if(q){
   if(near)prochesApres++
   stats.blancApres+=q.ink
   assert.equal(q.l,p.l)
   if(removed&&q.first){
    stats.reprises++
    if(m){
     stats.reprisesTiret++
     const z=Math.abs(mod(q.phase-p.phase+m/2,m)-m/2)
     if(z>.25)stats.ecart25++
     if(z>.5)stats.ecart50++
     if(z>1)stats.ecart100++
     ecarts.push({ecart:z,id:r.id,nom:r.ref||r.name,side,x:q.x,y:q.y,phaseAvant:p.phase,phaseApres:q.phase})
    }
   }
   removed=false
  }else{
   if(!removed)stats.portions++
   removed=true
   stats.departs=1
   stats.segmentsRetires++
   stats.longueurRetiree+=p.l
   stats.blancRetire+=p.ink
  }
  // Sondage indépendant du tiret actif tous les 25 cm au plus.
  // Une proximité géométrique ne prouve pas une intersection des pigments.
  const n=Math.ceil(p.l/.25)
  let overlap=false,remaining=false
  for(let j=0;j<n;j++){
   const u=(j+.5)/n,z=p.l*u
   if(close(p.x+(p.u-p.x)*u,p.y+(p.v-p.y)*u,1.64)){
   if(!m||(p.phase+z)%m<dash[0])stats.blancVoisin+=p.l/n
   if(q&&(!m||(q.phase+z)%m<dash[0]))stats.prochesConserves+=p.l/n
   }
   const a=!m||(p.phase+z)%m<dash[0]
   const b=q&&(!m||(q.phase+z)%m<dash[0])
   if(!a&&!b)continue
   const ox=p.x+(p.u-p.x)*u,oy=p.y+(p.v-p.y)*u
   const h=.40*base[t].width/p.l,dx=(p.u-p.x)*h,dy=(p.v-p.y)*h
   if(!pigment(ox,oy)&&!pigment(ox-dy,oy+dx)&&!pigment(ox+dy,oy-dx))continue
   if(a){overlap=true;stats.contactAvant+=p.l/n;stats.traitsContact=1}
   if(b){remaining=true;stats.contactApres+=p.l/n}
  }
  if(overlap)stats.segmentsAvantContact++
  if(remaining)stats.segmentsApresContact++
 }
 if(!parAxe.has(r))parAxe.set(r,make())
 const genre=side.startsWith('file')?'files':side
 parType[genre]??=make()
 for(const sum of [total,parAxe.get(r),parType[genre]])for(const key of keys)sum[key]+=stats[key]
}
assert.equal(phaseErrors.length,0)
assert.equal(prochesApres,0)
const impacted=[...parAxe].filter(([,a])=>a.departs)
ecarts.sort((a,b)=>b.ecart-a.ecart)
if(process.argv[3]){
 const fields=['id_osm','x_debut','y_debut','ref','nom','bretelle','longueur_m',...keys]
 const data=[fields.join(';')]
 for(const r of routes){
  const values=parAxe.get(r)||make()
  const row=[r.id,...r.xy[0],r.ref||'',r.name||'',+Boolean(r.link),sections(r).at(-1).t,...keys.map(k=>values[k])]
  data.push(row.map(v=>typeof v==='number'?Math.round(v*1000)/1000:'"'+String(v).replaceAll('"','""')+'"').join(';'))
 }
 writeFileSync(process.argv[3],'\ufeff'+data.join('\n')+'\n')
}
const summary={tuiles:cells.length,raw,dedoublonnes:paints.length,pertinents:used.length,routes:routes.length,km,
 routesMarquees:[...parAxe].filter(([,a])=>a.segmentsAvant>0).length,
 axesContact:[...parAxe].filter(([,v])=>v.traitsContact).length,routesTouchees:impacted.length,bretelles:impacted.filter(([r])=>r.link).length,
 tracesNonVides:nonVides,proches,prochesApres,total,parType,erreursPhase:phaseErrors.length,
 ecartMedian:ecarts[Math.floor(ecarts.length/2)]?.ecart,piresEcarts:ecarts.slice(0,6),
 exemples:impacted.sort((a,b)=>b[1].longueurRetiree-a[1].longueurRetiree).slice(0,6).map(([r,v])=>({id:r.id,nom:r.ref||r.name,xy:r.xy[0],distance:v.longueurRetiree,segments:v.segmentsRetires}))}
console.log(JSON.stringify(summary,(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2))
