// Ce document vit dans sa propre WebView de laboratoire. Il utilise le
// générateur de promenade de la carte, sans GPS, réseau distant ni positions
// Irigo. Un échec de moteur arrête la mesure, sans repli silencieux.
import {Atlas} from './atlas.js'
import {buildScene} from './scene.js'
import {sky} from './ambiance.js'
import {classique,focal} from './projection.js'
import {calcul,disponible,libereRue} from './vulkan.js'
import {morceauxScene,tailleScene,paquetImage} from './paquet-pieton.js'
import {imageDroite} from './vulkan-pieton.js'
import {retenirMoteur,distribution,arrondir,comparer,verifierImage} from './labo-mesures.js'

const W=720,H=450,F=focal(W,H),N=48,chauffe=8
const controles=[0,6,12,30,36]
const lieux=[
 {id:'iceparc',nom:'IceParc · jour',x:418,y:-1046,angle:16,pitch:.22,nuit:false},
 {id:'ralliement',nom:'Ralliement · nuit',x:234,y:-133,angle:223,pitch:.285,nuit:true}
]
const noms={webgl:'WebGL',vulkan:'Vulkan'}
const $=id=>document.getElementById(id)
const id=new URL(location.href).searchParams.get('id')
const rapport={schema:'alm.promenade.v1',id:/^[A-Za-z0-9_-]{1,64}$/.test(id||'')?id:'manuel',
 etat:'echec',largeur:W,hauteur:H,poses:N,prechauffage:chauffe,poses_controle:controles,
 mesure:'Projection synchronisée jusqu’au tampon RGBA en mémoire JS, hors présentation',
 scenes:[],diagnostic_webgl:[]}
const send=(name,value)=>window.Angers?.message(JSON.stringify([name,value]))
let annule=false,termine=false,compteur=0
function dire(texte){
 $('etat').textContent=texte
 send('bancProgression',texte)
}
function vivant(){
 if(annule||document.hidden)throw Error('Mesure interrompue')
}
const actif=()=>!annule&&!document.hidden
const pause=async()=>{
 vivant()
 await new Promise(resolve=>{
  let done=false
  const fini=()=>{if(!done){done=true;clearTimeout(t);cancelAnimationFrame(r);resolve()}}
  const t=setTimeout(fini,150),r=requestAnimationFrame(fini)
 })
 vivant()
}
window.arreterBanc=()=>{
 if(termine||annule)return
 annule=true
 $('stop').disabled=true
 dire('Arrêt de la mesure…')
}
$('stop').onclick=window.arreterBanc
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.arreterBanc()})
function ajouter(parent,tag,texte){
 const n=document.createElement(tag);parent.append(n)
 if(texte)n.textContent=texte
 return n
}
const toile=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c}
function fond(nuit){
 const c=toile(),g=c.getContext('2d')
 const gradient=g.createLinearGradient(0,0,0,H)
 for(const [t,col] of nuit?[[0,'#0b1737'],[.32,'#2a416a'],[.55,'#596781'],[1,'#283e57']]:
  [[0,'#66b8e4'],[.32,'#badff0'],[.53,'#e0edf1'],[1,'#c2d2cd']])gradient.addColorStop(t,col)
 g.fillStyle=gradient;g.fillRect(0,0,W,H)
 if(!nuit){
  const r=g.createRadialGradient(.79*W,.04*H,0,.79*W,.04*H,.23*W)
  r.addColorStop(0,'#fff5cecc');r.addColorStop(1,'#fff5ce00')
  g.fillStyle=r;g.fillRect(0,0,W,H)
 }
 return c
}
function vignette(emplacement,nome,ciel){
 const figure=ajouter(emplacement,'figure'),image=toile()
 image.className='image';image.setAttribute('role','img');image.setAttribute('aria-label',nome)
 figure.append(image)
 const note=ajouter(ajouter(figure,'figcaption',nome),'small','En attente')
 const g=image.getContext('2d')
 return {note,afficher(pixels){
  g.drawImage(ciel,0,0)
  const tampon=toile()
  tampon.getContext('2d').putImageData(new ImageData(imageDroite(pixels.slice()),W,H),0,0)
  g.drawImage(tampon,0,0)
  tampon.width=tampon.height=1
 }}
}
async function preparer(){
 // Ne pas exécuter le survol en parallèle du banc de rue.
 class CarteEssai extends Atlas { redraw(){} }
 const [territoire,plan,bati,tons]=await Promise.all(
  ['territoire','plan/index','bati/index','regards/tons'].map(async name=>{
   const r=await fetch('./data/'+name+'.json')
   if(!r.ok)throw Error('Atlas incomplet')
   return r.json()
  }))
 const m=new CarteEssai(toile(),{territoire,plan,bati},()=>[],()=>{},()=>{})
 m.tones=tons;m.saison='ete'
 Object.assign(m.layers,{trams:false,pins:false,labels:false})
 return m
}

// Réserver le contexte avant classique(), qui sinon ouvre la toile en 2D
// lorsque WebGL échoue. La seconde toile économise le tampon persistant.
// Chaque lecture reste synchrone dans la même tâche que le dessin.
async function ouvrirWebGL(site){
 for(const conserver of [true,false]){
  if(!conserver)await pause()
  const canvas=toile(),test={site:site.id,api_exposee:typeof WebGLRenderingContext!=='undefined',
   conservation_demandee:conserver,etat:'refuse'}
  rapport.diagnostic_webgl.push(test)
  canvas.addEventListener('webglcontextcreationerror',e=>{
   test.motif=(e.statusMessage||'').replace(/\S+:\/\/\S+/g,'[…]')
    .replace(/\s+/g,' ').slice(0,480)
  },{once:true})
  let gl
  try{
   gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:conserver})
  }catch(e){test.exception=e.name}
  if(!gl)continue
  const fermer=()=>{gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=canvas.height=1}
  test.texture_max=gl.getParameter(gl.MAX_TEXTURE_SIZE)
  test.attributs=gl.getContextAttributes()
  if(gl.isContextLost()||test.texture_max<2048){
   test.etat=gl.isContextLost()?'contexte_perdu':'texture_trop_petite'
   fermer()
   continue
  }
  try{
   const m=classique(canvas)
   if(m.soft)throw Error()
   test.etat='pret'
   return {gl,m,fermer:()=>{m.drop?.();fermer()}}
  }catch{
   test.etat='initialisation_projection'
   test.code_gl=gl.getError()
   fermer()
  }
 }
 const dernier=rapport.diagnostic_webgl.at(-1)
 throw Error('WebGL indisponible · '+(dernier.motif||dernier.exception||
  (dernier.api_exposee?dernier.etat:'API absente')))
}
async function lancerMoteur(nom,scene,site,poses,vue){
 const debut=performance.now(),pixels=W*H*4,sortie={moteur:noms[nom]}
 let fermer=()=>{},lire
 try{
  if(nom==='webgl'){
   const moteur=await ouvrirWebGL(site),{gl,m}=moteur
   fermer=moteur.fermer
   const info=gl.getExtension('WEBGL_debug_renderer_info')
   sortie.api=gl.getParameter(gl.VERSION)
   sortie.rendu=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)).slice(0,180)
   sortie.msaa=gl.getParameter(gl.SAMPLES)
   sortie.anisotropie=!!gl.getExtension('EXT_texture_filter_anisotropic')
   const buffer=new Uint8Array(pixels)
   lire=cam=>{
    m.draw(scene,cam,W,H,F)
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Lecture WebGL interrompue')
    return buffer
   }
  }else{
   if(!disponible())throw Error('Canal Vulkan indisponible')
   fermer=libereRue
   const ack=await calcul(1,morceauxScene(scene),tailleScene(scene),actif)
   if(ack.length!==4)throw Error('Chargement Vulkan non confirmé')
   sortie.msaa=new DataView(ack.buffer,ack.byteOffset,4).getUint32(0,true)
   if(sortie.msaa!==4)throw Error('Anticrénelage Vulkan non confirmé')
   sortie.api='Vulkan C++ · AtlasGPU'
   sortie.paquets_rendus=0
   lire=async cam=>{
    const frame=paquetImage(scene,cam,W,H,F,0)
    const result=await calcul(2,[frame],frame.length,actif)
    if(result.length!==pixels)throw Error('Lecture Vulkan incomplète')
    sortie.paquets_rendus++
    return result
   }
  }
  sortie.initialisation_ms=arrondir(performance.now()-debut)
  const temps=[],captures=new Map()
  // Un rendu initial, huit poses d’échauffement et quarante-huit mesures.
  for(let i=-chauffe-1;i<N;i++){
   await pause()
   const pose=poses[i===-chauffe-1?0:i<0?i+chauffe:i]
   const depart=performance.now()
   const raw=await lire(pose)
   const ms=arrondir(performance.now()-depart)
   vivant()
   if(i===-chauffe-1){
    sortie.premiere_ms=ms
    verifierImage(raw)
   }
   if(i<0)continue
   temps.push(ms)
   if(controles.includes(i)){
    verifierImage(raw)
    // WebGL commence par la ligne inférieure. Vulkan livre déjà l’image
    // du haut vers le bas. La réorientation reste hors chronomètre.
    const orientee=new Uint8Array(pixels)
    if(nom==='webgl'){
     const ligne=W*4
     for(let j=0;j<H;j++)orientee.set(raw.subarray(j*ligne,(j+1)*ligne),(H-j-1)*ligne)
    }else orientee.set(raw)
    captures.set(i,orientee)
    if(!i)vue.afficher(orientee)
   }
   $('progress').value=++compteur
   if((i+1)%12===0)dire(site.nom+' · '+sortie.moteur+' · '+(i+1)+' sur '+N)
  }
  Object.assign(sortie,distribution(temps))
  vue.note.textContent=sortie.p50_ms.toLocaleString('fr-FR',{maximumFractionDigits:1})+' ms en médiane'
  // Même scène déjà chargée. Les lectures de contrôle des cinq textures
  // ne font pas partie des temps de présentation.
  if(nom==='vulkan'&&location.origin==='https://appassets.androidplatform.net'){
   try{
    const mesures=[],paires=[]
    let froid=0
    const avance=compteur
    for(let i=-chauffe-1;i<N;i++){
     await pause()
     const pose=poses[i===-chauffe-1?0:i<0?i+chauffe:i]
     const debut=performance.now()
     const frame=paquetImage(scene,pose,W,H,F,0)
     const ack=await calcul(8,[frame],frame.length,actif)
     const ms=arrondir(performance.now()-debut)
     if(ack.length!==4||new DataView(ack.buffer,ack.byteOffset).getUint32(0,true)!==8)throw Error('Présentation')
     if(i===-chauffe-1)froid=ms
     if(i<0)continue
     mesures.push(ms)
     $('progress').value=avance+mesures.length
     if(controles.includes(i)){
      const raw=await calcul(9,[new Uint8Array(4)],4,actif)
      verifierImage(raw)
      const ciel=fond(site.nuit).getContext('2d').getImageData(0,0,W,H).data
      paires.push({pose:i,...comparer(captures.get(i),raw,ciel)})
     }
     if((i+1)%12===0)dire(site.nom+' · Surface Android · '+(i+1)+' sur '+N)
    }
    sortie.direct={...distribution(mesures),premiere_ms:froid,par_pose:paires,
     mesure:'Caméra à notification de mise à jour de la texture Android, sans relecture',paquets:57}
    ajouter(vue.note,'span',' · direct '+sortie.direct.p50_ms.toLocaleString('fr-FR')+' ms')
   }catch(e){
    vivant()
    sortie.direct={erreur:'Présentation ou lecture de contrôle indisponible'}
    vue.note.textContent+=' · direct indisponible'
   }finally{compteur+=N;$('progress').value=compteur}
  }
  return {sortie,captures}
 }finally{await fermer()}
}
async function comparerLieu(m,site){
 const {x,y,angle,pitch,nuit}=site
 const section=ajouter($('resultats'),'section')
 ajouter(section,'h2',site.nom)
 const duo=ajouter(section,'div');duo.className='duo'
 const ciel=fond(nuit)
 const vues={webgl:vignette(duo,'WebGL',ciel),vulkan:vignette(duo,'Vulkan',ciel)}
 dire('Chargement · '+site.nom)
 await pause()
 const debut=performance.now()
 m.sky=sky([nuit?'night':'day',0,0,0,0])
 const scene=await buildScene(m,x,y,actif)
 vivant()
 const poses=Array.from({length:N},(_,i)=>({x,y,z:scene.level(x,y)+1.62,
  a:angle*Math.PI/180+.08*Math.sin(2*Math.PI*i/N),pitch}))
 scene.focus(poses[0],W,H,F,false);scene.rames?.([])
 if(!scene.data.length||scene.forceVent?.())throw Error('Scène de contrôle invalide')
 const detail={id:site.id,nom:site.nom,triangles:scene.data.length/27,verre:(scene.glass?.length||0)/27,
  octets:tailleScene(scene),preparation_ms:arrondir(performance.now()-debut),
  ordre:nuit?['vulkan','webgl']:['webgl','vulkan']}
 const images={}
 for(const nom of detail.ordre){
  dire(site.nom+' · '+noms[nom]+' · préparation')
  vues[nom].note.textContent='Mesure en cours'
  await pause()
  const {sortie,captures}=await lancerMoteur(nom,scene,site,poses,vues[nom])
  detail[nom]=sortie
  images[nom]=captures
 }
 const fondRGB=ciel.getContext('2d').getImageData(0,0,W,H).data
 const par_pose=controles.map(i=>({pose:i,...comparer(images.webgl.get(i),images.vulkan.get(i),fondRGB)}))
 const moyenne=key=>arrondir(par_pose.reduce((n,p)=>n+p[key],0)/par_pose.length)
 detail.qualite={mae_rgb:moyenne('mae_rgb'),identiques_pct:moyenne('identiques_pct'),
  ecart_sup_12_pct:moyenne('ecart_sup_12_pct'),par_pose}
 detail.comparable=detail.webgl.msaa===detail.vulkan.msaa
 ajouter(section,'p',detail.comparable?
  detail.qualite.identiques_pct.toLocaleString('fr-FR',{maximumFractionDigits:2})+' % de pixels identiques sur les cinq vues contrôlées.':
  'Anticrénelage différent entre les deux moteurs. Les temps sont à interpréter avec précaution.')
 return detail
}
async function executer(){
 let carte
 try{
  if(location.origin==='https://appassets.androidplatform.net')$('progress').max=6*N
  if(!disponible())throw Error('Activez le laboratoire Vulkan et vérifiez la compatibilité de WebView.')
  await pause()
  carte=await preparer()
  for(const site of lieux)rapport.scenes.push(await comparerLieu(carte,site))
  vivant()
  rapport.etat='termine'
  rapport.preference=retenirMoteur(rapport.scenes)
  dire('Comparaison terminée')
 }catch(e){
  rapport.etat=annule||document.hidden?'annule':'echec'
  // Un message du navigateur peut inclure une URL. Limiter le rapport aux
  // erreurs connues de cette page et du canal local.
  const explication=String(e?.message||'')
  rapport.erreur=rapport.etat==='annule'?'Mesure interrompue.':
   /^(Activez le laboratoire|WebGL indisponible|Atlas incomplet|Lecture |Canal Vulkan|Image vide|Chargement Vulkan|Anticrénelage Vulkan|Paquet Vulkan|Calcul indisponible|Délai de calcul|Horloge insuffisamment)/.test(explication)?
   explication.slice(0,140):'Impossible de préparer les deux rendus. Vérifiez le stockage et les ressources de la carte.'
  dire(rapport.erreur)
 }finally{
  termine=true
  carte?.model?.worker?.terminate()
  $('stop').hidden=true
  $('mode').textContent=rapport.etat==='termine'?
   'Choix local selon la scène de jour ou de nuit. Le temps direct va jusqu’à la mise à jour de la texture Android.':'Vous pouvez revenir aux réglages.'

  send('bancResultat',rapport)
 }
}
executer()
