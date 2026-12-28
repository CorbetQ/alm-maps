// Le module est compilé une fois. Les visiteurs WebGL et Vulkan n'allouent
// que la petite mémoire de travail pour les façades et les lampes. Le moteur
// logiciel possède sa propre instance, libérée en quittant la promenade.
let code,calcul
const bloc=4096,lot=8192*27
export async function preparerPerspective(bytes){
 try{
  if(!bytes){
   const r=await fetch(new URL('./perspective.wasm',import.meta.url))
   if(!r.ok)return false
   bytes=await r.arrayBuffer()
  }
  const module=await WebAssembly.compile(bytes)
  const e=new WebAssembly.Instance(module).exports
  for(const key of ['facades','lampes','camera','texture','debut','dessiner'])if(typeof e[key]!=='function')return false
  if(e.__heap_base.value>65536||e.__heap_base.value%8)return false
  code=module;calcul=e
  return true
 }catch{return false}
}
if(typeof document!=='undefined')preparerPerspective()

function reserver(e,size){
 const diff=size-e.memory.buffer.byteLength
 if(diff>0)e.memory.grow(Math.ceil(diff/65536))
 return e.memory.buffer
}
function camera(e,x,y,eye,w,h,f){
 e.camera(x,y,eye.z,Math.cos(eye.a),Math.sin(eye.a),Math.cos(eye.pitch),Math.sin(eye.pitch),w,h,f)
}

export function facadesProjetees(rows,eye,W,H,F){
 if(!calcul)return
 const e=calcul,start=e.__heap_base.value
 try{
  const out=[],n=Math.min(bloc,rows.length)*15
  const a=new Float64Array(reserver(e,start+n*8),start,n)
  camera(e,eye.x,eye.y,eye,W,H,F)
  for(let offset=0;offset<rows.length;offset+=bloc){
   const count=Math.min(bloc,rows.length-offset)
   for(let j=0,k=0;j<count;j++){
    const r=rows[offset+j],p=r.a,q=r.b,b=r.B,h=r.A
    if(!(r.len>0))return
    a[k++]=p[0];a[k++]=p[1];a[k++]=p[2]
    a[k++]=q[0];a[k++]=q[1];a[k++]=q[2]
    a[k++]=b[0];a[k++]=b[1];a[k++]=b[2]
    a[k++]=h[0];a[k++]=h[1];a[k++]=h[2]
    a[k++]=r.len;a[k++]=r.base?.[0]||0;a[k++]=r.base?.[1]||0
   }
   const end=e.facades(start,count)*6
   for(let k=0;k<end;k+=6){
    out.push({wall:rows[offset+a[k]],distance:a[k+1],pw:a[k+2],ph:a[k+3],w:a[k+4],h:a[k+5]})
   }
  }
  return out
 }catch{return}
}

export function lampesProches(scene,cam,dst){
 const count=scene.lamps?.length||0
 if(!calcul||count>bloc||dst.length!==24)return false
 const e=calcul,start=e.__heap_base.value,fin=start+24*count
 try{
  const mem=reserver(e,fin+96),a=new Float64Array(mem,start,count*3)
  for(let i=0,k=0;i<count;i++){
   const p=scene.lamps[i]
   a[k++]=p[0];a[k++]=p[1];a[k++]=p[2]
  }
  e.lampes(start,count,cam.x,cam.y,scene.x,scene.y,fin)
  dst.set(new Float32Array(mem,fin,24))
  return true
 }catch{return false}
}

// Aucun second exemplaire complet du maillage dans la mémoire Wasm.
// On transfère les triangles par lots dans l'ordre opaque, dynamique, verre.
// Les atlas restent en mémoire, avec actualisation des seules pages modifiées.
export function renduLogiciel(){
 let e,cache=[],refus=false
 return function dessiner(scene,cam,W,H,F,pix){
  if(refus||!code||W<1||H<1||W>8192||H>8192||W*H>2500000)return false
  const groupes=[scene.data,scene.dynamic,scene.glass]
  for(const a of groupes)if(a?.length&&(!(a instanceof Float32Array)||a.length%27))return false
  try{
   e??=new WebAssembly.Instance(code).exports
   const depart=e.__heap_base.value
   let fin=depart+lot*4
   const disposition=[]
   // Les pages optionnelles sont en fin de mémoire. En ouvrir une ne
   // déplace pas les grands atlas fixes déjà chargés.
   for(const i of [0,1,2,5,4,3]){
    const c=scene.maps[i],w=c?.width||0,h=c?.height||0
    if(w>4096||h>4096||i===5&&c&&(w!==1024||h!==1024))return false
    const version=i===3?scene.wallVersion:i===5?scene.pavingVersion:0
    disposition.push({i,c,w,h,version,offset:fin})
    fin+=w*h*4
   }
   const needed=fin+W*H*8
   if(needed>134217728)return false
   const mem=reserver(e,needed)
   const octets=new Uint8Array(mem)
   for(const page of disposition){
    const {i,c,w,h,version,offset}=page,old=cache[i]
    if(old&&old.c===c&&old.version===version&&old.offset===offset&&old.w===w&&old.h===h)continue
    if(c&&w&&h){
     const ctx=c.getContext('2d')
     const lignes=Math.max(1,Math.floor(262144/w))
     for(let y=0;y<h;y+=lignes){
      const bande=ctx.getImageData(0,y,w,Math.min(lignes,h-y))
      octets.set(bande.data,offset+y*w*4)
     }
    }
    if(!e.texture(i,w,h,offset))throw Error('Atlas de promenade invalide')
    cache[i]=page
   }
   camera(e,scene.x-cam.x,scene.y-cam.y,cam,W,H,F)
   if(!e.debut(fin,scene.placage?.[0],scene.placage?.[1],scene.innerUV?.[0],scene.innerUV?.[1]))return false
   const sommets=new Float32Array(mem,depart,lot)
   for(const a of groupes)if(a)for(let i=0;i<a.length;i+=lot){
    const n=Math.min(a.length-i,lot)
    sommets.set(a.subarray(i,i+n))
    e.dessiner(depart,n/27)
   }
   pix.set(octets.subarray(fin,fin+W*H*4))
   return true
  }catch{
   refus=true;e=null;cache=[]
   return false
  }
 }
}

// Préparer les 273 abscisses et ordonnées en C++. Le relevé à chaque nœud
// continue d'interroger les ouvrages de la scène, sans modifier leur altitude.
export function maillageProche(scene,terrain,X,Y,pas,rayon){
 if(!calcul?.grille||!calcul.bande||!(scene.va instanceof Float32Array))return false
 const e=calcul,start=e.__heap_base.value,n=273
 const etat=start+8*(n*n+2*n),temp=(etat+n*n+3)&~3
 const ancien=scene.n
 try{
  const mem=reserver(e,temp+4*54*(n-1))
  const a=new Float64Array(mem,start,n*n+2*n)
  const flags=new Uint8Array(mem,etat,n*n)
  const sortie=new Float32Array(mem,temp,54*(n-1))
  const {x,y,m}=scene
  const cells=e.grille(start,etat,X,Y,pas,m.X,m.Y,rayon)
  const fin=ancien+cells*54
  let data=scene.va
  if(fin>data.length){
   // Atteindre la même capacité que les agrandissements successifs
   // de Scene.point, sans recopier les tableaux intermédiaires.
   let length=Math.max(1,data.length)
   while(length<fin)length*=2
   data=new Float32Array(length)
   data.set(scene.va.subarray(0,ancien))
  }
  let pos=ancien
  for(let j=0;j<n;j++){
   for(let i=0,k=j*n;i<n;i++,k++)if(flags[k]&1)a[2*n+k]=terrain(a[i],a[j+n])
   if(!j)continue
   const len=e.bande(start,etat,j-1,x,y,temp)
   data.set(sortie.subarray(0,len),pos)
   pos+=len
  }
  if(pos!==fin)return false
  scene.va=data;scene.n=fin
  return true
 }catch{return false}
}
