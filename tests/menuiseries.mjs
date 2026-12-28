import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {styles} from '../app/src/main/assets/atlas/styles-angers.js'
import {lectures} from '../app/src/main/assets/atlas/photo-styles.js'
import {peindre,colonne,teinte,planche,reliefs} from '../app/src/main/assets/atlas/architecture.js'
import {tableaux,vitrage,store,residentiel} from '../app/src/main/assets/atlas/menuiseries.js'
const zones=JSON.parse(file('outils/mail/styles-zones.json'))
const refs=JSON.parse(file('outils/architecture/styles.json'))
assert.equal(zones.length,50)
assert.equal(zones.flat().length,182)
assert.equal(lectures.length,51)
const stylesVerre=new Set()
let stores=0,comparaisons=0
for(const s of styles.slice(1)){
 const {id}=s,[a,b,c]=lectures[id]
 assert(a>=0&&a<b&&b<=255&&Math.abs(c)<256)
 assert.equal(zones[id-1].length,refs[id-1].refs.length)
 for(const [l,t,r,d] of zones[id-1])assert(l>=0&&t>=0&&r<=156&&d<=116&&l<r&&t<d)
 const {l,r,b:bottom,h}=vitrage(s,'baie')
 assert(l<0&&r===-l&&bottom>0&&h<320)
 const tab=planche(s,'baie')
 assert.equal(tab,planche(s,'baie'))
 const original=tab.pix.slice()
 const verres=[...new Set(tab.pix)].sort((x,y)=>x-y)
 stylesVerre.add(verres.join(','))
 if(residentiel(s)){
  const alternative=store(s,tab.pix,128)
  const ecart=alternative.reduce((n,k,i)=>n+(k!==tab.pix[i]),0)
  assert(ecart>200)
  assert.deepEqual(original,tab.pix)
  stores++
 }
 // Le contour part des cotes de la baie en cm et se déforme avec la travée.
 const triangles=[]
 const z={tri(a,b,c,k){
  for(const [x,y,t] of [a,b,c])assert(x>=0&&x<=3.2&&y>0&&y<.13&&t>=0&&t<=3.2)
  assert(k.every(Number.isFinite))
  triangles.push([a,b,c])
 }}
 tableaux(z,s,'baie',(x,y,t)=>[x,y,t],1.6,0,3.2,3.2)
 assert.equal(triangles.length,16)
}
assert(stylesVerre.size>=45)
assert.equal(stores,40)

// Une page de pixels en mémoire remplace le seul appel au DOM.
// Vérifier la travée, l'étage, le sens de lecture et les variantes de store
// aux mêmes coordonnées entre les UV de la promenade et le worker de survol.
globalThis.document={createElement(type){
 assert.equal(type,'canvas')
 return {getContext(){
  return {
   createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
   putImageData:im=>{this.pixels=im.data}
  }
 }}
}}
for(const s of styles.slice(1)){
 const g={kit:s,pan:0,origine:1,mask:0,end:0}
 const f={style:{g}},n=7,len=s.pas*n
 for(const [pan,door] of [[0,null],[1,null],[1,.68]]){
  const c={fillRect(){},drawImage(canvas,x,y){
   const i=x/128,j=2-y/128
   const pixels=canvas.pixels
   for(const u of [16,49,64,78,101])for(const v of [22,49,77,98]){
    const a=len*(1-(i+(u+.5)/128)/n),h=j+1-(v+.5)/128
    const worker=colonne(f,pan,len,a,door,false)
    const actual=teinte(worker,h,s.mur)
    const k=4*(u+128*v)
    const expected=pixels[k+3]?pixels[k]<<16|pixels[k+1]<<8|pixels[k+2]:s.mur
    assert.equal(actual,expected,'style '+s.id+' / '+[pan,i,j,u,v])
    comparaisons++
   }
  }}
  peindre(c,128*n,384,s.mur,s,n,3,pan===0,false,door==null?null:{u:1-door},null,len,9.6,false)
 }
 const sansBaie={fillRect(){},drawImage(){assert.fail('baie mitoyenne')}}
 peindre(sansBaie,256,256,s.mur,s,2,2,true,true,null,null,len,9.6,false)
}
delete globalThis.document

// Même pente au centre. Un pan incomplet sous l’une des joues doit supprimer
// la lucarne sans supprimer les appuis de fenêtres des étages inférieurs.
function lucarnes(aerial,width,id){
 const s=styles[id],g={kit:s,pan:0,origine:1,mask:0,end:0,rise:2}
 const f={id:123,X:0,Y:0}
 const dalle={v:[0,0,50,width,0,50,width,40,78,0,40,78],q:[0,1,2,2,3,0]}
 let enHaut=0,total=0
 const z={aerial,origin:0,close:()=>true,level:()=>0,
  m:{layers:{roofs:true},model:{get:()=>0,mesh:new Map([[f.id,dalle]])},s:9},
  tri(a,b,c,k){
   assert([a,b,c,k].flat().every(Number.isFinite))
   if(Math.min(a[2],b[2],c[2])>5.20)enHaut++
   total++
  },
  box(...args){assert(args.every(Number.isFinite))}
 }
 reliefs(z,f,g,0,[0,0,5],[3.2,0,5],1,0,3.2,0,5,1,false)
 assert(total>0)
 return enHaut
}
for(const aerial of [false,true]){
 for(const id of [1,11,38]){
  assert(lucarnes(aerial,32,id)>0)
  assert.equal(lucarnes(aerial,19,id),0)
 }
 assert.equal(lucarnes(aerial,32,4),0)
}
console.log({panoramas:zones.flat().length,styles:stylesVerre.size,stores,comparaisons})
