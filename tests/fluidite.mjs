// Exécuter avec Node 24, sans écran ni réseau.
import assert from 'node:assert/strict'
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {Atlas,wgs}=await import('../app/src/main/assets/atlas/atlas.js')
const {Paysage}=await import('../app/src/main/assets/atlas/paysage.js')

const events=[]
const el={
 setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0}},
 addEventListener(type,fn){this[type]=fn}
}
const m=Object.assign(Object.create(Atlas.prototype),{
 el,anim:0,w:390,h:625,d:1.7,X:0,Y:0,s:1,minScale:.01,angle:0,pitch:.6,
 layers:{labels:true},redraw(){events.push(this.moving)},hit(){events.push('clic')}
})
m.basis()
m.events()
const pointer=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0,pointerType:'touch'})
const a=pointer(1,60,130),b=pointer(2,180,190)
el.onpointerdown(a)
el.onpointerdown(b)
el.onpointermove(pointer(2,220,260))
assert.ok(m.s>1&&m.angle!==0)
assert.equal(m.moving,true)
await new Promise(r=>setTimeout(r,200))
assert.equal(m.moving,true,'le geste continue pendant une pause')
el.onpointerup(b)
assert.equal(m.moving,true,'un doigt reste posé')
el.onpointermove(pointer(1,80,145))
el.onpointerup(a)
el.onlostpointercapture(a)
assert.deepEqual(events,[true,true,false])
el.onpointerdown(a)
el.onpointermove(pointer(1,65,136))
el.onpointerup(a)
assert.deepEqual(events.slice(-2),['clic',false])
el.onpointerdown(a)
el.onpointermove(pointer(1,100,175))
el.onpointercancel(a)
assert.deepEqual(events.slice(-2),[true,false])

// Le suivi peut effectuer un recentrage lointain sans changement de zoom.
let now=0,tick
globalThis.performance={now:()=>now}
globalThis.matchMedia=()=>({matches:false})
globalThis.requestAnimationFrame=f=>{tick=f}
const s=m.s
m.fly(wgs([3000,-3500]),s,m.angle,m.pitch,false,true)
now=325;tick()
assert.equal(m.s,s)
assert.ok(m.moving)
now=770;tick()
assert.equal(m.moving,false)
assert.ok(Math.abs(m.X-3000)<.00001)
const model=Object.assign(Object.create(Paysage.prototype),{map:m,revision:0})
const key=model.viewKey()
m.hydroRevision=1
assert.notEqual(model.viewKey(),key)
m.hydroRevision=0
assert.equal(model.viewKey(),key)
m.layers.labels=false
assert.notEqual(model.viewKey(),key)
// Une rame change de cible pendant que le worker travaille. Le retour
// du worker doit permettre de préparer la vue définitive.
m.bounds=[-.8,47.2,-.2,47.7]
m.model=model
m.roads={pending:false}
m.streets={pending:false}
model.job={key:'calcul précédent'}
let previews=0
m.gesture=()=>{previews++}
m.draw()
assert.equal(previews,1)
model.job=null
model.terrain=()=>{throw new Error('préparation de la nouvelle cible')}
assert.throws(()=>m.draw(),/préparation de la nouvelle cible/)
assert.equal(previews,1)
console.log('Pincement, pause, glissement, clic, annulation, recentrage et invalidation vérifiés.')
