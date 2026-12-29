// Exercer le même échantillonneur et le même changement de grilles qu'en 3D.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {Paysage} from '../app/src/main/assets/atlas/paysage.js'
import {chargerRelief,reliefHistorique} from '../app/src/main/assets/atlas/relief-temps.js'
const read=name=>readFileSync(new URL('../app/src/main/assets/atlas/'+name,import.meta.url))
const files=['relief-temps.bin','plateformes.bin','prairie.bin']
globalThis.fetch=async url=>{
 assert(files.includes(url.slice(2)))
 return new Response(read(url.slice(2)))
}
await chargerRelief()
const index=files.flatMap(path=>{
 const raw=gunzipSync(read(path))
 return JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)))
})
const modele=Object.assign(Object.create(Paysage.prototype),{map:{},heightKeys:new Set(),heightCache:new Map()})
const master=new Map()
function tuile(src,k,n,d){
 const key=src+'/'+k+'-'+n
 if(modele.heightCache.has(key))return modele.heightCache.get(key)
 const i=n%d.nx*d.cw,j=Math.floor(n/d.nx)*d.ch
 const width=Math.min(d.cw+1,d.width-i),height=Math.min(d.ch+1,d.height-j)
 const buf=gunzipSync(read((src==='terrain'?'data/':'')+key+'.bin'))
 const data=new Int16Array(buf.buffer,buf.byteOffset,buf.byteLength/2)
 assert.equal(data.length,width*height)
 for(let t=width;t<data.length;t++)data[t]+=data[t-width]
 const g={key,data,x:d.x+d.step*i,y:d.y+d.step*j,step:d.step,width,height}
 master.set(key,data.slice())
 modele.heightCache.set(key,g)
 modele.heightKeys.add(key)
 return g
}
const dates=[1900,1925,1950,1965,1980,2000,2010,0]
let bords=0
for(const src of ['deniveles','terrain']){
 const meta=JSON.parse(read(src==='deniveles'?'deniveles/grilles.json':'data/terrain/terrain.json'))
 for(const k of ['centre','angers','metro']){
  const d=meta[k]
  const n=t=>tuile(src,k,t,d)
  const concerne=t=>index.some(([cle])=>cle===src+'/'+k+'-'+t)
  for(let t=0;t<d.nx*d.ny;t++){
   const droite=t%d.nx<d.nx-1,bas=t+d.nx<d.nx*d.ny
   const x=droite&&(concerne(t)||concerne(t+1)),y=bas&&(concerne(t)||concerne(t+d.nx))
   if(!(x||y||concerne(t)))continue
   for(const an of dates){
    const brut=n(t),g=reliefHistorique(brut,an)
    assert.equal(g,reliefHistorique(n(t),an))
    const actif=an>0&&index.some(([cle,fin])=>cle===brut.key&&an<=fin)
    if(!actif)assert.equal(g,n(t))
    else{
     assert.notEqual(g.key,n(t).key)
     assert(g.data.some((v,i)=>v!==brut.data[i]))
    }
    if(x){
     const r=reliefHistorique(n(t+1),an)
     for(let i=0;i<g.height;i++)assert.equal(g.data[(i+1)*g.width-1],r.data[i*r.width])
     bords++
    }
    if(y){
     const r=reliefHistorique(n(t+d.nx),an)
     assert.deepEqual(g.data.subarray(-g.width),r.data.subarray(0,r.width))
     bords++
    }
   }
  }
 }
}
for(const [key] of index)assert(modele.heightCache.has(key))
const R=6378137*Math.cos(47.47*Math.PI/180)
function proj(x,y){return [(x+.555)*R*Math.PI/180,R*(Math.asinh(Math.tan(47.47*Math.PI/180))-Math.asinh(Math.tan(y*Math.PI/180)))]}
const points=[[111,-826],[-315,-201],[710,-2100],proj(-.5448544,47.3909837),proj(-.5350189,47.3948739),proj(-.57024,47.49394),proj(-.59118,47.49062)]
function profil(an){
 modele.map.temps=an?{relief:g=>reliefHistorique(g,an)}:null
 modele.niveaux()
 return points.map(p=>+modele.get(...p).toFixed(1))
}
const niveaux=new Map()
for(const an of [0,1900,1925,2010,1965,1980,2000,1950]){
 const v=profil(an)
 console.log(an||'LiDAR',v.join(' '))
 niveaux.set(an,v)
}
assert.deepEqual(profil(0),niveaux.get(2010))
assert.deepEqual(profil(1900),niveaux.get(1965))
assert.deepEqual(profil(1900),niveaux.get(1950))
assert.deepEqual(profil(1925),niveaux.get(1950))
assert.deepEqual(profil(1980).slice(0,2),profil(0).slice(0,2))
for(const [key,g] of modele.heightCache)assert.deepEqual(g.data,master.get(key))
console.log(index.length,'blocs,',bords,'bords vérifiés')
// Les trémies se comblent, le remblai sur la vallée se résorbe. Conserver
// en 1980 la rocade traversant le coteau et en 2010 les deux têtes de l’A11.
const present=profil(0),ancien=profil(1965),intermediaire=profil(2000)
assert(ancien[0]-present[0]>4&&ancien[1]-present[1]>1&&ancien[2]-present[2]>2)
assert(present[3]-intermediaire[3]>7)
assert(ancien[4]-present[4]>4)
assert.equal(profil(1980)[4],present[4])
assert(intermediaire[5]-present[5]>4&&intermediaire[6]-present[6]>6)

// ALC-020. La levée au sud de Vrigné ne doit pas survivre à la chaussée.
// Les repères de 2000 et 2010 doivent retrouver la grille source, y compris
// après consultation de la variante dans le comparateur.
const vrigne=proj(-.4562169,47.5057603)
for(const an of [0,1925,1980,2000,1950,1965,1900,2010,0]){
 profil(an)
 const z=modele.get(...vrigne)
 if(an&&an<=1980)assert(z>34&&z<36,'remblai conservé en '+an)
 else assert(Math.abs(z-38.46)<.15,'profil contemporain altéré en '+an)
}
