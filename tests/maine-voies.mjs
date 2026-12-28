// Validation du décalage Canvas avec les vrais masques IGN. Les dimensions du
// témoin restent celles de Grand-Maine pour isoler strictement la cadence.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {construireReseau,sections,traceLibre} from '../app/src/main/assets/atlas/corridors.js'
import {dejaPeint} from '../app/src/main/assets/atlas/traits-releves.js'
import {measured} from '../app/src/main/assets/atlas/reservations.js'
const root=new URL('../app/src/main/assets/atlas/data/',import.meta.url)
const read=name=>JSON.parse(gunzipSync(readFileSync(new URL(name+'.bin',root))))
const rows=read('ouvrages'),rs=construireReseau(rows)
const seen=new Map()
for(const key of JSON.parse(readFileSync(new URL('sols/index.json',root))).cells)
 for(const r of read('sols/'+key))if(r.kind==='ink'&&!dejaPeint.has(r.uid))seen.set(r.uid,r)
const proche=measured([...seen.values()])
globalThis.Path2D=class{pts=[];lineTo(...p){this.pts.push(p)}moveTo(...p){this.lineTo(...p)}}
const output=[]
const c={stroke(p){if(p.pts.length>1)output.push([this.lineDashOffset,p.pts[0]])}}
const error=(a,b,t)=>Math.abs(a-b-t*Math.round((a-b)/t))
let reprises=0,avant=0,apres=0,segments=0,paires=0,liees=0,axes=0,liens=0,km=0,maxAvant=0,maxApres=0
for(const r of rs){
 const l=sections(r),a=l[0],z=l.at(-1),fin=z.t,dir=r.reverse?-1:1
 if(l.some(q=>q.sep!==undefined))axes++
 if(r.link&&l.some(q=>q.seuil!==undefined))liens++
 km+=fin/1000;segments+=l.length
 for(const q of l){
  if(q.seuil!==undefined)liees++
  if(q.sep===undefined)continue
  paires++
  assert.ok(Number.isFinite(q.sep)&&q.retrait>=0&&q.retrait<=1.7)
  assert.ok(q.w/2-q.retrait>0)
 }
 if(r.marking===false)continue
 const n=Math.max(1,r.n||1),bau=r.k===8&&!r.link&&r.w-n*3.35>1.4
 const fondu=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const d=Math.min(fin*.5,r.link?17:45)
 const w=q=>r.w+(a.autre<7?0:a.w-r.w)*fondu(1-q.t/d)+(z.autre<7?0:z.w-r.w)*fondu(1-(fin-q.t)/d)
 const int=q=>-dir*(w(q)/2-.34),ext=q=>dir*(w(q)/2-(bau?2.16:.34))
 const clair=q=>q.t>=a.marge&&fin-q.t>=z.marge&&(!a.branche||q.t>=Math.min(19,fin*.78))&&(!z.branche||fin-q.t>=Math.min(19,fin*.78))
 const libre=q=>clair(q)&&(!a.sortie||q.t>=Math.min(14,fin*.42))&&(!z.sortie||fin-q.t>=Math.min(14,fin*.42))
 function test(offset,eligible,dash){
  const cycle=dash[0]+dash[1],stations=new Map()
  let prev,h=0,depart,ancien
  for(const q of l){
   const b=offset(q),x=q.x+q.nx*b,y=q.y+q.ny*b
   if(prev)h+=Math.hypot(x-prev[0],y-prev[1])
   prev=[x,y]
   if(!eligible(q)){depart=undefined;continue}
   if(depart===undefined){depart=h;ancien=q.t}
   stations.set(prev.join(),{h,t:q.t,depart,ancien})
  }
  output.length=0
  traceLibre(c,l,offset,eligible,dash,proche)
  for(const [phase,p]of output){
   const {h,t,depart,ancien}=stations.get(p.join())
   if(h===depart)continue
   reprises++
   const e=error(t,ancien+h-depart,cycle),f=error(phase,a.phase+h,cycle)
   if(e>1)avant++
   if(f>1)apres++
   maxAvant=Math.max(maxAvant,e);maxApres=Math.max(maxApres,f)
  }
 }
 if(bau)test(ext,libre,[39,13])
 for(let j=1;j<n;j++){
  const m=j*Math.min(3.55,(r.w-(bau?2.5:.68))/n)
  test(q=>int(q)+dir*m,q=>clair(q)&&Math.abs(ext(q)-int(q))-m>1.65,[3,10])
 }
}
console.log({axesRapides:rs.length,km,segments,paires,axes,liees,liens,reprises,avant,apres,maxAvant,maxApres})
assert.equal(rs.length,685)
assert.equal(avant,67)
assert.ok(reprises>1300&&paires>70000&&liens>=100)
assert.ok(maxApres<1e-6&&apres===0)
