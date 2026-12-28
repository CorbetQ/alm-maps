// Exécuter avec Node.js 24. Aucun accès réseau. En option, passer un fichier
// GTFS-RT VehiclePositions en argument pour examiner son état à l'instant présent.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTram} from '../app/src/main/assets/atlas/tram/simulation.js'
import {courbe,horaires} from '../app/src/main/assets/atlas/tram/physique.js'
import {vehicules,positionner,actualiserRames} from '../app/src/main/assets/atlas/tram/positions.js'
import {voiesLimitees} from '../app/src/main/assets/atlas/tram/vitesses.js'

const data=JSON.parse(readFileSync(new URL('../app/src/main/assets/atlas/tram/circulations.json',import.meta.url)))
const sim=await loadTram(data)
assert.deepEqual([35,40,70,85,160,165,Infinity].map(courbe),[15,25,25,30,30,50,50])
assert.equal(voiesLimitees.length,16)
assert.equal(voiesLimitees.filter(v=>v[1]===30).length,15)
const lower=(a,t)=>Math.max(0,a.findLastIndex(d=>d<=t))
const voie={points:[[0,0],[1250,0]],dist:[0,1250]}
const prepare=horaires({},[voie],(_,x)=>[x,0],lower)
const court=prepare([[0,25,'d',0,0,1250]])[0]
assert(court[1]>90) // une manœuvre irréaliste est prolongée
const pose=t=>court.profile.position(t,court[1])
assert.deepEqual(pose(0),[0,0,50,0])
assert.deepEqual(pose(court[1]),[1250,0,50,0])
assert(Math.abs(pose(court[1]/2)[1]-50)<.001)
for(let t=.02;t<court[1]-.02;t+=.01){
  const [s,v,l,a]=pose(t),[prev,old,,acc]=pose(t-.01)
  assert(s>=prev&&v<=l+1e-6&&Math.abs(acc-a)<.018)
  assert(Math.abs((v-old)/.036-a)<.01)
  assert(Math.abs((s-prev)*360-v)<.03)
}
const depart=sim.firstDeparture(sim.defaultDate)
assert(depart>0)
let courses=0
for(const [i,d] of sim.dates.entries()){
  const [plan,ids]=data.days[d]
  const [previous]=data.days[sim.dates[i-1]??'previous']
  assert.equal(new Set(ids).size,37)
  courses+=data.plans[plan].flat().filter(e=>e[2]==='s'&&e[0]<86400).length
  courses+=data.plans[previous].flat().filter(e=>e[2]==='s'&&e[0]>=86400).length
  const avant=sim.state(d,10799.99),apres=sim.state(d,10800)
  for(const [j,t] of avant.entries()){
    assert.equal(t.id,apres[j].id)
    assert(Math.hypot(t.x-apres[j].x,t.y-apres[j].y)<.01)
  }
}
assert.equal(courses,34393)
assert.equal(sim.dates.length,74)
assert.equal(sim.fleet.length,37)
const step=.5
let vmax=0,amax=0,amin=0,etats=0,closest=Infinity,previous
const limits=new Set()
for(let t=0;t<86400;t+=step){
  const rows=sim.state(sim.defaultDate,t)
  assert.equal(rows.length,37)
  for(const [i,r] of rows.entries()){
    const {x,y,speed,acceleration,limit}=r
    assert(Number.isFinite(x+y+speed+acceleration))
    if(limit!=null)limits.add(limit)
    assert(speed>=-1e-7&&speed<=(limit??0)+1e-6)
    assert(acceleration>=-1.15001&&acceleration<=1.00001)
    if(previous){
      const old=previous[i]
      assert(Math.abs(old.speed-speed)<=1.1501*step*3.6)
      assert(Math.hypot(old.x-x,old.y-y)<50/3.6*step+.01)
    }
    for(let j=0;j<i;j++){
      const d=(rows[j].x-x)**2+(rows[j].y-y)**2
      if(d<closest)closest=d
    }
    vmax=Math.max(vmax,speed);amax=Math.max(amax,acceleration);amin=Math.min(amin,acceleration);etats++
  }
  previous=rows
}
assert.deepEqual(limits,new Set([15,25,30,50]))
assert(closest>=2.3**2)
console.log({courses,etats,vmax,amax,amin,ecartCentres:Math.sqrt(closest)})

// Petit message GTFS-RT synthétique. Le premier véhicule est un bus et
// le dernier doublon est ancien. Seule la trame du tramway frais est retenue.
const number=n=>n<128?[n]:[128+n%128,...number(Math.floor(n/128))]
const field=(key,bytes)=>[...number(key*8+2),...number(bytes.length),...bytes]
const str=(key,text)=>field(key,[...new TextEncoder().encode(text)])
const float=(key,n)=>{const a=Buffer.alloc(4);a.writeFloatLE(n);return [key*8+5,...a]}
const now=1800000000
function entity(line,stamp,lat=47.471,velocity=[]){
  const trip=field(1,[...str(1,'6793658'),...str(5,line)])
  const pos=field(2,[...float(1,lat),...float(2,-.564),...float(3,74),...velocity])
  return field(2,[...str(1,'exemple'),...field(4,[...trip,...pos,40,...number(stamp),
    ...str(7,'1DOUT'),...field(8,str(1,'2010'))])])
}
const feed=(...entities)=>Buffer.from([...field(1,[...str(1,'2.0'),24,...number(now)]),...entities.flat()]).toString('base64')
const input=feed(entity('02',now),entity('B',now-5),entity('B',now-40),entity('A',now-110))
const rows=vehicules(input,now)
assert.equal(rows.length,1)
assert.equal(rows[0].timestamp,now-5)
assert.equal(rows[0].line,'B')
assert.equal(rows[0].speed,null)
assert.equal(vehicules(feed(entity('C',now,47.48,float(5,5))),now)[0].speed,18)
assert.equal(vehicules(feed(entity('A',now,40)),now).length,0)
assert.equal(vehicules(input,now+86).length,0)
assert.equal(vehicules(input,now+100).length,0)
for(const entry of [null,'','!!!',input.slice(0,-12)])assert.deepEqual(vehicules(entry,now),[])
const pt=sim.stops.find(s=>s.id==='1DOUT')
const direct=positionner(rows[0],sim,()=>[pt.x,pt.y])
assert.equal(direct.status,'live')
assert.equal(direct.nextStop,pt.name)
assert(Math.hypot(direct.x-pt.x,direct.y-pt.y)<3)
for(const u of [-16,0,16])assert(Number.isFinite(sim.sample(direct,u).angle))
// Un flux partiel ou dupliqué préserve les positions fraîches sans
// recalculer la projection. Une régression temporelle est refusée.
const stale={...direct,timestamp:now-91,id:'1007'}
const another={...direct,timestamp:now-90,id:'1008'}
const noProjection=()=>assert.fail('Projection redondante')
const kept=actualiserRames([direct,stale,another],[...rows,{...direct,timestamp:now-30}],noProjection,now)
assert.deepEqual(kept,[direct,another])
assert.deepEqual(actualiserRames(kept,[],noProjection,now+1),[direct])
assert.deepEqual(actualiserRames(kept,[],noProjection,now+86),[])
const replaced=actualiserRames(kept,[{...rows[0],timestamp:now}],r=>positionner(r,sim,()=>[pt.x,pt.y]),now+1)
assert.equal(replaced[0].timestamp,now)
assert.equal(replaced.length,1)
console.log('GTFS-RT vérifié, y compris absence de vitesse, doublons, expiration et flux incomplet.')
if(process.argv[2]){
  const live=vehicules(readFileSync(process.argv[2]).toString('base64'))
  console.log('Relevés de moins de 90 secondes',live.length,[...new Set(live.map(r=>r.line))])
}
