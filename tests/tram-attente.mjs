// Node 24, hors ligne. Le vrai moteur de la WebView reçoit des messages
// GTFS-RT binaires. Seuls le navigateur, le temps et la livraison sont simulés.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {transit}=await import('../app/src/main/assets/atlas/reseau.js')
globalThis.fetch=async url=>{
  assert.equal(url.protocol,'file:')
  assert.match(url.pathname,/\/tram\/circulations\.(pack|json)$/)
  return new Response(readFileSync(url))
}
const nodes=new Map()
globalThis.document={
  body:{classList:{contains:name=>name==='natif'}},
  querySelector(q){
    if(!nodes.has(q))nodes.set(q,{setAttribute(){},addEventListener(){},getContext(){},classList:{toggle(){}}})
    return nodes.get(q)
  },
  querySelectorAll:()=>[]
}
globalThis.matchMedia=()=>({matches:false})
let ms=0,tick
const epoch=Date.UTC(2027,0,12,7,5)
Date.now=()=>epoch+ms
globalThis.performance={now:()=>ms}
globalThis.setInterval=fn=>{tick=fn;return 1}
globalThis.clearInterval=()=>{}
const el={addEventListener(event,fn){this[event]=fn}}
// Une surface sans hauteur garde le rendu graphique inactif.
const map={el,layers:{trams:true},w:390,h:0,moving:true,redraw(){},fly(){}}
const api=await transit(map,{icon:()=>''})

// Encodeur minimal d'un relevé, indépendant du décodeur de l'application.
const uint=n=>n<128?[n]:[128+n%128,...uint(Math.floor(n/128))]
const block=(n,data)=>[n*8+2,...uint(data.length),...data]
const str=(n,text)=>block(n,Buffer.from(text))
const f32=(n,value)=>{
  const bytes=Buffer.alloc(4)
  bytes.writeFloatLE(value)
  return [n*8+5,...bytes]
}
const id='2012'
function report({vehicle=id,line='A',trip='6951747'}={}){
  const stamp=uint(Math.floor(Date.now()/1000))
  const header=block(1,[...str(1,'2.0'),24,...stamp])
  const descriptor=block(1,[...str(1,trip),...str(5,line)])
  const position=block(2,[...f32(1,47.47713),...f32(2,-.55074)])
  const v=block(4,[...descriptor,...position,40,...stamp,...block(8,str(1,vehicle))])
  api.positions(Buffer.from([...header,...block(2,[...str(1,vehicle),...v])]).toString('base64'))
}

let start=0
function begin(){
  api.follow(null)
  api.positions(null)
  ms+=1000
  start=ms
  report()
  assert.equal(api.follow(id,false),true)
  assert.equal(api.snapshot(false).follow,id)
}
function advance(age,render=true){
  ms=start+age
  if(render)tick()
}
function waiting(){
  const s=api.snapshot(true)
  assert.equal(s.waiting,id)
  assert.equal(s.follow,null)
  assert.equal(s.simulated,false)
  assert.ok(!s.trains.some(t=>t.id===id))
}
function back(received,context){
  const s=api.snapshot(false)
  assert.equal(s.follow,received?id:null,context)
  assert.equal(s.waiting,null)
  assert.equal(s.trains.length,received?1:0)
}

// Fonctionnement normal, disparition puis retour pendant un glissement.
begin()
advance(90000)
assert.equal(api.snapshot(false).follow,id)
advance(90500)
waiting()
el.pointerdown({clientX:40,clientY:20})
el.pointermove({clientX:70,clientY:20,buttons:1})
advance(149999,false)
report()
back(true)
assert.equal(api.snapshot(false).paused,true,'La carte doit rester libre')
api.resume(id)
assert.equal(api.snapshot(false).paused,false)

for(const stop of [()=>api.follow(null),()=>api.positions(null)]){
  begin()
  advance(91000)
  waiting()
  stop()
  report()
  back(false)
}
begin()
advance(91000)
report({vehicle:'2013'})
waiting()
assert.deepEqual(api.snapshot(true).trains.map(t=>t.id),['2013'])
advance(150000)
back(false)

// Après une suspension, la nouvelle trame peut précéder le premier tick.
// Ne surtout pas appeler snapshot() entre le saut de temps et report().
// Sinon le test déclencherait lui-même l'expiration qu'il doit contrôler.
for(const render of [true,false]){
  for(const [age,data,expected] of [
    [90100,{},true],
    [90100,{trip:'autre'},false],
    [91000,{line:'B'},false],
    [91000,{trip:''},false],
    [150000,{},false],
    [151000,{},false],
  ]){
    begin()
    advance(age,render)
    report(data)
    back(expected,JSON.stringify({age,render,data,expected}))
  }
}
api.end()
console.log('Irigo · expiration, attente, reprise de caméra et suspension vérifiées hors ligne.')
