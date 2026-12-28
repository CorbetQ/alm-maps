import {calcul,libereRue} from './vulkan.js'
import {morceauxScene,tailleScene,paquetImage} from './paquet-pieton.js'

// Les pixels du mélange Vulkan sont prémultipliés. ImageData attend du RGBA
// droit. Le ciel CSS est visible derrière les zones transparentes.
export function imageDroite(data){
 const c=new Uint8ClampedArray(data.buffer,data.byteOffset,data.byteLength)
 const words=new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4)
 for(let i=0;i<words.length;i++){
  const alpha=words[i]>>>24
  if(!alpha||alpha===255)continue
  const factor=255/alpha,j=i*4
  c[j]*=factor;c[j+1]*=factor;c[j+2]*=factor
 }
 return c
}
export function marcheNative(el,classique){
 const ctx=el.getContext('2d')
 if(!ctx)throw Error('Surface indisponible')
 let next,uploaded,fallback,surface,working=false,closed=false,slow=0
 let retry=0
 const direct=location.origin==='https://appassets.androidplatform.net'
 const visible=ok=>document.documentElement.classList.toggle('rue-directe',ok)
 function secours(erreur){
  const motif=erreur?.motif==='délai'||erreur?.motif==='envoi'
   ?erreur.motif+' '+(erreur.offset>>>0)
   :erreur?.name==='SecurityError'?'lecture interdite'
   :erreur?.message==='Fragment refusé'?'fragment refusé'
   :erreur?.message==='Calcul indisponible'?'calcul refusé'
   :erreur?.message==='Pilote trop lent'?'lecture lente'
   :erreur?.message==='Taille de paquet'?'taille de scène'
   :erreur?.message==='Paquet Vulkan refusé'?'canal indisponible':'scène incomplète'
  globalThis.Angers?.message?.(JSON.stringify(['rendu','Repli promenade · '+motif]))
  visible(false)
  surface=document.createElement('canvas')
  try{fallback=classique(surface)}
  catch{surface=document.createElement('canvas');fallback=classique(surface,true)}
  globalThis.Angers?.message?.(JSON.stringify(['projection',fallback.webgl?'Secours WebGL':'Secours CPU']))
  uploaded=null
  libereRue()
 }
 async function render(job){
  const {scene,w,h,version}=job
  const valid=()=>!closed&&version===scene.revision&&(!next||next.scene===scene)
  const previous=uploaded?.scene===scene?uploaded:null
  if(!previous||previous.version!==version){
   const meta={scene,version,wallVersion:scene.wallVersion,pavingVersion:scene.pavingVersion}
   const size=tailleScene(scene,previous)
   const ack=await calcul(1,morceauxScene(scene,previous),size,valid)
   if(ack.byteLength!==4)throw Error('Échec du chargement')
   uploaded=meta
  }
  if(!valid())return
  // Pendant le chargement, plusieurs dizaines de poses peuvent être remplacées.
  // Une seule caméra récente arrive au moteur, jamais de file d’images en retard.
  if(next?.scene===scene&&next.version===version&&next.w===w&&next.h===h){job=next;next=null}
  const camera=paquetImage(scene,job.cam,w,h,job.f)
  const t=performance.now()
  if(direct&&t>=retry){
   try{
    const ack=await calcul(8,[camera],camera.length,valid)
    if(ack.length!==4||new DataView(ack.buffer,ack.byteOffset).getUint32(0,true)!==8)throw Error('Surface indisponible')
    if(valid()&&el.width===w&&el.height===h)visible(true)
    return
   }catch{
    if(!valid())return
    retry=performance.now()+1500
    visible(false)
   }
  }
  const pixels=await calcul(2,[camera],camera.length,valid)
  if(!valid()||el.width!==w||el.height!==h)return
  if(pixels.length!==w*h*4)throw Error('Trame incomplète')
  ctx.putImageData(new ImageData(imageDroite(pixels),w,h),0,0)
  // Seuil de secours pour un pilote qui fige réellement la visite.
  slow=performance.now()-t>160?slow+1:0
  if(slow>=4)throw Error('Pilote trop lent')
 }
 async function pump(){
  working=true
  try{
   while(!closed&&next){
    const job=next;next=null
    if(fallback){
     const {scene,cam,w,h,f}=job
     if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
     fallback.draw(scene,cam,w,h,f)
     ctx.clearRect(0,0,w,h);ctx.drawImage(surface,0,0)
    }else{
     try{await render(job)}
     catch(erreur){
      if(closed)return
      if(next&&(next.scene!==job.scene||job.scene.revision!==job.version))continue
      secours(erreur);next??=job
     }
    }
   }
  }finally{working=false}
 }
 return {
  get envoi(){return working&&!uploaded&&!fallback},
  get soft(){return !!fallback?.soft},
  draw(scene,cam,w,h,f){
   if(closed)return
   next={scene,cam:{...cam},w,h,f,version:scene.revision}
   if(!working)pump()
  },
  drop(){
   closed=true;next=uploaded=null;visible(false)
   if(fallback)fallback.drop()
   else libereRue()
  }
 }
}
