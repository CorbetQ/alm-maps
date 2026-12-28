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
