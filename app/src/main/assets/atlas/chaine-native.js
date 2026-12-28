// Adaptation par instance de carte. Le coût inclut le paquet, les copies et
// le retour de la WebView. Le moteur historique garde la main à froid.
import {paquetSurvol,lireSurvol} from './paquet-survol.js'
import {projeterSurvol} from './survol-raster.js'
import {temoin,choisirSurvol} from './choix-survol.js'
import {preparerLocal} from './survol-local.js'
import {reliefNatif,bilanTerrain} from './terrain-vulkan.js'

export function chaineNative(envoyer,notifier){
 const maintenant=()=>performance.timeOrigin+performance.now()
 let actif=0,occuper=false,essais=0,echecs=0,limite=250,stop=false
 const mesures=[]
 let local,cpu
 preparerLocal().then(module=>{if(module.disponible)local=module})
 const noms={0:'classique',3:'Vulkan',7:'C++ Android',8:'C++ local'}
 let dernierTerrain=''
 const indiquer=()=>notifier('Survol · '+noms[actif])
 function suivant(op,ms,ref,ok){
  if(ok&&choisirSurvol(ref,ms,true))mesures.push({op,ms,ref})
  if(++essais<4)return
  // Chacun des deux moteurs doit avoir été à la fois fidèle et plus rapide
  // à deux reprises, sur des scènes dont la densité peut être différente.
  const candidats=[3,cpu].map(op=>{
   const tests=mesures.filter(x=>x.op===op)
   const somme=k=>tests.reduce((v,t)=>v+t[k],0)
   return tests.length===2?{op,ratio:somme('ms')/somme('ref'),ref:somme('ref')/2}:null
  }).filter(Boolean).sort((a,b)=>a.ratio-b.ratio)
  const rapide=candidats[0]
  if(rapide){
   actif=rapide.op
   limite=Math.min(250,Math.max(32,rapide.ref*1.25))
  }else stop=true
  indiquer()
 }
 async function projection(...a){
  if(stop||occuper){projeterSurvol(...a);return}
  // Un seul chemin CPU pour les deux essais. Le noyau C++ du worker
  // évite le transit des textures par le fil d'interface de la WebView.
  if(!a[0]?.v?.length){projeterSurvol(...a);return}
  if(!actif&&essais===1)cpu=local?8:7
  const op=actif||(essais%2?cpu:3)
  if(op===8){
   if(actif){
    const t=performance.now()
    const ok=local.projeter(...a)
    if(!ok||performance.now()-t>limite){actif=0;stop=true;indiquer()}
    if(!ok)projeterSurvol(...a)
    return
   }
   // Ces copies de contrôle n'existent que lors de l'étalonnage.
   const n=a[3].length
   if(n>1500000){projeterSurvol(...a);suivant(op,0,0,false);return}
   const copie=new ArrayBuffer(12*n+(a[7]?Math.ceil(n/32)*4:0)),b=a.slice()
   for(const i of [3,4,5,7]){
    if(a[i]==null)continue
    b[i]=new a[i].constructor(copie,(i===7?3:i-3)*4*n,a[i].length)
    b[i].set(a[i])
   }
   const t=performance.now(),ok=local.projeter(...b),fin=performance.now()
   projeterSurvol(...a)
   const ref=performance.now()-fin
   suivant(op,fin-t,ref,ok&&temoin(a[3],a[4],a[5],a[7])(copie))
   return
  }
  const t=maintenant()
  let packet
  try{packet=paquetSurvol(...a)}catch{projeterSurvol(...a);return}
  occuper=true
  const retour=Promise.resolve().then(()=>envoyer(op,packet)).catch(()=>null)
  if(!actif){
   const start=performance.now()
   projeterSurvol(...a)
   const ref=performance.now()-start
   const verifier=temoin(a[3],a[4],a[5],a[7])
   retour.then(msg=>{
    occuper=false
    if(!msg?.buffer){
     suivant(op,0,ref,false)
     return
    }
    const ok=verifier(msg.buffer)
    suivant(op,msg.fin-t,ref,ok)
   })
   return
  }
  const msg=await retour
  occuper=false
  if(msg?.buffer){
   try{
    lireSurvol(msg.buffer,a[3],a[4],a[5],a[7])
    if(maintenant()-t>limite){actif=0;stop=true;indiquer()}
    return
   }catch{}
  }
  projeterSurvol(...a)
  if(++echecs>=2){actif=0;stop=true;indiquer()}
 }
 function terrain(engine,args,solution){
  return reliefNatif(engine,args,solution,p=>envoyer(6,p)).then(z=>{
   const b=bilanTerrain(engine)
   if(b&&(b.actif||b.stop)){
    const nom=b.actif&&!b.stop?'Vulkan':'classique'
    if(dernierTerrain!==nom){dernierTerrain=nom;notifier('Relief · '+nom)}
   }
   return z
  })
 }
 return {projection,terrain}
}
