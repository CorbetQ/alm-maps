// Port local binaire AndroidX, absent dans le navigateur et sur WebView ancienne.
// Aucun shader, chemin de fichier ou pointeur ne provient de la page.
const port=globalThis.AtlasGPU
const block=1024*1024
let queue=Promise.resolve(),counter=0,broken=false,waiting=null,sequence=0
export const disponible=()=>!!port&&!broken
export const mesures={}
// Les coûts incluent les messages et la lecture du tampon. Les conserver
// localement pour comparer un même parcours, sans envoyer de coordonnées.
function noter(op,ms){
 const list=mesures[op]??=[]
 if(list.length===100)list.shift()
 list.push(ms)
}
if(port)port.onmessage=({data})=>{
 if(!waiting)return
 const {done,timeout}=waiting;waiting=null;clearTimeout(timeout)
 done(data)
}
// À la première image seulement, le pilote peut compiler la chaîne Vulkan
// pendant plusieurs secondes. La page affiche le rendu de référence en parallèle.
function send(data,froid){
 return new Promise((done,fail)=>{
  const timeout=setTimeout(()=>{
   broken=true;waiting=null
   fail(Object.assign(Error('Délai de calcul Vulkan dépassé'),{timeout:true}))
  },froid?45000:8500)
  waiting={done,timeout}
  try{port.postMessage(data)}
  catch(e){clearTimeout(timeout);broken=true;waiting=null;fail(e)}
 })
}
// Un seul fragment transmis à la fois, le suivant attend l’accusé du précédent.
// Évite une copie monolithique supplémentaire de tous les atlas de textures.
export function calcul(op,parts,size,valid=()=>true){
 const run=async()=>{
  if(!disponible()||!valid()||!(size>0&&size<=128*block&&size%4===0))throw Error('Paquet Vulkan refusé')
  const id=counter=counter%0x7ffffffe+1,t=performance.now()
  let offset=0,used=0,packet
  for(const a of parts){
   if(!(a instanceof Uint8Array)||offset+used+a.length>size)throw Error('Taille de paquet')
   for(let i=0;i<a.length;){
    if(!used){
     // Le canal a confirmé la copie du fragment précédent. Si la WebView
     // a transféré la propriété du buffer, sa longueur est revenue à zéro.
     const taille=16+Math.min(block,size-offset)
     // Éviter la remise en circulation d’un même buffer sur les
     // très longues séries de textures du WebView Android.
     if(op===1||packet?.byteLength!==taille)packet=new Uint8Array(taille)
     new Uint32Array(packet.buffer,0,4).set([op,id,size,offset])
    }
    const n=Math.min(a.length-i,packet.length-16-used)
    packet.set(a.subarray(i,i+n),16+used);used+=n;i+=n
    if(used+16!==packet.length)continue
    if(!valid())throw Error('Révision remplacée')
    // La première transmission de rue peut chevaucher la création de la
    // surface. Garder la marge de démarrage pour ses fragments aussi.
    const froid=!mesures[op]?.length&&(op===1||offset+used===size)
    let result
    try{result=await send(packet.buffer,froid)}
    catch(e){
     const motif=e?.timeout?'délai':'envoi'
     // Les journaux n'incluent ni exception brute, ni données de caméra.
     throw Object.assign(Error('Passerelle Vulkan'),{motif,offset})
    }
    offset+=used;used=0
    if(offset===size){
     if(!(result instanceof ArrayBuffer)||!result.byteLength)throw Error('Calcul indisponible')
     noter(op,performance.now()-t)
     return new Uint8Array(result)
    }
    if(result!=='suite')throw Error('Fragment refusé')
   }
  }
  throw Error('Paquet incomplet')
 }
 const next=queue.then(run)
 queue=next.catch(()=>{})
 return next
}
export function libereRue(){
 sequence++
 return calcul(5,[new Uint8Array(4)],4).catch(()=>{})
}

// Les dix premières valeurs décrivent la source et la matrice inverse de
// l’image. Une nouvelle caméra réutilise la même grille, sans renvoyer le plan.
export function pose(w,h,W,H,matrix){
 const b=new ArrayBuffer(64)
 new Uint32Array(b,0,4).set([w,h,W,H])
 new Float32Array(b,16).set([matrix.a,matrix.c,matrix.e,0,matrix.b,matrix.d,matrix.f])
 return new Uint8Array(b)
}
const moves=new WeakMap()
export function projeterCarte(m,old,image){
 if(!disponible()||!m.moving)return false
 let p=moves.get(m)
 if(!p){p={};moves.set(m,p)}
 if(p.busy||p.stop)return false
 const {width:w,height:h}=image,{width:W,height:H}=m.el
 if(!w||!h||w*h>4194304||W*H>4194304)return false
 const inv=m.c.getTransform().translate(-old.w/2,-old.h/2).scale(old.w/w,old.h/h).inverse()
 const X=m.X,Y=m.Y,s=m.s,a=m.angle,pitch=m.pitch,key=sequence
 // L’affichage immédiat reste disponible pendant le premier transfert.
 const valid=()=>m.moving&&m.el.width===W&&m.el.height===H&&sequence===key
 const prefix=pose(w,h,W,H,inv)
 const load=old!==p.view||image!==p.source||p.key!==key
 function* source(){
  yield prefix
  if(load)yield new Uint8Array(image.getContext('2d').getImageData(0,0,w,h).data.buffer)
 }
 p.busy=true
 const t=performance.now()
 calcul(4,source(),64+(load?w*h*4:0),valid).then(data=>{
  if(data.length!==4*W*H)throw Error('Dimensions de la projection')
  p.view=old;p.source=image;p.key=key
  if(!load&&performance.now()-t>48&&(p.slow=(p.slow||0)+1)>=3)p.stop=true
  // Ne jamais recouvrir une autre position, un changement de vue ou les textes
  // de l’image finale par une réponse arrivée tardivement.
  if(!valid()||m.X!==X||m.Y!==Y||m.s!==s||m.angle!==a||m.pitch!==pitch)return
  const tile=p.tile??=document.createElement('canvas')
  if(tile.width!==W||tile.height!==H){tile.width=W;tile.height=H}
  tile.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer),W,H),0,0)
  m.c.save();m.c.resetTransform();m.c.drawImage(tile,0,0);m.c.restore()
 }).catch(()=>{p.view=null;if(valid())p.stop=true}).finally(()=>{p.busy=false})
 return true
}
