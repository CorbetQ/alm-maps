// Les plaques sont cuites par Blender. Cette bibliothèque fonctionne aussi
// dans le worker sans DOM. Aucune conversion PNG ni requête au changement de vue.
import {plaques} from './reliefs-blender.js'

const pierre=new Set([1,2,3,8,14,15,16,18,19,21,22,27,29,33,38,40,41,43,44])
const metal=new Set([28,32,36,37,42,46,47,48,49,50])
export function parement(style){
 const id=style?.g?.kit?.id
 if(style?.tech==='halle'||metal.has(id))return 'bardage'
 if(id===17)return 'schiste'
 if(id===34)return 'bois'
 return pierre.has(id)?'tuffeau':'enduit'
}
export function couverture(style){
 const k=style?.roof
 if(k===0xa15e49||k===0xc37850||k===0x967668)return 'tuile'
 if(k===0x9ca9ad||k===0xb9c2c2||style?.g?.kit?.couverture==='terrasse'||style?.tech==='halle')return 'zinc'
 return 'ardoise'
}

const banque=new Map(),resolutions=new Map()
export function tuileGrise(nom,niveau=0){
 if(!Number.isInteger(niveau)||niveau<0||niveau>3)throw new RangeError('Niveau de plaque')
 let niveaux=banque.get(nom)
 if(!niveaux){
  const source=atob(plaques[nom]),data=new Uint8Array(source.length)
  for(let i=0;i<source.length;i++)data[i]=source.charCodeAt(i)
  banque.set(nom,niveaux=[data])
 }
 // Quatre niveaux au maximum. Chaque pixel filtré couvre quatre voisins.
 while(niveaux.length<=niveau){
  const t=niveaux[niveaux.length-1],s=Math.sqrt(t.length),out=new Uint8Array(t.length/4)
  for(let j=0,k=0;j<s;j+=2)for(let i=0;i<s;i+=2){
   const o=i+j*s
   out[k++]=(t[o]+t[o+1]+t[o+s]+t[o+s+1]+2)>>2
  }
  niveaux.push(out)
 }
 return niveaux[niveau]
}

const bord=v=>Math.max(0,Math.min(255,v))
function couleur(c,g){
 const k=g-128
 return (bord((c>>16)+k)<<16)|(bord(((c>>8)&255)+k)<<8)|bord((c&255)+k)
}
export function plaque(nom,densite){
 if(densite<2.8)return null
 const route=nom==='enrobe',px=route?256:128,metres=route?12:3.2
 const f=densite*metres/px
 const niveau=f>=.65?0:f>=.325?1:f>=.1625?2:3
 let cache=resolutions.get(nom)
 if(!cache)resolutions.set(nom,cache=[])
 if(cache[niveau])return cache[niveau]
 const data=tuileGrise(nom,niveau),taille=px>>niveau
 return cache[niveau]={data,taille,masque:taille-1,facteur:taille/metres}
}
export function patiner(c,t,u,v){
 if(!t)return c
 const x=Math.floor(u*t.facteur)&t.masque,y=Math.floor(v*t.facteur)&t.masque
 return couleur(c,t.data[x+y*t.taille])
}
export function patine(c,nom,u,v,densite){
 return patiner(c,plaque(nom,densite),u,v)
}

const cache=new Map()
export function tuileCanvas(nom,c){
 const key=nom+':'+c
 if(cache.has(key)){
  const item=cache.get(key)
  cache.delete(key);cache.set(key,item)
  return item
 }
 const g=tuileGrise(nom),n=Math.sqrt(g.length)
 const el=typeof document==='undefined'?new OffscreenCanvas(n,n):document.createElement('canvas')
 el.width=el.height=n
 const ctx=el.getContext('2d'),im=ctx.createImageData(n,n)
 for(let i=0;i<g.length;i++){
  const k=couleur(c,g[i])
  im.data[i*4]=k>>16;im.data[i*4+1]=(k>>8)&255;im.data[i*4+2]=k&255;im.data[i*4+3]=255
 }
 ctx.putImageData(im,0,0)
 if(cache.size>=24)cache.delete(cache.keys().next().value)
 cache.set(key,el)
 return el
}

const rubans=new WeakMap()
export function enrobe(c){
 if(!c.createPattern||typeof document==='undefined'&&typeof OffscreenCanvas==='undefined')return null
 if(rubans.has(c))return rubans.get(c)
 const motif=c.createPattern(tuileCanvas('enrobe',0x84939f),'repeat')
 if(!motif)return null
 motif.setTransform({a:12/256,d:12/256})
 rubans.set(c,motif)
 return motif
}
