// Passage des données de projection au moteur Vulkan, en petit-boutiste
// (Android ARM et x86). Les vues sur la géométrie restent valides jusqu’au
// prochain appel à scene.focus(). Ne pas mélanger deux révisions en transit.
const octets = a => new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
const sortieTexture = 256 * 1024
const REUTILISER=0xffffffff
const RETOUCHES=0x80000000
// Un pan comporte deux triangles de trois sommets. Pour chaque sommet,
// seuls changent le multiplicateur RVB et les trois coordonnées de texture.
// Les positions et les boîtes de visibilité restent sur le périphérique.
const pan=4+6*6*4
function sommets(scene,previous){
 if(!previous)return scene.data.byteLength
 if(previous.wallVersion===scene.wallVersion)return REUTILISER
 const {dirtyUV:indices,data}=scene
 // La liste ne couvre que le dernier changement. Après une révision
 // sautée, renvoyer le tampon entier pour éviter toute façade périmée.
 if(scene.wallVersion!==previous.wallVersion+1||!Array.isArray(indices)
   ||indices.length*pan>=data.byteLength)return data.byteLength
 let fin=0
 for(const i of indices){
  if(!Number.isInteger(i)||i%27||i<fin||i+54>data.length)return data.byteLength
  fin=i+54
 }
 return indices.length?RETOUCHES+indices.length*pan:REUTILISER
}
function* retouches({data,dirtyUV}){
 const max=Math.floor(sortieTexture/pan)
 for(let debut=0;debut<dirtyUV.length;debut+=max){
  const n=Math.min(max,dirtyUV.length-debut)
  const words=new Uint32Array(n*pan/4)
  const floats=new Float32Array(words.buffer)
  let p=0
  for(let j=0;j<n;j++){
   const index=dirtyUV[debut+j]
   words[p++]=index
   for(let v=0;v<6;v++){
    const i=index+v*9+3
    for(let k=0;k<6;k++)floats[p++]=data[i+k]
   }
  }
  yield octets(words)
 }
}
// previous ne s’applique qu’à la même scène déjà acceptée par Vulkan.
// Une révision conserve le verre, les trois atlas fixes et les portraits.
function entete(scene,previous){
 const murs=!previous||scene.wallVersion!==previous.wallVersion
 const sols=!previous||scene.pavingVersion!==previous.pavingVersion
 const header = new Uint32Array(14)
 header[0] = sommets(scene,previous)
 header[1] = previous ? REUTILISER : scene.glass?.byteLength || 0
 for(let i=0;i<6;i++){
  if(previous && !(i===3&&murs || i===5&&sols)){
   header[2+i*2]=header[3+i*2]=REUTILISER
   continue
  }
  const image = scene.maps[i]
  if(!image)continue
  header[2+i*2] = image.width
  header[3+i*2] = image.height
 }
 return header
}
export function tailleScene(scene,previous=null){
 const header=entete(scene,previous)
 let total=header.byteLength
 for(let i=0;i<2;i++)if(header[i]!==REUTILISER)total+=header[i]&0x7fffffff
 for(let i=2;i<14;i+=2)if(header[i]!==REUTILISER)total+=header[i]*header[i+1]*4
 return total
}
export function* morceauxScene(scene,previous=null){
 const header=entete(scene,previous)
 yield octets(header)
 if(header[0]!==REUTILISER){
  if(header[0]&RETOUCHES)yield* retouches(scene)
  else yield octets(scene.data)
 }
 if(header[1]&&header[1]!==REUTILISER)yield octets(scene.glass)
 for(let i=0;i<6;i++){
  const image = scene.maps[i]
  if(header[2+i*2]===REUTILISER || !image || !image.width || !image.height)continue
  const ctx = image.getContext('2d')
  // RGBA, dans l’ordre des lignes du canevas et sans prémultiplication.
  // Une bande à la fois pour éviter un doublon de 16 Mio par atlas.
  const lines = Math.max(1,Math.floor(sortieTexture / (4*image.width)))
  for(let y=0;y<image.height;y+=lines)
   yield octets(ctx.getImageData(0,y,image.width,Math.min(lines,image.height-y)).data)
 }
}

// Ordre et conventions identiques à projection.js. Les sommets animés sont
// envoyés avec la caméra, indépendamment des textures et des objets fixes.
export function paquetImage(scene,cam,w,h,f,t=performance.now()*.0027){
 const night=scene.m.sky?.night||0
 const frame = new Float32Array(46 + (scene.dynamic?.length||0))
 frame.set([w,h,cam.x-scene.x,cam.y-scene.y,cam.z,night,
  Math.cos(cam.a),Math.sin(cam.a),Math.cos(cam.pitch),Math.sin(cam.pitch),
  2*f/w,2*f/h,t,scene.forceVent?.()||0,...scene.innerUV])
 if(scene.placage){frame[16]=scene.placage[0];frame[17]=scene.placage[1]}
 if(night){
  if(scene.beam)frame.set(scene.beam,18)
  const lamps=frame.subarray(22,46)
  if(!scene.lampesProches?.(cam,lamps)){
   const distances=new Float64Array(8)
   lamps.fill(1000);distances.fill(Infinity)
   for(const [x,y,z] of scene.lamps||[]){
    const d=(x-cam.x)**2+(y-cam.y)**2
    if(d>=distances[7])continue
    let i=7
    while(i&&d<distances[i-1]){distances[i]=distances[i-1];i--}
    distances[i]=d
    if(i<7)lamps.copyWithin(3*i+3,3*i,21)
    lamps[i*3]=x-scene.x;lamps[i*3+1]=y-scene.y;lamps[i*3+2]=z
   }
  }
 }
 if(scene.dynamic?.length)frame.set(scene.dynamic,46)
 return octets(frame)
}
