// Adaptation par instance de carte. Le coût inclut le paquet, les copies et
// le retour de la WebView. Le moteur historique garde la main à froid.
import {paquetSurvol,lireSurvol} from './paquet-survol.js'
import {projeterSurvol} from './survol-raster.js'
import {temoin,choisirSurvol} from './choix-survol.js'
import {reliefNatif,bilanTerrain} from './terrain-vulkan.js'

export function chaineNative(envoyer,notifier){
 const maintenant=()=>performance.timeOrigin+performance.now()
 let actif=0,occuper=false,essais=0,echecs=0,limite=250,stop=false
 const mesures=[]
 const noms={0:'classique',3:'Vulkan',7:'C++'}
 let dernierTerrain=''
 const indiquer=()=>notifier('Survol · '+noms[actif])
 function suivant(op,ms,ref,ok){
  if(ok&&choisirSurvol(ref,ms,true))mesures.push({op,ms,ref})
  if(++essais<4)return
  // Chacun des deux moteurs doit avoir été à la fois fidèle et plus rapide
  // à deux reprises, sur des scènes dont la densité peut être différente.
  const candidats=[3,7].map(op=>{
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
  const t=maintenant()
  let packet
  try{packet=paquetSurvol(...a)}catch{projeterSurvol(...a);return}
  const op=actif||(essais%2?7:3)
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
     if(++echecs>=3){stop=true;indiquer()}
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
