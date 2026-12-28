import assert from 'node:assert/strict'
const MiB=1024**2
let data=[],refuse=false,previous,shared=0
globalThis.AtlasGPU={postMessage(b){
 const [op,id,len,offset]=new Uint32Array(b,0,4)
 assert.ok(id&&op===4&&b.byteLength<=MiB+16)
 if(previous===b)shared++
 previous=b
 data.push([len,offset,b.byteLength-16])
 queueMicrotask(()=>this.onmessage({data:refuse?'erreur':offset+b.byteLength-16===len?new ArrayBuffer(16):'suite'}))
}}
const {calcul,pose,mesures}=await import('../app/src/main/assets/atlas/vulkan.js')
const {imageDroite}=await import('../app/src/main/assets/atlas/vulkan-pieton.js')
const a=pose(15,9,38,12,{a:1,b:2,c:3,d:4,e:5,f:6})
assert.deepEqual([...new Uint32Array(a.buffer,0,4)],[15,9,38,12])
assert.deepEqual([...new Float32Array(a.buffer,16,8)],[1,3,5,0,2,4,6,0])
const total=2*MiB+48
const jobs=[calcul(4,[a,new Uint8Array(total-64)],total),calcul(4,[a],64)]
const results=await Promise.all(jobs)
assert.deepEqual(data,[[total,0,MiB],[total,MiB,MiB],[total,2*MiB,48],[64,0,64]])
assert.equal(shared,1)
assert.equal(results[1].length,16)
assert.equal(mesures[4].length,2)
assert.deepEqual([...imageDroite(new Uint8Array([0,8,64,128,255,255,255,255]))],[0,16,128,128,255,255,255,255])
await assert.rejects(calcul(4,[a],68))
await assert.rejects(calcul(4,[a],64,()=>false))
refuse=true
await assert.rejects(calcul(4,[a],64))
refuse=false
assert.equal((await calcul(4,[a],64)).length,16)
console.log('Passerelle binaire, reprise, transparence, matrices et annulation vérifiées.')
const {temoin,choisirSurvol}=await import('../app/src/main/assets/atlas/choix-survol.js')
const test=temoin(Uint32Array.of(0xff00ff8e),Uint32Array.of(15),Float32Array.of(4.5),Uint8Array.of(1))
const check=new Uint32Array([0xff00ff8d,15,0,1])
new Float32Array(check.buffer)[2]=4.52
assert(test(check.buffer))
check[3]=0;assert(!test(check.buffer))
check[3]=1;check[1]=7;assert(!test(check.buffer))
check[1]=15;check[0]--;assert(!test(check.buffer))
check[0]++;check[2]=0x7fc00000;assert(!test(check.buffer))
assert(choisirSurvol(10,8,true))
assert(!choisirSurvol(10,9.3,true))
assert(!choisirSurvol(10,8,false))
assert(!choisirSurvol(10,0,true))
const {couvreEcran}=await import('../app/src/main/assets/atlas/plan-couvert.js')
const old={x:22,y:130,a:0,w:390,h:640,s:2,cp:.8}
const now={X:22,Y:130,w:390,h:640,s:2.1,cp:.8,ca:1,sa:0}
assert(couvreEcran(now,old))
assert(!couvreEcran({...now,ca:0,sa:1},old))
assert(!couvreEcran({...now,X:29},old))
assert(!couvreEcran({...now,s:1.9},old))
assert(!couvreEcran({...now,cp:.6},old))

// Une panne en cours de chargement ne doit jamais être confondue avec
// une présentation réussie. Ni message d’exception, ni position dans les traces.
const events=[]
globalThis.Angers={message:s=>events.push(JSON.parse(s))}
globalThis.location={origin:'https://appassets.androidplatform.net'}
globalThis.document={
 documentElement:{classList:{toggle(){}}},
 createElement(){return {}}
}
globalThis.AtlasGPU.postMessage=b=>{
 const op=new Uint32Array(b,0,1)[0]
 if(op===1)throw Error('contenu privé de test')
 queueMicrotask(()=>globalThis.AtlasGPU.onmessage({data:new ArrayBuffer(4)}))
}
const {marcheNative}=await import('../app/src/main/assets/atlas/vulkan-pieton.js')
let drawn=0
const surface={getContext:()=>({clearRect(){},drawImage(){drawn++}})}
const renderer=marcheNative(surface,()=>({webgl:true,draw(){},drop(){}}))
renderer.draw({revision:0,data:new Float32Array(27),maps:[]},{},20,10,5)
await new Promise(r=>setImmediate(r))
assert.equal(drawn,1)
assert.deepEqual(events,[['rendu','Repli promenade · envoi 0'],['projection','Secours WebGL']])
renderer.drop()
