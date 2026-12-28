import {Paysage} from './paysage.js'
const engine=Object.assign(Object.create(Paysage.prototype),{heights:[],surfaces:{},mesh:new Map(),trees:[]})
self.onmessage=({data:{args,update}})=>{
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
  const result=engine.raster(args)
  const transfer=[result.pick.buffer,result.pix.buffer,result.depth.buffer]
  if(result.silhouettes)transfer.push(result.silhouettes.buffer)
  self.postMessage(result,transfer)
 }catch(e){self.postMessage({error:String(e)})}
}
