import {Paysage} from './paysage.js'
import {preparerLocal} from './survol-local.js'
import {preparerFinition} from './finition.js'
// En module ES standard, les chemins sont relatifs au script. En blob,
// la page résout tous les chemins et fournit les deux modules au démarrage.
if(self.location.protocol!=='blob:')preparerFinition()
const engine=Object.assign(Object.create(Paysage.prototype),{heights:[],surfaces:{},mesh:new Map(),trees:[]})
import {chaineNative} from './chaine-native.js'
// Le contrôle à froid du terrain peut coïncider avec la projection des
// bâtiments. Chaque promesse possède son propre ticket, même après annulation.
const attentes=new Map()
let numero=0
function envoyer(op,paquet){
 return new Promise(resolve=>{
  const ticket=++numero
  attentes.set(ticket,resolve)
  try{self.postMessage({paquet,ticket,op},[paquet.buffer])}
  catch{attentes.delete(ticket);resolve(null)}
 })
}
let natif
self.onmessage=async({data:{args,update,vulkan,calcul,fin,ticket,amorce}})=>{
 if(amorce){
  const [local,finition]=await Promise.all([
   preparerLocal(amorce.survol),
   amorce.finition?preparerFinition(amorce.finition):false
  ])
  self.postMessage({amorce:true,survol:local.disponible,finition})
  return
 }
 if(calcul!==undefined){
  const done=attentes.get(ticket)
  attentes.delete(ticket);done?.({buffer:calcul,fin});return
 }
 if(vulkan)natif??=chaineNative(envoyer,choix=>self.postMessage({choix}))
 engine.projectionNative=vulkan?natif.projection:null
 engine.terrainNatif=vulkan?natif.terrain:null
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
