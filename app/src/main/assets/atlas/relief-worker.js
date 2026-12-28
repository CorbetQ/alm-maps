import {Paysage} from './paysage.js'
const engine=Object.assign(Object.create(Paysage.prototype),{heights:[],surfaces:{},mesh:new Map(),trees:[]})
import {paquetSurvol,lireSurvol} from './paquet-survol.js'
import {projeterSurvol} from './survol-raster.js'
import {temoin,choisirSurvol} from './choix-survol.js'
let retour,stop=false,essais=0,pret=false,limite=250
function bilan(active){
 self.postMessage({choix:active?'Vulkan':'classique'})
}
async function projeter(...a){
 if(retour){projeterSurvol(...a);return}
 let request
 const t=performance.now()
 try{request=paquetSurvol(...a)}
 catch{projeterSurvol(...a);return}
 const debut=performance.timeOrigin+t
 const reponse=new Promise(resolve=>{
  retour=resolve
  self.postMessage({survol:request},[request.buffer])
 })
 if(!pret){
  // La première image n'attend ni le pilote ni la compilation des shaders.
  // Une deuxième scène tient compte du cache chaud avant le choix final.
  const start=performance.now()
  projeterSurvol(...a)
  const reference=performance.now()-start
  const verifier=temoin(a[3],a[4],a[5],a[7])
  reponse.then(({buffer,fin})=>{
   if(!buffer)return
   const conforme=verifier(buffer),natif=fin-debut
   if(!conforme){stop=true;bilan(false);return}
   if(++essais<2)return
   pret=choisirSurvol(reference,natif,true)
   limite=Math.min(250,Math.max(32,reference*1.25))
   stop=!pret;bilan(pret)
  })
  return
 }
 const {buffer}=await reponse
 if(buffer){
  try{
   lireSurvol(buffer,a[3],a[4],a[5],a[7])
   if(performance.now()-t>limite){stop=true;bilan(false)}
   return
  }catch{stop=true;bilan(false)}
 }
 projeterSurvol(...a)
}
self.onmessage=async({data:{args,update,vulkan,calcul,fin}})=>{
 if(calcul!==undefined){
  const done=retour;retour=null;done?.({buffer:calcul,fin});return
 }
 engine.projectionNative=vulkan&&!stop?projeter:null
 try{
  const previous=new Map(engine.heights.map(g=>[g.key,g]))
  for(const [id,g] of update.heights)previous.set(id,g)
  engine.heights=update.gridKeys.map(k=>previous.get(k))
  const retained=new Map()
  args.feat=args.feat.map(f=>{
   if(typeof f==='number')f=engine.objects.get(f)
   retained.set(f.id,f)
   return f
  })
  engine.objects=retained
  for(const [id,g] of update.surfaces)engine.surfaces[id]=g
  for(const code of update.discard)engine.mesh.delete(code)
  for(const [code,h] of update.mesh)engine.mesh.set(code,h)
  if(update.skin)engine.skin=update.skin
  if(update.trees)engine.trees=update.trees
  const result=await engine.raster(args)
  const transfer=[result.pick.buffer,result.pix.buffer,result.depth.buffer]
  if(result.silhouettes)transfer.push(result.silhouettes.buffer)
  self.postMessage(result,transfer)
 }catch(e){self.postMessage({error:String(e)})}
}
