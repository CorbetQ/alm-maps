import {Paysage} from './paysage.js'
const engine=Object.assign(Object.create(Paysage.prototype),{heights:[],surfaces:{},mesh:new Map(),trees:[]})
import {paquetSurvol,lireSurvol} from './paquet-survol.js'
import {projeterSurvol} from './survol-raster.js'
let retour,stop=false
async function projeter(...a){
 try{
  const request=paquetSurvol(...a)
  const t=performance.now()
  const b=await new Promise(resolve=>{
   retour=resolve
   self.postMessage({survol:request},[request.buffer])
  })
  if(b){
   lireSurvol(b,a[3],a[4],a[5],a[7])
   // Une lecture coûteuse ne doit pas ralentir les vues suivantes.
   if(performance.now()-t>250)stop=true
   return
  }
 }catch{stop=true}
 projeterSurvol(...a)
}
self.onmessage=async({data:{args,update,vulkan,calcul}})=>{
 if(calcul!==undefined){
  const done=retour;retour=null;done?.(calcul);return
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
