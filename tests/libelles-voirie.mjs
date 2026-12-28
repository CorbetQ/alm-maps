import assert from 'node:assert/strict'
import {couvreMarque,protegerMarques} from '../app/src/main/assets/atlas/libelles-voirie.js'
import {passagesMaine} from '../app/src/main/assets/atlas/passages-maine.js'
const zone=[[240,90,4,8]]
assert(couvreMarque(zone,190,90,0,100,14))
assert(!couvreMarque(zone,190,90,Math.PI/2,100,14))
assert(couvreMarque(zone,210,60,Math.PI/4,100,14))
assert(!couvreMarque(zone,210,60,-Math.PI/4,100,14))
for(const q of passagesMaine){
 const [x,y]=q.xy[0]
 for(const angle of [0,.5,1.3,2.4,-2.8]){
  const m={s:5.75,w:400,h:620,screen(u,v){
   return [200+this.s*((u-x)*Math.cos(angle)-(v-y)*Math.sin(angle)),310+this.s*((u-x)*Math.sin(angle)+(v-y)*Math.cos(angle))]
  }}
  const areas=protegerMarques(m,{})
  assert(couvreMarque(areas,200,310,angle,88,14))
  // Un autre bras du même carrefour peut couvrir le coin de l’écran.
  assert([[60,50],[340,50],[60,570],[340,570]].some(([u,v])=>!couvreMarque(areas,u,v,angle,88,14)))
  assert.equal(protegerMarques({...m,moving:true},{}).length,0)
 }
}
console.log('Passages et emprise des textes contrôlés sur cinq orientations.')
import {illuminate} from '../app/src/main/assets/atlas/eclairage.js'
const pixels=Uint32Array.from({length:256},(_,i)=>(i*65793)|0xff000000)
const origin=pixels.slice()
for(const night of [0,.5,1]){
 const pix=pixels.slice()
 illuminate({pix,night,lights:[],W:256,H:1,s:1})
 if(night===0)assert.deepEqual(pix,origin)
 for(let j=1;j<256;j++)for(const shift of [0,8,16]){
  assert((pix[j]>>shift&255)>=(pix[j-1]>>shift&255))
 }
 if(night===1){
  const light=k=>[0,8,16].map(u=>(pix[k]>>u&255)/255).reduce((a,c,i)=>a+[.2126,.7152,.0722][i]*(((c+.055)/1.055)**2.4),.05)
  const contrast=light(254)/light(147)
  assert(contrast>=3)
  console.log('Contraste des tons témoins de chaussée et de marquage', contrast.toFixed(2))
 }
}

// Tester la même emprise sur des résolutions de raster différentes, sans
// dépendance à Canvas. Le cas de l'ouvrage sans fiche garde pick à zéro.
import {masqueBati,placeSurAxe} from '../app/src/main/assets/atlas/libelles-voirie.js'
import {projeterSurvol} from '../app/src/main/assets/atlas/survol-raster.js'
for(const [W,H] of [[291,425],[390,625],[780,1250]]){
 const pick=new Uint32Array(W*H),silhouettes=new Uint8Array(Math.ceil(W*H/8))
 const map={w:390,h:625,pitch:.89,rendered3D:true,layers:{buildings:true},model:{W,H,pick,silhouettes}}
 const bloque=masqueBati(map)
 assert.equal(masqueBati({...map,pitch:0}),undefined)
 assert.equal(masqueBati({...map,rendered3D:false}),undefined)
 assert.equal(masqueBati({...map,layers:{buildings:false}}),undefined)
 const pos=(x,y)=>Math.floor(y*H/map.h)*W+Math.floor(x*W/map.w)
 for(const angle of [0,.001,.7,1.56,Math.PI/2,2.1,3.8,5.58]){
  const i=pos(190+42*Math.cos(angle),300+42*Math.sin(angle))
  pick[i]=34
  assert(bloque(190,300,angle,90,12))
  assert(!bloque(190,300,angle+Math.PI/2,90,12))
  pick[i]=0;silhouettes[i>>3]=1<<(i&7)
  assert(bloque(190,300,angle,90,12))
  silhouettes[i>>3]=0
  assert(!bloque(190,300,angle,90,12))
 }
 const lines=[[{x:-1e4,y:300},{x:0,y:300},{x:0,y:300},{x:420,y:300}]]
 for(const a of [-1.4,-.79,0,.92,1.57]){
  map.screen=(x,y)=>[195+(x-195)*Math.cos(a),312+(x-195)*Math.sin(a)]
  pick[pos(195,312)]=9
  const p=placeSurAxe(map,lines,112,13,(x,y,angle)=>!bloque(x,y,angle,112,13))
  assert(p&&Math.hypot(p[0]-195,p[1]-312)>=55)
  assert(Math.abs((p[0]-195)*Math.sin(a)-(p[1]-312)*Math.cos(a))<.001)
  assert(Math.abs(p[2])<=Math.PI/2)
  pick[pos(195,312)]=0
 }
 assert.equal(placeSurAxe(map,lines,130,13,()=>false),undefined)
}
for(const [id,alpha,depth] of [[-1,0,9],[-1,-.4,9],[0,0,9],[12,0,9],[-1,0,-1]]){
 const W=12,H=12,pix=new Uint32Array(W*H),pick=pix.slice(),front=new Float32Array(W*H),mask=new Uint8Array(18)
 const v=new Float32Array([0,0,depth,11,0,depth,0,11,depth,0xc0c0c0,id,alpha,0,0,0,0,0,0])
 projeterSurvol({v,list:[]},W,H,pix,pick,front,0,mask)
 const p=2*W+3
 assert.equal(pick[p],id>0?id:0)
 assert.equal(!!(mask[p>>3]&(1<<(p&7))),id<0&&depth>0)
}
console.log('Libellés du survol, courbes, masques du bâti et vitrages vérifiés.')

// Conflit de deux voies dans le même couloir. L'axe majeur conserve le
// créneau disponible. Retester avec un masque pleine page puis un plan.
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}}
const {Atlas}=await import('../app/src/main/assets/atlas/atlas.js')
globalThis.document={fonts:{status:'loaded'}}
const axe=(k,name)=>({p:{k,name},lines:[[{x:108,y:133},{x:233,y:133}]]})
const data=()=>({marques:[],road:[axe(2,'Petite rue'),axe(5,'Grand axe')]})
const pick=new Uint32Array(340*260)
const c={save(){},restore(){},rotate(){},translate(){},strokeText(){},fillText(){},measureText(){return {width:86}}}
const atlas=Object.assign(Object.create(Atlas.prototype),{
 w:340,h:260,s:6,pitch:.6,rendered3D:true,layers:{buildings:true},
 model:{W:340,H:260,pick},c,screen:(x,y)=>[x,y]
})
const test=data()
atlas.labels(test,[])
assert.deepEqual(test.visibleLabels.map(l=>l[0]),['Grand axe'])
atlas.labels(test,[[0,0,320,220]])
assert.deepEqual(test.visibleLabels,[])
const preview=data()
atlas.rendered3D=false
atlas.labels(preview,[])
assert(!preview.labelKey)
atlas.rendered3D=true
pick.fill(1)
atlas.labels(preview,[])
assert.deepEqual(preview.visibleLabels,[])
const plan=data()
atlas.pitch=0
atlas.labels(plan,[])
assert.deepEqual(plan.visibleLabels.map(l=>l[0]),['Grand axe'])
console.log('Priorité des axes, réservations, aperçu, survol puis plan vérifiés.')
