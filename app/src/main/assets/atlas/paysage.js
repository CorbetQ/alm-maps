import {ajouterLisieres} from './lisieres.js'
import {ombresRapides,profondeurRapide,lumiereRapide,batiRapide,empriseRapide,sondeRapide,contoursRapides} from './finition.js'
import {chaineNative} from './chaine-native.js'
import {terrainRendu} from './terrain-vulkan.js'
import {calcul,disponible,projeterCarte} from './vulkan.js'
import {arbresProches} from './arbres-proches.js'
import {feuillage} from './saisons.js'
import {plaque,couverture,patiner} from './parements.js'
import {crue} from './hydro.js'
import {volumeEstime} from './volumes.js'
import {projeterSurvol,ombresSurvol} from './survol-raster.js'
import {profilLocal,toonRoofs} from './quartiers.js'
import {illuminate,points as lampPoints} from './eclairage.js'
import {furnish} from './mobilier.js'
import {roadworks} from './ouvrages.js'
import {profil,soften,orientation} from './profil.js'
import {fetchMeshes,readMeshes} from './maillages.js'
import {atlasTextures,wallColumn,facadeMaterials,wallPixel,roadSkin} from './matieres.js'
// Orthographic terrain and building renderer. World axes are east, south and up.
// Heights are absolute metres in IGN69. A column in the ground image projects
// to one screen column, so we can resolve occlusion with a frontward sweep.
const cos=Math.cos(47.47*Math.PI/180),U=40075016.68557849*cos
const x0=U*(-.555/360),y0=-U*Math.asinh(Math.tan(47.47*Math.PI/180))/(2*Math.PI)
const clamp=(x,lo,hi)=>x<lo?lo:x>hi?hi:x
const racine=path=>path.startsWith('deniveles/')?'./':'./data/'
const json=async path=>{const r=await fetch(racine(path)+path+'.json');if(!r.ok)throw Error(path);return r.json()}
async function unpack(path,asJSON=false){
 const r=await fetch(racine(path)+path+'.bin')
 if(!r.ok)throw Error(path)
 const data=new Response(r.body.pipeThrough(new DecompressionStream('gzip')))
 return asJSON?data.json():new Int16Array(await data.arrayBuffer())
}
function grid(g,x,y) {
 const u=(x-g.x)/g.step,v=(y-g.y)/g.step
 if(!g.data||u<0||v<0||u>=g.width-1||v>=g.height-1)return NaN
 const i=u|0,j=v|0,a=u-i,b=v-j,o=j*g.width+i,p=o+g.width,h=g.data
 if(h[o]<0||h[o+1]<0||h[p]<0||h[p+1]<0)return NaN
 return .1*((h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[p]*(1-a)+h[p+1]*a)*b)
}
const inRect=(g,rect)=>g.x<rect[2]&&g.y<rect[3]&&g.x+g.width*g.step>rect[0]&&g.y+g.height*g.step>rect[1]
const imageUrl=(z,x,y,res)=>{
 const n=2**z,q=40075016.68557849/n,l=(x-.5*n)*q,t=(.5*n-y)*q
 let bbox=[l,t-q,l+q,t].map(v=>v.toFixed(5)).join(',')
 return 'https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX='+bbox+'&WIDTH='+res+'&HEIGHT='+res+'&STYLES='
}
function canvas(w,h,read=false){
 const el=document.createElement('canvas');el.width=w;el.height=h
 return el.getContext('2d',{alpha:false,willReadFrequently:read})
}
function image(url){
 return new Promise((ok,fail)=>{
  let el=new Image()
  let timer=setTimeout(()=>{el.onload=null;el.onerror=null;fail(new Error('Délai de réponse'))},9000)
  el.crossOrigin='anonymous';el.onload=()=>{clearTimeout(timer);ok(el)};el.onerror=()=>{clearTimeout(timer);fail(new Error('image'))};el.src=url
 })
}
const walls=[0xd6c6b0,0xebe4d6,0xe6d7bd,0xefe9dc,0xcac1b2,0xd1c2a8,0xf5ebd7,0xd1cbc3,0xe1d7c5]
const slates=[0x747782,0x555d6d,0x79818c,0x6a7281,0x878787,0x656c76,0x777878,0x5e6671]
const levels=[0xb6e4cc,0x6bcbbb,0x27a59e,0x167382,0x25446b]
const rgb=(r,g,b)=>0xff000000|(clamp(b,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(r,0,255)
function hex(k,f){return rgb((k>>16)*f,((k>>8)&255)*f,(k&255)*f)}
// Oriented sides of the footprint and local roof pitch estimates outside the measured areas.
function prepare(f,an){
 const p=f.p
 const {flat}=f.shape=orientation(f)
 f.style=profilLocal(f,false,an)
 f.epoque=an
 f.material={wall:f.style.wall||walls[f.id%walls.length],roof:flat?0xaaa9a4:slates[f.id%slates.length],level:levels[p.h<4?0:p.h<7?1:p.h<12?2:p.h<20?3:4],// The striped schist and tuffeau of the fortress is specific to Angers.
  castle:(p.n==='Château'||p.n==='Fort, blockhaus, casemate')&&Math.abs(f.X+361)<159&&Math.abs(f.Y)<159,
  manor:p.n==='Château',church:p.n==='Eglise'||p.n==='Chapelle'}
}
export class Paysage{
 constructor(map,construireSurvol,toitPole){
  // La géométrie des sites est construite dans la page. Le worker ne charge
  // que le raster et reçoit la teinte des bâtiments avec les coordonnées.
  this.construireSurvol=construireSurvol;this.toitPole=toitPole
  this.map=map;this.revision=0;this.loading=0;this.heights=[];this.surfaces={}
  this.catalogue=[];this.recent=new Map();this.discard=[];this.heightCache=new Map();this.heightKeys=new Set()
  this.requested=new Set();this.mesh=new Map();this.trees=[];this.photoIndex=null;this.photos=new Map()
  this.sent=new WeakSet();this.ready=Promise.resolve()
  if(!map.layers.light)this.illustrate()
 }
 brancherWorker(worker){
  this.worker=worker
  worker.onerror=worker.onmessageerror=()=>{if(worker===this.worker)this.fallback()}
  worker.onmessage=({data})=>{
   if(worker!==this.worker)return
   if(data.choix){this.signaler(data.choix);return}
   if(data.paquet){
    const {ticket,op,paquet}=data
    this.envoyer(op,paquet,worker).then(({buffer,fin})=>{
     if(worker===this.worker)worker.postMessage({calcul:buffer,fin,ticket},buffer?[buffer]:[])
    })
    return
   }
   if(data.error){console.warn('Erreur du relief',data.error);this.fallback();return}
   this.finish(data)
   this.map.redraw()
  }
 }
 workerModule(){
  try{this.brancherWorker(new Worker(new URL('./relief-worker.js',import.meta.url),{type:'module'}))}
  catch{this.worker=null}
 }
 async workerAutonome(){
  // L'intercepteur d'assets Android n'est pas garanti dans le contexte
  // Worker. Seule la page lit ces trois ressources locales, sans eval.
  const controle=new AbortController()
  let worker,url
  // Le chargement de la ville peut occuper le thread de la WebView lors
  // de l'amorçage. Ne pas annuler un worker prêt mais encore dans la file.
  const timer=setTimeout(()=>controle.abort(),30000)
  async function lire(nom){
   const r=await fetch(new URL(nom,import.meta.url),{signal:controle.signal})
   if(!r.ok)throw Error(nom)
   return r.arrayBuffer()
  }
  try{
   const [source,survol,finition]=await Promise.all([
    lire('./relief-autonome.js'),lire('./survol.wasm').catch(()=>null),lire('./finition.wasm').catch(()=>null)
   ])
   url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
   worker=new Worker(url,{name:'Relief ALM'})
   const etat=await new Promise((ok,fail)=>{
    if(controle.signal.aborted)return fail()
    controle.signal.onabort=()=>fail(Error('Amorçage du relief trop long'))
    worker.onerror=worker.onmessageerror=fail
    worker.onmessage=({data})=>data.amorce?ok(data):fail()
    worker.postMessage({amorce:{survol,finition}},[survol,finition].filter(Boolean))
   })
   this.brancherWorker(worker)
   const diagnostic='Survol · worker autonome actif · WASM '+(+etat.survol + +etat.finition)+'/2'
   console.info(diagnostic)
   this.signaler(diagnostic)
  }catch(e){
   worker?.terminate()
   console.warn('Worker autonome indisponible',e)
   this.workerModule()
  }finally{
   clearTimeout(timer)
   if(url)URL.revokeObjectURL(url)
  }
 }
 illustrate(){
  if(this.started)return this.started
  let demarrage
  if(typeof Worker==='function'){
   if(globalThis.location?.origin==='https://appassets.androidplatform.net'){
    // L'écran peut produire sa première trame pendant le chargement du worker.
    demarrage=this.workerAutonome()
   }else this.workerModule()
  }
  // Start metadata independently. One unavailable layer must not block the rest.
  this.started=this.ready=Promise.all([
   demarrage,
   this.load('textures',async()=>{
    const [a,b]=await Promise.all([json('textures/textures'),image('./data/textures/textures.webp')])
    this.materials=atlasTextures(a,b);this.skin=this.materials.data
   }),
   this.load('terrain',async()=>{
    const d=await json('terrain/terrain')
    const hd=await json('deniveles/grilles').catch(()=>null)
    const niveaux=['centre','angers','metro']
    this.grids=niveaux.map(n=>({...((hd||d)[n]),source:(hd?'deniveles/':'terrain/')+n}))
    if(hd)this.grids.push({...d.metro,source:'terrain/metro'})
    if(this.bounds)this.terrain(this.bounds)
   }),
   this.load('roof-index',async()=>{
    this.catalogue=await json('mns/selection')
    if(this.bounds&&this.map.pitch>.005)this.detail(this.bounds)
   }),
   this.load('surfaces',async()=>{this.surfaces=await json('surfaces/index')}),
   this.load('trees',async()=>{this.trees=await unpack('arbres',true)})
  ])
  return this.started
 }
 update(){
  this.revision++
  if(!this.timer)this.timer=setTimeout(()=>{this.timer=0;this.map.redraw()},55)
 }
 get(x,y){
  for(const g of this.heights){
   const h=grid(g,x,y)
   if(!Number.isFinite(h))continue
   // Les nœuds de 5 m ne tombent pas tous sur la maille de 2 m.
   // La bande périphérique de 2 m rejoint la même interpolation que
   // l'extérieur. Ne jamais lisser les limites internes des dalles.
   if(g.seam){
    const r=g.seam,t=Math.min(x-r[0],y-r[1],r[2]-x,r[3]-y)*.5
    if(t<1)for(const p of this.heights)if(p.step===r[4]){
     const coarse=grid(p,x,y)
     if(Number.isFinite(coarse))return coarse+(h-coarse)*t*t*(3-2*t)
    }
   }
   return h
  }
  return 0
 }
 getStep(x,y){for(const g of this.heights)if(Number.isFinite(grid(g,x,y)))return g.step;return 0}
 load(key,fn){
  if(this.requested.has(key))return
  this.requested.add(key);this.loading++
  return fn().catch(e=>{
   this.failedTiles?.add(key)
   console.warn('Couche 3D indisponible',key,e)
   this.map.notice('Une couche 3D est indisponible. Le reste de la carte demeure utilisable.')
   if(this.requested.has(key))setTimeout(()=>this.requested.delete(key),30000)
  }).finally(()=>{
   this.loading--
   // Coalesce bursts of asynchronous tile completions.
   if(!this.loading||key==='terrain'||key==='roof-index')this.update()
  })
 }
 // Résoudre la date au moment de publier les tuiles. Une réponse arrivée
 // après un changement d'époque doit adopter la nouvelle date.
 niveaux(){
  const choisir=this.map.temps?.relief
  this.heights=[]
  for(const key of this.heightKeys){
   const g=this.heightCache.get(key)
   if(g)this.heights.push(choisir?choisir(g):g)
  }
 }
 terrain(rect){
  const m=this.map
  this.bounds=rect
  if(m.layers.light||m.moving)return
  if(!this.started)this.illustrate()
  if(!this.grids)return
  // On the flat map only the sample beneath the centre is needed by the probe.
  const probe=!(m.pitch>.005&&m.layers.relief)
  const extent=probe?[m.X-.001,m.Y-.001,m.X+.001,m.Y+.001]:rect
  const wanted=new Set()
  for(const [j,g] of this.grids.entries()){
   if(!inRect(g,extent))continue
   const x0=Math.max(0,Math.floor((extent[0]-g.x)/(g.cw*g.step)))
   const x1=Math.min(g.nx-1,Math.floor((extent[2]-g.x)/(g.cw*g.step)))
   const y0=Math.max(0,Math.floor((extent[1]-g.y)/(g.ch*g.step)))
   const y1=Math.min(g.ny-1,Math.floor((extent[3]-g.y)/(g.ch*g.step)))
   const name=g.source
   const margin=j<2&&name?.startsWith('deniveles/')?2:0
   const right=g.x+(g.width-1)*g.step,bottom=g.y+(g.height-1)*g.step
   for(let b=y0;b<=y1;b++)for(let a=x0;a<=x1;a++){
    const i=a*g.cw,k=b*g.ch
    const key=name+'-'+(b*g.nx+a)
    // Keep fine sampling at the cursor. Skip subpixel detail at regional scales.
    if(j<this.grids.length-1&&m.s*g.step<.22&&(m.X<g.x+i*g.step||m.X>=g.x+(i+g.cw)*g.step||
       m.Y<g.y+k*g.step||m.Y>=g.y+(k+g.ch)*g.step))continue
    wanted.add(key)
    if(this.heightCache.has(key))continue
    this.load(key,async()=>{
     const data=await unpack(key)
     const width=Math.min(g.cw+1,g.width-i),height=Math.min(g.ch+1,g.height-k)
     if(data.length!==width*height)throw Error('Grille de terrain incomplète')
     for(let n=width;n<data.length;n++)data[n]+=data[n-width]
     const chunk={key,step:g.step,x:g.x+i*g.step,y:g.y+k*g.step,width,height,data}
     if(margin&&(!a||!b||a===g.nx-1||b===g.ny-1))
      chunk.seam=[g.x,g.y,right,bottom,this.grids[j+1].step]
     this.heightCache.set(key,chunk)
     this.niveaux()
    })
   }
   if((probe||j===this.grids.length-1||m.s*g.step>=.22)&&extent[0]>=g.x+margin&&extent[1]>=g.y+margin&&
      extent[2]<right-margin&&extent[3]<bottom-margin)break
  }
  this.heightKeys=wanted
  this.niveaux()
  for(const key of this.heightCache.keys()){
   if(this.heightCache.size<=Math.max(12,wanted.size))break
   if(!wanted.has(key)){this.heightCache.delete(key);this.requested.delete(key)}
  }
 }
 detail(rect){
  const m=this.map
  if(m.layers.light||m.s<.27||m.moving||!m.layers.buildings)return
  if(!this.theatre&&m.s>=.66&&rect[0]<246&&rect[2]>176&&rect[1]<-74&&rect[3]>-144){
   this.load('theatre',async()=>{this.theatre=await image('./data/textures/theatre.webp')})
  }
  if(!m.layers.roofs)return
  const active=new Set(),ca=Math.abs(m.ca),sa=Math.abs(m.sa)
  // Tile bounds are the union of complete footprints. Rotate the test rectangle
  // into camera space rather than requesting every neighbouring XYZ tile.
  for(const [key,l,t,r,b] of this.catalogue){
   if(l>rect[2]||t>rect[3]||r<rect[0]||b<rect[1])continue
   const x=(l+r)*.5-m.X,y=(t+b)*.5-m.Y
   if(Math.abs(x*m.ca-y*m.sa)>m.w*.5/m.s+21+((r-l)*ca+(b-t)*sa)*.5)continue
   if(Math.abs(x*m.sa+y*m.ca)>m.h*.5/(m.s*m.cp)+150+((r-l)*sa+(b-t)*ca)*.5)continue
   active.add(key)
   if(this.recent.has(key)){
    const ids=this.recent.get(key);this.recent.delete(key);this.recent.set(key,ids)
   }else this.load(key,async()=>{
    const central=key.startsWith('toits/')
    const tile=central?readMeshes((await unpack(key)).buffer):await fetchMeshes(key.slice(4)),ids=[]
    for(const [id,b] of tile){
     if(central)b.regional=false
     this.mesh.set(id,b);ids.push(id)
    }
    this.recent.set(key,ids)
   })
  }
  for(const [k,ids] of this.recent){
   if(this.mesh.size<14000&&this.recent.size<46)break
   if(active.has(k))continue
   this.recent.delete(k);this.requested.delete(k)
   for(const id of ids){
    this.mesh.delete(id)
    if(this.worker)this.discard.push(id)
   }
  }
  for(const [id,g] of Object.entries(this.surfaces))if(inRect(g,rect))this.load('s'+id,async()=>{g.data=await unpack('surfaces/'+id)})
 }
 imagery(rect){
  const m=this.map
  if(!m.layers.photo||!this.photoIndex){this.photoPending=0;return []}
  const zoom=m.s>=1.55?16:m.s>=.64?15:m.s>=.25?14:m.s>=.11?13:m.s>=.048?12:11
  let queue=[],layers=[],now=performance.now()
  const collect=(z,local)=>{
   const side=U/2**z,cx=x0+.5*U,cy=y0+.5*U
   for(let x=Math.floor((rect[0]+cx)/side);x<=Math.floor((rect[2]+cx)/side);x++)
    for(let y=Math.floor((rect[1]+cy)/side);y<=Math.floor((rect[3]+cy)/side);y++){
     const l=x*side-cx,t=y*side-cy
     const key=z+'_'+x+'_'+y
     if(local!==this.photoIndex.has(key))continue
     if(!local&&z<16&&z>=14){
      let ratio=2**(16-z),complete=true
      for(let a=0;a<ratio&&complete;a++)for(let b=0;b<ratio;b++)if(!this.photoIndex.has('16_'+(ratio*x+a)+'_'+(ratio*y+b))){complete=false;break}
      if(complete)continue
     }
     const dx=l+side*.5-m.X,dy=t+side*.5-m.Y
     if(Math.abs(dx*m.ca-dy*m.sa)>m.w/(2*m.s)+side*.72+30||Math.abs(dx*m.sa+dy*m.ca)>m.h/(2*m.s*m.cp)+side*.72+130)continue
     const p=this.photos.get(key)
     if(p){
      p.at=now
      if(p.img)layers.push({img:p.img,l,t,side})
     }else if(!m.moving)queue.push({z,x,y,key,local,l,t,side,dist:Math.hypot(dx,dy)})
    }
  }
  // A local orthophoto covers each outlying site, even when the IGN
  // service is unavailable. Finer central tiles are painted last.
  if(m.s>.22){
   for(const [name,g] of Object.entries(this.surfaces)){
    const l=g.x-230,t=g.y-230,side=710,key='site-'+name
    if(l>rect[2]||t>rect[3]||l+side<rect[0]||t+side<rect[1])continue
    const cached=this.photos.get(key)
    if(cached){
     cached.at=now
     if(cached.img)layers.push({img:cached.img,l,t,side})
    }else if(!m.moving)queue.push({l,t,side,local:true,site:name,key,dist:Math.hypot(m.X-l-355,m.Y-t-355)})
   }
  }
  collect(zoom,false)
  if(m.s>.18)collect(16,true)
  queue.sort((a,b)=>b.local-a.local||a.dist-b.dist)
  let busy=0
  for(let [key,p] of this.photos){
   if(p.pending&&!p.local)busy++
   else if(p.at<now-1500&&this.photos.size>50)this.photos.delete(key)
  }
  this.photoPending=queue.length+[...this.photos.values()].filter(p=>p.at===now&&p.pending).length
  for(const p of queue){
   if(!p.local&&busy++>=5)break
   let rec={pending:true,at:now,local:p.local}
   this.photos.set(p.key,rec)
   let url=p.site?'./data/vues/'+p.site+'.webp':p.local?'./data/ortho/'+p.key+'.webp':imageUrl(p.z,p.x,p.y,m.s*p.side>610?1024:640)
   image(url).then(img=>rec.img=img).catch(()=>{rec.error=true}).finally(()=>{rec.pending=false;this.update()})
  }
  this.offline=[...this.photos.values()].some(p=>p.error&&p.at===now)
  return layers
 }
 hit(x,y){
  if(!this.pick)return null
  let i=Math.floor(x*this.W/this.map.w),j=Math.floor(y*this.H/this.map.h)
  return this.features[this.pick[j*this.W+i]-1]||null
 }
 viewKey(){
  const m=this.map
  return [m.w,m.h,m.d,m.X,m.Y,m.s,m.pitch,m.angle,!!m.moving,m.exaggeration,m.selected,m.wall,
   m.tileVersion,m.sky?.night||0,m.hydroRevision||0,!!m.transit,this.revision,...Object.values(m.layers)].join('/')
 }
 movingView(m,old=this.view,image=this.out?.canvas){
  const c=m.c
  if(!old||!image)return false
  let dx=old.x-m.X,dy=old.y-m.Y
  if(Math.abs(dx)*m.s>m.w*.9||Math.abs(dy)*m.s>m.h/m.cp*.9||m.s/old.s<.42||m.s/old.s>3.1)return false
  c.save()
  c.translate(m.w/2,m.h/2);c.scale(1,m.cp);c.rotate(m.angle)
  c.translate(dx*m.s,dy*m.s);c.scale(m.s/old.s,m.s/old.s)
  c.rotate(-old.a);c.scale(1,1/old.cp)
  c.imageSmoothingQuality='low'
  // La matrice native réutilise la même vue et le même découpage du plan.
  // Le premier déplacement est immédiatement visible, même en cas de repli.
  projeterCarte(m,old,image)
  c.drawImage(image,-old.w/2,-old.h/2,old.w,old.h)
  c.restore()
  return true
 }
 draw(F,rect,pending){
  const m=this.map
  if(this.bounds!==rect)this.terrain(rect)
  this.detail(rect)
  if(m.layers.photo&&!this.photoIndex)this.load('orthophoto-index',async()=>{this.photoIndex=new Set(await json('ortho/index'))})
  const photos=this.imagery(rect)
  const wait=pending||m.roads.pending||m.streets.pending||this.loading||(m.layers.photo&&this.photoPending&&!photos.length)
  if(wait&&!this.waitStart)this.waitStart=performance.now()
  if(!wait){this.waitStart=0;if(this.throttle){clearTimeout(this.throttle);this.throttle=0}}
  if(wait&&performance.now()-this.waitStart<8500){
   if(!this.throttle)this.throttle=setTimeout(()=>{this.throttle=0;m.redraw()},8600)
   return false
  }
  const key=this.viewKey()
  if(this.key!==key){
   if(this.job)return false
   this.render(F,photos,rect,key)
   if(this.job)return false
  }
  if(!this.out)return false
  this.paintFrame(m)
  return true
 }
 paintFrame(m){
  m.objs=this.features
  m.c.imageSmoothingEnabled=true
  m.c.imageSmoothingQuality='high'
  m.c.drawImage(this.out.canvas,0,0,m.w,m.h)
 }
 signaler(texte){
  globalThis.Angers?.message?.(JSON.stringify(['rendu',texte]))
 }
 async envoyer(op,paquet,worker=this.worker){
  const valide=()=>worker===this.worker&&!this.map.moving&&!document.getElementById('walk')?.open
  let buffer=null
  if(disponible()&&valide()&&[3,6,7].includes(op)){
   try{buffer=(await calcul(op,[paquet],paquet.byteLength,valide)).buffer}catch{}
  }
  return {buffer,fin:performance.timeOrigin+performance.now()}
 }
 fallback(){
  if(!this.worker)return
  this.worker.terminate();this.worker=null;this.job=null
  if(disponible())this.signaler('Survol · calcul local hors worker')
  this.map.redraw()
 }
 finish(result){
  let j=this.job
  if(!j)return
  const {W,H,features}=j
  if(!this.out||this.out.canvas.width!==W||this.out.canvas.height!==H)this.out=canvas(W,H)
  const bytes=new Uint8ClampedArray(result.pix.buffer)
  const frame=typeof ImageData==='function'?new ImageData(bytes,W,H):this.out.createImageData(W,H)
  if(frame.data!==bytes)frame.data.set(bytes)
  this.out.putImageData(frame,0,0)
  this.W=W;this.H=H;this.pick=result.pick;this.depth=result.depth;this.silhouettes=result.silhouettes
  this.view=j.view;this.key=j.key;this.features=this.map.objs=features
  for(let i=0;i<features.length;i++){
   const f=features[i]
   f.method=result.methods[i]
   f.peak=result.peaks[i];f.profile=result.profiles[i]
  }
  this.job=null
 }
 render(F,photos,rect,key){
  const m=this.map,{ca,sa,cp,sp,layers}=m
  // Bound memory independently of display pixel density.
  // The main display and the depth grid have independent resolutions.
  // Reserve the finest sampling for a close-up and for orthophotography.
  const fine=layers.photo||!!m.wall||m.s>2.8
  const target=fine?Math.min(2,Math.max(1.6,m.d)):Math.min(1.58,Math.max(m.d,1.3))
  const scale=Math.min(m.moving?.68:target,Math.sqrt((m.moving?365000:(m.s>3.2?2650000:1850000))*cp/(m.w*m.h)),Math.cbrt(7000000/(m.w*m.h)))
  const W=Math.ceil(m.w*scale),H=Math.ceil(m.h*scale),s=W*m.s/m.w
  const T=Math.ceil((H+Math.min(s*194*sp,H*.94))/cp+6)
  const sx=W*.5-(m.X*ca-m.Y*sa)*s,sy=T*.5-(m.X*sa+m.Y*ca)*s
  const sca=s*ca,ssa=s*sa
  let bg=this.bg
  if(!bg||bg.canvas.width!==W||bg.canvas.height!==T)bg=this.bg=canvas(W,T,true)
  bg.save();bg.fillStyle='#eeeae2';bg.fillRect(0,0,W,T)
  bg.setTransform(sca,ssa,-ssa,sca,sx,sy);bg.lineCap=bg.lineJoin='round'
  const original=m.c
  try{m.c=bg;m.ground(F,true)}finally{m.c=original}
  if(photos.length){
   bg.imageSmoothingEnabled=true;bg.imageSmoothingQuality='low'
   for(let p of photos)bg.drawImage(p.img,p.l,p.t,p.side+.65/s,p.side+.65/s)
   bg.fillStyle=m.s>.7?'rgba(26,104,121,.075)':'rgba(25,139,155,.25)'
   for(let f of F.water||[])bg.fill(f.path,'evenodd')
  }
  if(!F.street)roadSkin(bg,F,m,this.materials,photos.length)
  if(!photos.length)m.roads.draw(bg,F,true)
  crue(m,bg)
  try{m.c=bg;m.transit?.ground(m,true)}finally{m.c=original}
  if(layers.borders||m.s<.06){
   bg.fillStyle='#f8fbf988'
   const mask=new Path2D(m.edge);mask.rect(-2e5,-2e5,4e5,4e5);bg.fill(mask,'evenodd')
   bg.lineWidth=1.15/s;bg.strokeStyle='#41756f';bg.setLineDash([4/s,4/s])
   for(let city of m.cities)bg.stroke(city.path)
   bg.setLineDash([]);bg.lineWidth=2.2/s;bg.strokeStyle='#006457';bg.stroke(m.edge)
  }
  const wall=m.wall&&this.materials?.data.sites[m.wall]
  const features=(F.bati||[]).filter(f=>{
   if(f.p.m2*s*s<=.9)return false
   if(!wall||f.id===wall.id)return true
   const x=f.X-wall.x,y=f.Y-wall.y
   const right=x*ca-y*sa,forward=x*sa+y*ca
   return forward<0||right>wall.l+22||right< -22
  })
  const grade=m.streets.heights(F.street,W,T,sca,ssa,sx,sy)
  let detail
  try{detail=this.construireSurvol(m,F,features,bg,W,H,T,s,sx,sy,grade)}
  finally{bg.restore()}
  this.detailStats={triangles:detail?detail.v.length/18:0,buildings:detail?.replace.length||0,images:detail?.list.length||0}
  const pixels=bg.getImageData(0,0,W,T).data
  const src=new Uint8Array(typeof window==='undefined'?pixels:pixels.buffer)
  const view={x:m.X,y:m.Y,a:m.angle,s:m.s,cp:m.cp,w:m.w,h:m.h}
  this.job={key,view,W,H,features}
  const camera={saison:m.saison,night:layers.heights||layers.photo?0:m.sky?.night||0,ca,sa,sp,cp,X:m.X,Y:m.Y,s:m.s,selected:m.selected,layers:{...layers},exaggeration:m.exaggeration}
  if(wall&&wall.id===44277779)camera.cut=wall.x*ssa+wall.y*sca+sy+s*3
  if(camera.night>.56)camera.layers.shadows=false
  const visible=new Set(features.map(f=>f.id))
  const materials=layers.textures&&!layers.heights&&facadeMaterials(this.skin,s,sp,!layers.photo,visible)
  const furniture=(detail?.equipment||F.street?.equipment||[]).map(r=>{
   if(r.kind==='wire'&&!r.levels)return {...r,levels:r.xy.map(([x,y])=>m.roads.track(x,y,r.rail!=='tram')||0)}
   if(r.kind==='support'||r.kind==='lamp'){
    const [x,y]=r.xy[0],lift=m.roads.track(x,y,true)||0
    if(lift||r.attach)return {...r,lift,attach:r.attach?.map(([a,b,z])=>[a,b,z+(m.roads.track(a,b,true)||0)])}
   }
   return r
  })
  m.tramWires=furniture.filter(r=>r.kind==='wire'&&r.rail==='tram')
  if(detail)delete detail.equipment
  // Share the same mapped entrances as the promenade. Only send a point
  // and a type per frontage. No asset, text or request is needed here.
  const fronts=new Map()
  if(!m.temps&&materials&&!layers.photo&&m.s>=1.8)for(const item of F.street?.extra||[]){
   if(item.type!=='front'||!visible.has(item.b)||!item.xy?.length)continue
   let list=fronts.get(item.b)
   if(!list)fronts.set(item.b,list=[])
   const [x,y]=item.xy[0]
   list.push([x,y,item.label?(item.service==='pharmacy'?2:1):0])
  }
  const args={detail,furniture,grade,fronts,works:F.highways?.model||[],W,H,T,s,src,sx,sy,m:camera,photo:!!photos.length,rect,materials}
  // Le worker reçoit une caméra sérialisable, donc aucun prédicat. Filtrer
  // une seule fois par millésime et rétablir les arbres en revenant au présent.
  if(this.sourceArbres!==this.trees||this.anArbres!==m.temps?.an){
   this.sourceArbres=this.trees
   this.anArbres=m.temps?.an
   const hors=m.temps?.sansArbre
   this.arbresVisibles=hors?this.trees.filter(([x,y])=>!hors(x/10,y/10)):m.temps?this.trees:ajouterLisieres(this.trees)
  }
  if(!this.worker){
   // Certains WebView refusent le worker de module sur une origine locale.
   // Le canal binaire reste utilisable par la page avec les mêmes contrôles.
   if(disponible()&&!this.echecNatif){
    const chaine=this.chaine??=chaineNative((op,p)=>this.envoyer(op,p),s=>this.signaler(s))
    this.projectionNative=chaine.projection
    this.terrainNatif=chaine.terrain
   }
   const job=this.job
   const data=this.raster({...args,feat:features,F})
   if(data?.then){
    data.then(result=>{
     if(this.job!==job)return
     this.finish(result)
     this.map.redraw()
    }).catch(()=>{
     if(this.job!==job)return
     this.projectionNative=this.terrainNatif=null;this.echecNatif=true;this.job=null
     this.map.redraw()
    })
   }else this.finish(data)
   return
  }
  // Typed mesh data are sent only once, then kept in the rendering worker.
  const mesh=[],heights=[],surfaces=[]
  if(layers.roofs)for(const code of visible){
   const h=this.mesh.get(code)
   if(h&&!this.sent.has(h)){mesh.push([code,h]);this.sent.add(h)}
  }
  const gridKeys=this.heights.map(g=>g.key)
  for(const g of this.heights)if(g.data&&!this.gridKeys?.has(g.key))heights.push([g.key,g])
  this.gridKeys=new Set(gridKeys)
  for(const [id,g] of Object.entries(this.surfaces))if(g.data&&!this.sent.has(g)){surfaces.push([id,g]);this.sent.add(g)}
  const trees=this.arbresEnvoyes===this.arbresVisibles?null:this.arbresVisibles
  if(trees)this.arbresEnvoyes=trees
  const skin=this.skin&&!this.sent.has(this.skin)?{sites:this.skin.sites}:null
  if(skin)this.sent.add(this.skin)
  const feat=features.map(({p,id,lines,X,Y})=>this.featureIds?.has(id)?id:{p,id,X,Y,lines,roof:this.toitPole(id)})
  this.featureIds=visible
  const ground={tree:(F.tree||[]).map(({X,Y,id})=>({X,Y,id}))}
  const transfer=grade?[src.buffer,grade.buffer]:[src.buffer]
  if(detail){transfer.push(detail.v.buffer);for(const t of detail.list)transfer.push(t.data.buffer)}
  try{this.worker.postMessage({vulkan:disponible(),args:{...args,feat,F:ground},update:{heights,gridKeys,surfaces,mesh,trees,skin,discard:this.discard.splice(0)}},transfer)}
  catch(e){console.warn('Worker indisponible',e);this.fallback()}
 }
 raster(args){
  const {detail,furniture,grade,fronts,works,W,H,T,s,src,sx,sy,m,photo,rect,feat,F,materials,terrainCalcule}=args
  const Z=terrainCalcule||terrainRendu(this,args)
  if(!(Z instanceof Float32Array))return Z.then(terrainCalcule=>this.raster({...args,terrainCalcule}))
  const {ca,sa,cp,sp,layers}=m,N=T*W,sca=s*ca,ssa=s*sa,da=ca/s,db=sa/s
  const pix=new Uint32Array(W*H)
  const cartoon=!layers.photo
  const themed=layers.heights
  const id=new Uint32Array(N),shade=new Uint8Array(N),pick=new Uint32Array(W*H)
  const ref=layers.relief?this.get(m.X,m.Y):0,exag=layers.relief?m.exaggeration:0
  const get=(x,y)=>layers.relief?this.get(x,y):0

  const civil=works?.length&&roadworks({works,m,W,H,T,s,sx,sy,Z,src,ref,get,exag,hex})
  if(grade)for(let i=0;i<grade.length;i++)Z[i]+=grade[i]*.01
  const surfaces=Object.values(this.surfaces).filter(g=>g.data&&inRect(g,rect))
  // Two verified halls at Beaucouzé. A remaining roof return in the terrain
  // grid may pierce an eave. Never overwrite another building or a neighbour.
  let verifiedHall=false
  const vue={W,T,s,Z,id,shade,sca,ssa,sx,sy,cut:m.cut,ca,sa,da,db}
  const bati=renduBati(vue)
  const special=new Set(detail?.replace)
  for(let i=0;i<feat.length;i++){
   let f=feat[i],code=i+1,p=f.p
   if(!f.shape||f.epoque!==layers.annee){
    prepare(f,layers.annee)
    f.palette=f.material.castle?0x9b8f82:f.material.church?0x526986:
     f.roof||this.toitPole?.(f.id)||f.style?.roof||toonRoofs[f.id%toonRoofs.length]
   }
   f.fronts=fronts?.get(f.id)||null
   const base=get(f.X,f.Y),offset=(base-ref)*exag-base
   const ground=layers.relief?base:p.a||this.get(f.X,f.Y)
   const shift=layers.relief?offset:-ground
   const mesh=layers.roofs&&(this.mesh.get(f.id)||volumeEstime(f))
   const candidate=layers.roofs&&!p.ilot&&!mesh&&surfaces.find(g=>Number.isFinite(sondeRapide(g,f.X,f.Y)??grid(g,f.X,f.Y)))
   f.method=mesh?(mesh.estime?'estime':mesh.regional?'regional':'lidar'):candidate?'surface':layers.roofs&&!f.shape.flat?'hip':'flat'
   f.peak=mesh?.peak||null
   f.base=ground
   f.wallBase=shift+ground
   if(special.has(code)){f.fit=null;continue}
   verifiedHall=!!mesh&&(f.id===20718164||f.id===20718450)
   const fit=!verifiedHall&&!mesh?.estime&&cartoon&&layers.smooth&&mesh&&!this.skin?.sites[f.id]&&profil(f,mesh)
   f.fit=fit||null
   // Une plaque par matériau et par résolution. Les couvertures propres
   // aux sites et les escaliers photographiés conservent leur traitement.
   f.plaque=cartoon&&layers.roofs&&layers.textures&&m.s>=2.8&&!f.material.castle&&!f.roof&&
       !this.skin?.sites[f.id]&&plaque(couverture(f.style),s)
   f.developpe=fit?Math.sqrt(1+fit.slope*fit.slope):1
   if(mesh&&!fit){
    const adjusted=!verifiedHall&&!mesh.estime&&cartoon&&layers.smooth&&!this.skin?.sites[f.id]&&!f.material.castle&&!f.material.church&&!f.material.manor?soften(mesh):null
    const smooth=!verifiedHall&&!mesh.estime&&cartoon&&layers.smooth&&m.s>.8
    bati(mesh,adjusted,shift,mesh.estime?ground:0,code,smooth,verifiedHall)
    continue
   }
   const sh=f.shape,hip=fit?fit.kind!=='flat':layers.roofs&&!sh.flat
   const eaves=fit?shift+fit.eave:shift+ground+Math.max(1.7,(p.frontMns??p.h)+clamp((p.a||ground)-ground,-p.h*.42,2.2))
   remplirEmprise(vue,f,fit,hip,code,eaves,candidate,ground,shift)

  }

  // Light is illustrative. Elevation propagation produces cast shadows with a
  // short penumbra; the shadows do not model sunlight at an astronomical time.
  const shad=layers.shadows&&!themed?new Float32Array(N):null
  if(civil&&shad)civil.shadow(shad)
  const trees=[]
  if(layers.trees&&m.s>.18){
   const add=(x,y,h,r,seed)=>{
    // Deux houppiers LiDAR du quai recouvrent le tablier du tram.
    if(x>-264&&x< -106&&Math.abs(y+484.8-.436*(x+242.5))<4.2)return
    const u=Math.round(x*sca-y*ssa+sx),v=Math.round(x*ssa+y*sca+sy)
    if(u<0||u>=W||v<0||v>=T||id[v*W+u]||civil&&civil.clear?.[v*W+u])return
    const z=Z[v*W+u],R=r*s
    if(R<.7)return
    const teinte=cartoon&&!themed?feuillage(m.saison,x,y):null
    trees.push({u,v,z,h,R,seed,teinte})
    if(layers.shadows&&!themed&&teinte!==0){
     for(let j=Math.max(0,Math.ceil(v-R));j<=Math.min(T-1,v+R);j++){
      const len=Math.sqrt(R*R-(j-v)**2)
      for(let k=Math.max(0,Math.ceil(u-len));k<=Math.min(W-1,u+len);k++)shad[j*W+k]=z+h*.86+200
     }
    }
   }
   for(const [x,y,h,r] of detail?.crowns||[])add(x,y,h,r,Math.abs((x+y)*31|0))
   // Enveloppe de l'image source tournée, avant projection en hauteur.
   // Marge d'un pixel pour l'arrondi du centre dans add().
   const dx=((W+2)*Math.abs(ca)+(T+2)*Math.abs(sa))/(2*s)
   const dy=((W+2)*Math.abs(sa)+(T+2)*Math.abs(ca))/(2*s)
   for(let a of arbresProches(this.arbresVisibles??this.trees,m.X,m.Y,dx,dy))add(a[0]/10,a[1]/10,a[2]/10,a[3]/10,Math.abs(a[0]*73+a[1]))
   for(let f of F.tree||[]){
    let x=f.X,y=f.Y
    if(x>-1270&&x<650&&y>-1160&&y<680&&this.trees.length)continue
    add(x,y,6+f.id%5,2.4+f.id%9*.19,f.id)
   }
  }
  if(layers.shadows&&!themed){
   if(detail)ombresSurvol(detail,W,T,H*.5-T*cp*.5,sp*s,cp,shad)
   const drop=1.48/s
   if(!ombresRapides(shad,Z,W,T,drop))for(let y=0,k=0;y<T;y++){
    for(let x=0;x<W;x++,k++){
     let ray=y&&x?shad[k-W-1]-drop:-999
     shad[k]=Math.max(Z[k],shad[k]-200,ray)
    }
   }
  }
  const proj=sp*s,baseY=H*.5-T*cp*.5
  const wide=clamp(Math.round(s*1.6),1,16),xo=wide*W,day=layers.shadows&&!themed
  const terrainPhoto=photo&&m.s>.018
  // Area-normalised curvature of the measured surface. The narrow line is
  // attached to the ridge in map coordinates, independent of screen zoom.
  const seam=clamp(Math.round(.14*s),1,4),row=seam*W
  const extent=clamp(Math.round(.72*s),2,18),far=extent*W
  const ridgeGain=layers.textures?clamp((m.s-2.8)*.16,0,1):0
  const shadow=day?(cartoon?.215:.32):0
  const front=new Float32Array(H*W)
  // Balayage du premier plan vers le fond. Le premier échantillon opaque
  // remplace exactement le dernier du balayage inverse. Les couleurs portent
  // toujours un alpha non nul. Les interstices restent traités séparément.
  const projected=new Int32Array(W)
  for(let x=0;x<W;x++)projected[x]=Math.floor(baseY+(T-1)*cp-Z[(T-1)*W+x]*proj)
  for(let y=T-1;y>=0;y--){
   const previousY=baseY+(y-1)*cp
   for(let x=0,k=y*W;x<W;x++,k++){
    const py=projected[x],prev=y?Math.floor(previousY-Z[k-W]*proj):-1
    projected[x]=prev
    if(py<0||prev>=H&&py>=H)continue
    const index=py*W+x,visible=py<H&&!pix[index]
    if(!visible&&(py<=prev+1||!y))continue
    const height=Z[k],code=id[k]
    const j=k*4,r=src[j],g=src[j+1],b=src[j+2]
    let shadeFactor=1
    if(day&&shad[k]>height+.38)shadeFactor-=shadow*clamp((shad[k]-height-.38)*.43,0,1)
    let color
    const f=code?feat[code-1]:null
    if(code&&m.selected===f.id)color=hex(0x36dbb6,shadeFactor*(.5+shade[k]*.0038))
    else if(code&&themed)color=hex(f.material.level,1)
    else{
     let tone=1
     if(code)tone=.98+(shade[k]-128)*.0039
     if((!code||f.method==='surface')&&x>=wide&&x+wide<W&&k>=xo&&k+xo<N&&id[k-wide]===code&&id[k+wide]===code&&id[k-xo]===code&&id[k+xo]===code){
      const slope=(Z[k+wide]+Z[k+xo]-Z[k-wide]-Z[k-xo])*s/(2*wide)
      tone+=clamp(slope*(code?.24:.39),-.33,.26)
     }
     tone*=shadeFactor
     if(code&&shade[k]===254&&(!cartoon||f.material.castle))color=hex(f.material.church?0xb7ae9c:f.material.castle?0x827668:0xb8b3a9,shadeFactor*.94)
     else if(code&&!photo&&cartoon){
      const steps=f.id===44651248&&height-f.wallBase<3.1
      let base=steps?(Math.floor((height-f.wallBase)*7)%2?0xd4c0a3:0xf7dfbf):f.palette
      // A low-pass light field acts on colour alone. The measured heights,
      // pick buffer and contours of neighbouring objects remain untouched.
      if(layers.smooth&&!f.fit&&!f.material.castle&&k>=W&&k<N-W&&x>0&&x+1<W){
       let light=shade[k]===254?102:shade[k],n=1
       for(let j=0;j<4;j++){
        const pos=k+(j===0?-W:j===1?W:j===2?-1:1)
        if(id[pos]===code){light+=shade[pos]===254?102:shade[pos];n++}
       }
       tone=(.99+(light/n-132)*.00345)*shadeFactor
      }
      if(layers.smooth&&!f.fit&&k>W*3&&k<N-3*W&&x>3&&x<W-4){
       let light=0,num=0
       for(let d=-3;d<=3;d+=2)for(let a=-3;a<=3;a+=2){
        const i=k+d*W+a
        if(id[i]===code&&Math.abs(Z[i]-height)<Math.max(.55,5/s)&&shade[i]!==254){light+=shade[i];num++}
       }
       if(num)tone=.4*tone+.6*(1+(light/num-132)*.00345)*shadeFactor
      }
      const fac=layers.smooth&&!f.fit?clamp(.2+.8*tone,.71,1.2):
        shade[k]===254?.78:tone<.73?.69:tone<.96?.855:tone<1.09?1.03:1.188
      let finish=fac
      if(ridgeGain&&!steps&&!f.material.castle&&k>=row&&k<N-row&&x>=seam&&x+seam<W){
       const left=id[k-seam]===code,right=id[k+seam]===code,up=id[k-row]===code,down=id[k+row]===code
       if(!left||!right||!up||!down){
        // Narrow zinc flashing along the visible roof edge.
        finish*=1+ridgeGain*(!up||!left?.086:-.092)
       }else{
        const ex=Z[k-seam]-height,wx=Z[k+seam]-height
        const ny=Z[k-row]-height,sy0=Z[k+row]-height
        const factor=s/seam
        if(Math.max(Math.abs(ex),Math.abs(wx),Math.abs(ny),Math.abs(sy0))*factor<2.6){
         // Require opposing slopes over a wider neighbourhood. A change
         // of slope along one triangle edge is not itself a roof ridge.
         const crest=Math.max(Math.min(-ex,-wx),Math.min(-ny,-sy0))*factor
         if(crest>.11&&k>=far&&k<N-far&&x>=extent&&x+extent<W){
          const dx=id[k-extent]===code&&id[k+extent]===code?height-Math.max(Z[k-extent],Z[k+extent]):0
          const dy=id[k-far]===code&&id[k+far]===code?height-Math.max(Z[k-far],Z[k+far]):0
          const crown=clamp((Math.max(dx,dy)*s/extent-.24)*2.5,0,1)
          finish*=1+ridgeGain*crown*clamp((crest-.11)*.385,0,.148)
         }
        }
       }
      }
      if(f.plaque&&!steps&&shade[k]!==254){
       // Axes métriques du pan, indépendants du cap et de la caméra.
       // Sur les croupes, le côté de l'arêtier détermine le sens de pose.
       const X=(x-sx)*da+(y-sy)*db,Y=(y-sy)*da-(x-sx)*db
       const {a,b,l,r,t,d}=f.shape
       const u=X*a+Y*b,w=Y*a-X*b,kind=f.fit?.kind
       const du=Math.min(u-l,r-u),dv=Math.min(w-t,d-w)
       const swap=kind==='u'||kind==='hip'&&du<dv
       const run=kind&&kind!=='flat'?-(swap?du:dv)*f.developpe:w-t
       base=patiner(base,f.plaque,swap?w-t:u-l,run)
      }
      color=hex(base,finish)
     }
     else if(code&&!photo)color=hex(f.material.roof,tone)
     else if(terrainPhoto){
      // Preserve aerial detail with a gentle lift in the photographic shadows.
      let luminance=(r+g+b)/3
      let extra=code?.95:1.04
      let sat=code?.86:1.22
      let L=luminance*(1-sat)+8
      color=rgb((r*sat+L)*tone*extra*1.02,(g*sat+L)*tone*extra,(b*sat+L+1)*tone*extra)
     }else color=rgb(r*tone,g*tone,b*tone)
    }
    const limit=Math.min(py,H-1)
    if(py>prev+1&&y){
     let prevCode=id[k-W]
     let building=prevCode&&(prevCode!==code||Z[k-W]-height>2.25)?feat[prevCode-1]:null
     const dh=py-prev,highest=Z[k-W]
     if(building&&dh>1){
      let mat=building.material
      // Local direction of the eave from nearby columns.
      let dx=0
      if(id[k-W+1]!==prevCode)dx=1
      else if(id[k-W-1]!==prevCode)dx=-1
      else if(id[k-W+wide]!==prevCode)dx=.7
      else if(id[k-W-wide]!==prevCode)dx=-.7
      const seed=building.id%97
      const wallColor=layers.heights?mat.level:building.id===m.selected?0x19a28c:mat.castle?0x91857b:mat.manor?0xd9ccb5:mat.church?0xdccfbb:mat.wall
      let light=(.80-dx*.127)*(.9+.1*shadeFactor)
      const width=3.1+(seed%7)*.14,etages=building.p.niveauxMns||building.p.e,floor=(etages?clamp((building.p.frontMns??building.p.h)/etages,2.65,4.35):3.18)
      let along=(x/s+seed*3.13)/width,frac=along-Math.floor(along)
      let windows=m.s>1.4&&!mat.castle&&building.p.h>3.5&&frac>.27&&frac<.66&&building.p.u!=='Industriel'&&!layers.heights
      if(mat.church)windows=false
      const tex=materials&&m.selected!==building.id&&wallColumn(building,
       (x-sx)*da+(y-.45-sy)*db,(y-.45-sy)*da-(x-sx)*db,materials,ca,sa,s,m.s)
      const glow=(.95+shadeFactor*.05)
      const lightWall=cartoon?(.95+((seed%7)-3)*.016)*glow:glow
      const cream=cartoon?(building.style?.wall||0xffe6bc):wallColor
      for(let y1=Math.max(0,prev+1),p=y1*W+x;y1<limit;y1++,p+=W){
       if(pix[p])continue
       const depth=(y1-prev)/Math.max(.001,proj),level=(highest-depth-building.wallBase)/floor
       let val=depth<.34?.54:light*(.94+.06*(y1-prev)/dh)
       let tint=cartoon&&!layers.heights&&building.id!==m.selected?cream:wallColor
       if(mat.castle&&!layers.heights){
        if(((highest-depth+1000)*.77)%1.9<.47)tint=0xd6c6ab
        else tint=0x6a6561
       }else if(mat.church&&!layers.heights){
        const q=(x/s+seed*3.13)/5.7
        const part=Math.abs(q-Math.floor(q)-.5)
        if(part>.415)val*=.84
        if(part<.169&&depth>2.8+part*7&&depth<10&&dh/proj>12)tint=part>.134?0xc1b499:0x56545a
        if(depth%9<.45)val*=.84
       }else if(windows&&level%1>.23&&level%1<.76){
        tint=frac<.31||frac>.61||level%1>.69?0xa9a498:0x535f68
       }
       if(y1>py-1.6*s)val*=.84
       let fill=hex(tint,val*(cartoon?1.09:1))
       if(themed)fill=hex(wallColor,1)
       if(tex){
        const z=highest-depth-building.wallBase
        let strength=lightWall*(depth<.16?.48:depth<.30?.70:depth<.46?.88:1)*(y1>py-1.6*s?.84:1)
        if(tex.fixed&&cartoon)strength=1.03
        fill=wallPixel(tex,z,fill,strength,cartoon,seed)
       }
       if(m.night&&!layers.heights&&m.s>.61){
        // Phase spatiale liée à la travée de façade, fixe sous la rotation.
        const bay=tex?.bay??Math.floor(along)
        const chance=Math.abs((seed*43+bay*31+Math.floor(level)*59)%11)
        const r=fill&255,g=fill>>8&255,b=fill>>16&255
        if(chance<6&&b-r>=17&&g-r>=10&&b>61&&r<132){
         const q=m.night
         fill=0xfe000000|Math.floor(r+(247-r)*q)|Math.floor(g+(197+chance*6-g)*q)<<8|Math.floor(b+(110+chance*9-b)*q)<<16
        }
       }
       pix[p]=fill;pick[p]=prevCode;front[p]=y-1
      }
     }else{
      const end=Math.max(0,prev+1)
      for(let y1=end,p=y1*W+x;y1<limit;y1++,p+=W)if(!pix[p]){pix[p]=color;pick[p]=code;front[p]=y}
     }
    }
    if(visible){pix[index]=color;pick[index]=code;front[index]=y}
   }
  }
  if(civil)civil.paint(pix,pick,front)
  // Un bit par pixel pour les éléments architecturaux sans fiche.
  const silhouettes=detail&&layers.labels&&layers.buildings?new Uint8Array(Math.ceil(W*H/8)):null
  const terminer=()=>{
   if(cartoon&&m.s>.21&&layers.buildings&&!themed){
    // Fine ink silhouette around distinct volumes. Suppress subpixel edges
    // at district zoom scales to keep densely built blocks legible.
    const fade=clamp(m.s*.22,.08,.54)
    const d=s>12?2:1
    if(!contoursRapides(pix,pick,W,H,d,fade))for(let y=d;y<H-d;y++){
     for(let i=y*W+d,end=y*W+W-d;i<end;i++){
      const code=pick[i]
      if(!code)continue
      const edge=pick[i-d]!==code||pick[i+d]!==code||pick[i-d*W]!==code||pick[i+d*W]!==code
      if(edge){
       const c=pix[i],a=1-fade
       pix[i]=rgb((c&255)*a+fade*36,((c>>8)&255)*a+fade*51,((c>>16)&255)*a+fade*75)
      }
     }
    }
   }
   // LiDAR class 5 local maxima locate tree crowns. Their foliage is schematic.
   trees.sort((a,b)=>a.v-b.v)
   for(const tree of trees){
    const {u,v,z,h,R,seed,teinte}=tree
    const center=baseY+v*cp-(z+h*.72)*proj
    const ry=Math.max(R*.78,R*cp+h*.19*proj)
    if(center+ry<0||center-ry>=H)continue
    if(cartoon&&m.s>=1.15){
     const base=baseY+v*cp-z*proj
     const radius=Math.min(.235*s,Math.max(1,R*.068))
     for(let j=Math.max(0,Math.floor(center));j<=Math.min(H-1,base);j++){
      const w=radius*(.75+.39*(j-center)/(base-center||1))
      for(let k=Math.max(0,Math.ceil(u-w));k<=Math.min(W-1,u+w);k++){
       const i=j*W+k
       if(front[i]>v+1)continue
       pix[i]=k>u?rgb(104,76,58):rgb(158,122,81);front[i]=v;pick[i]=0
      }
     }
    }
    if(teinte===0){
     // Branches projetées dans le même tampon de profondeur que les
     // couronnes estivales. Ne jamais peindre par-dessus un mur plus proche.
     const n=R>6?8:4
     const trait=(x,y,X,Y)=>{
      const N=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))))
      for(let q=0;q<=N;q++){
       const i=Math.round(x+(X-x)*q/N),j=Math.round(y+(Y-y)*q/N)
       if(i<0||i>=W||j<0||j>=H)continue
       const k=j*W+i
       if(front[k]>v+R+1)continue
       pix[k]=rgb(111,86,67);pick[k]=0;front[k]=v
      }
     }
     for(let i=0;i<n;i++){
      const a=seed+i*2.39,x=Math.cos(a)*R,y=Math.sin(a)*R*cp
      const Y=center+h*proj*(.29-.22*i/n)
      trait(u,Y,u+x*.89,Y+y*.89-h*proj*.36)
      if(R>=5)trait(u+x*.445,Y+y*.445-h*proj*.18,u+x*.66-y*.28,Y+y*.66+x*.28-h*proj*.44)
     }
     continue
    }
    const a=seed%27
    const rouge=teinte?teinte>>16:85+a*1.6,vert=teinte?(teinte>>8)&255:165+a,bleu=teinte?teinte&255:89+a*.5
    const contour=teinte?rgb(rouge*.52,vert*.53,bleu*.58):rgb(47,104,89)
    for(let j=Math.max(0,Math.floor(center-ry));j<=Math.min(H-1,center+ry);j++){
     const yn=(j-center)/ry
     const p8=.129*Math.cos(yn*8+seed),p13=.058*Math.sin(yn*13+seed)
     const p9=Math.sin(yn*9-seed),p21=Math.sin(yn*21)
     for(let k=Math.max(0,Math.floor(u-R));k<=Math.min(W-1,u+R);k++){
      const ix=j*W+k
      if(front[ix]>v+R+1)continue
      const xn=(k-u)/R,dist=xn*xn+yn*yn
      if(cartoon){
       const crown=dist+p8*Math.sin(xn*7+seed)+p13*Math.sin(xn*19+seed)
       if(crown>.95)continue
       const bright=.83-dist*.55-xn*.4-yn*.55
       const sun=.69+.49*clamp((bright+.18)*.75,0,1)+.064*Math.cos(xn*11+seed+yn*4)*p9+.043*Math.cos(xn*5+yn*13+seed)+.029*Math.cos(xn*21-yn*16+seed)*p21
       const edge=R>4&&crown>.95-1.5/R
       pix[ix]=edge?contour:rgb(rouge*sun,vert*sun,bleu*sun)
       pick[ix]=0;front[ix]=v
       continue
      }
      const noise=((Math.imul(k,630157)^Math.imul(j,719287)^seed)>>>0)%167/167
      const clump=Math.sin((xn+.15*seed)*9)*Math.cos(yn*10+seed*.7)+Math.cos(xn*5+yn*8+seed)
      if(dist>.79+.28*noise+.123*clump)continue
      let vol=(1.03-dist)
      let lit=.69+.32*vol-.19*xn-.23*yn+.30*(noise-.5)+.095*clump
      pix[ix]=rgb((68+a*1.30)*lit,(99+a*1.5)*lit,(47+a*1.04)*lit)
      pick[ix]=0;front[ix]=v
     }
    }
   }

   const lights=[]
   if(!photo)furnish({list:furniture,lights,m,W,H,T,sca,ssa,s,proj,baseY,front,pix,pick,get,exag,ref,sx,sy})
   // Depth buffer for the independently animated tramway layer.
   if(m.night&&layers.furniture&&m.s>.16&&m.s<1.7){
    lampPoints(rect,(x,y,h,led)=>{
     const u=sca*x-ssa*y+sx,v=ssa*x+sca*y+sy
     if(u<0||u>=W||v<0||v>=T)return
     const Y=baseY+v*cp-proj*((get(x,y)-ref)*exag+.095)
     if(Y>=-10&&Y-proj*h<H+10)lights.push([[u,Y-proj*h,v],[u,Y,v],h,led])
    })
   }
   if(m.night)illuminate({pix,pick,front,W,H,lights,s,night:m.night})
   const depth=new Int16Array(front.length)
   if(!profondeurRapide(front,depth,T))for(let j=0;j<front.length;j++)depth[j]=Math.round((front[j]-T*.5)*4)
   return {pix,pick,depth,silhouettes,profiles:feat.map(f=>f.fit?.kind),methods:feat.map(f=>f.method),peaks:feat.map(f=>f.peak)}
  }
  if(detail){
   if(this.projectionNative&&detail.v.length){
    return this.projectionNative(detail,W,H,pix,pick,front,m.night,silhouettes).then(terminer)
   }
   projeterSurvol(detail,W,H,pix,pick,front,m.night,silhouettes)
  }
  return terminer()
 }
}
// Gouraud interpolation on measured roof meshes only. Local slopes share
// horizontal units with the rendered grid. Never move a vertex or blend
// the adjoining walls into the slope.
export function roofLight(a,q,s){
 const sums=new Float32Array(a.length)
 for(let k=0;k<q.length;k+=3){
  const A=3*q[k],B=3*q[k+1],C=3*q[k+2]
  const x=a[B]-a[A],y=a[B+1]-a[A+1],u=a[C]-a[A],v=a[C+1]-a[A+1]
  const d=x*v-y*u
  if(Math.abs(d)<.00001)continue
  const p=(a[B+2]-a[A+2])*s/d,b=(a[C+2]-a[A+2])*s/d
  const gx=p*v-b*y,gy=b*x-p*u,g=gx*gx+gy*gy
  if(g>7.5)continue
  const w=Math.min(1.75,Math.sqrt(Math.abs(d))/s)/Math.sqrt(1+g)
  for(let j=k;j<k+3;j++){
   const h=q[j]*3
   sums[h]+=gx*w;sums[h+1]+=gy*w;sums[h+2]+=w
  }
 }
 for(let i=0;i<sums.length;i+=3){
  const x=sums[i],y=sums[i+1],z=sums[i+2]
  if(z)sums[i]=140+67*(.74*x+.46*y)/Math.sqrt(x*x+y*y+z*z)
 }
 return sums
}

// Une seule fermeture par scène. La grille de relief est commune aux
// maillages, aux emprises sans maillage et aux ouvrages environnants.
export function renduBati(view,natif=true){
 const {W,T,s,Z,id,shade,sca,ssa,sx,sy,cut}=view
 let verifiedHall=false
 // Triangle rasterization in horizontal coordinates preserves overlapping meshes.
 function triangle(x1,y1,h1,x2,y2,h2,x3,y3,h3,code,n,i,j,k){
  let ax=x2-x1,ay=y2-y1,bx=x3-x1,by=y3-y1,det=ax*by-bx*ay
  if(Math.abs(det)<.00001)return
  const l=Math.max(0,Math.ceil(Math.min(x1,x2,x3))),r=Math.min(W-1,Math.floor(Math.max(x1,x2,x3)))
  const t=Math.max(0,Math.ceil(Math.min(y1,y2,y3))),b=Math.min(T-1,Math.floor(Math.max(y1,y2,y3)))
  if(l>r||t>b)return
  const du=by/det,dv=-ay/det,hu=h2-h1,hv=h3-h1
  const hx=(du*hu+dv*hv)*s,hy=(ax*hv-bx*hu)/det*s
  const lum=(hx*hx+hy*hy>14&&Math.max(h1,h2,h3)-Math.min(h1,h2,h3)>2.7)?254:clamp(140+67*(.74*hx+.46*hy)/Math.sqrt(1+hx*hx+hy*hy),75,201)
  const smooth=n&&lum!==254
  const mixAt=h=>{
   const v=n[h]-lum,dx=n[h+2]
   return dx?lum+v*(.95-.68*clamp((Math.abs(v)-22)/35,0,1)):lum
  }
  const first=smooth?mixAt(i):lum,duLight=smooth?mixAt(j)-first:0,dvLight=smooth?mixAt(k)-first:0
  for(let y=t;y<=b;y++){
   let u=((l-x1)*by-(y-y1)*bx)/det,v=((y-y1)*ax-(l-x1)*ay)/det
   for(let x=l,o=y*W+l;x<=r;x++,o++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const z=h1+u*hu+v*hv
    if(z>Z[o]||verifiedHall&&!id[o]){Z[o]=z;id[o]=code;shade[o]=first+u*duLight+v*dvLight}
   }
  }
 }
 return (mesh,adjusted,shift,extra,code,smooth,hall)=>{
  if(natif&&batiRapide(view,mesh,adjusted,shift,extra,code,smooth,hall))return true
  verifiedHall=hall
  const {q,v}=mesh
  if(!mesh.tmp)mesh.tmp=new Float32Array(v.length)
  const a=mesh.tmp
  for(let j=0;j<v.length;j+=3){
   a[j]=(v[j]*sca-v[j+1]*ssa)*.1+sx
   a[j+1]=(v[j]*ssa+v[j+1]*sca)*.1+sy
   a[j+2]=(adjusted?adjusted[j/3]:v[j+2])*.1+shift+extra
  }
  const light=smooth?((natif&&lumiereRapide(a,q,s))||roofLight(a,q,s)):null
  for(let j=0;j<q.length;j+=3){
   const j1=q[j]*3,j2=q[j+1]*3,j3=q[j+2]*3
   if(cut&&Math.min(a[j1+1],a[j2+1],a[j3+1])>cut)continue
   triangle(a[j1],a[j1+1],a[j1+2],a[j2],a[j2+1],a[j2+2],a[j3],a[j3+1],a[j3+2],code,light,j1,j2,j3)
  }
  return false
 }
}

// Les deux halles vérifiées passent toujours par leur maillage. Une mesure
// MNS inutilisable conserve la couverture de remplacement du bâtiment.
export function remplirEmprise(view,f,fit,hip,code,eaves,candidate,ground,shift,natif=true){
 const {W,T,Z,id,shade,sca,ssa,sx,sy,ca,sa,da,db}=view
 const {shape:sh,p}=f
 if(natif&&empriseRapide(view,f.lines,sh,fit,hip,code,eaves,candidate,ground,shift,f))return true
 let minY=T,maxY=0,edges=[]
 for(const ring of f.lines)for(let j=1;j<ring.length;j++){
  const a=ring[j-1],b=ring[j]
  const x=a.x*sca-a.y*ssa+sx,y=a.y*sca+a.x*ssa+sy
  const dx=(b.x-a.x)*sca-(b.y-a.y)*ssa,dy=(b.y-a.y)*sca+(b.x-a.x)*ssa
  minY=Math.min(minY,y);maxY=Math.max(maxY,y)
  if(Math.abs(dy)>.0001)edges.push([x,y,y+dy,dx/dy])
 }
 let intersections=[],peak=0,nMns=0
 for(let y=Math.max(0,Math.ceil(minY));y<=Math.min(T-1,maxY);y++){
  intersections.length=0
  for(const e of edges)if((y>=e[1])!==(y>=e[2]))intersections.push(e[0]+(y-e[1])*e[3])
  if(intersections.length>2)intersections.sort((a,b)=>a-b)
  for(let j=1;j<intersections.length;j+=2){
   const xl=Math.max(0,Math.ceil(Math.min(intersections[j-1],intersections[j]))),xr=Math.min(W-1,Math.floor(Math.max(intersections[j-1],intersections[j])))
   let X=(xl-sx)*da+(y-sy)*db,Y=(y-sy)*da-(xl-sx)*db
   for(let x=xl,k=y*W+xl;x<=xr;x++,k++,X+=da,Y-=db){
    let h=eaves,lum=133
    const val=candidate?grid(candidate,X,Y):NaN
    if(val>ground+Math.max(1,p.h*.42)&&val<ground+p.h+Math.min(43,Math.max(7,p.h*1.42))){
     h=val+shift;peak=Math.max(peak,val);nMns++
    }else if(hip){
     const u=X*sh.a+Y*sh.b,v=Y*sh.a-X*sh.b
     const a=fit&&fit.kind==='v'?Infinity:Math.max(0,Math.min(u-sh.l,sh.r-u))
     const b=fit&&fit.kind==='u'?Infinity:Math.max(0,Math.min(v-sh.t,sh.d-v))
     const rise=Math.min(a,b)*(fit?fit.slope:sh.slope)
     h+=fit?rise:Math.min(sh.cap,rise)
     const du=a<b?(2*u<sh.l+sh.r?1:-1):0,dv=a<b?0:(2*v<sh.t+sh.d?1:-1)
     const gx=du*sh.a-dv*sh.b,gy=du*sh.b+dv*sh.a
     lum=132+40*(.8*(gx*ca-gy*sa)+.6*(gx*sa+gy*ca))
    }
    if(h>Z[k]){Z[k]=h;id[k]=code;shade[k]=lum}
   }
  }
 }
 if(candidate){if(nMns)f.peak=peak;else f.method=hip?'hip':'flat'}
 return false
}
