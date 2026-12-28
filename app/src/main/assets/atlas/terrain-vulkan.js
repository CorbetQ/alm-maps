// Protocole ALT1, petit-boutiste. Les cellules sont signées en décimètres.
// La grille déjà installée reste valable uniquement pour les mêmes objets,
// dans le même ordre de priorité (les raccords avec les dalles voisines en dépendent).
const magic=0x31544c41,base=20,fiche=12
const pas=s=>Math.max(4,Math.min(10,Math.ceil(s*1.35)))
const etats=new WeakMap()
const maintenant=()=>performance.timeOrigin+performance.now()

// Les dalles IGN sont publiées après décodage intégral, puis remplacées,
// jamais modifiées en place. Ne conserver ici aucune référence forte vers
// une ancienne dalle après son éviction du cache géographique.
const identifiants=new WeakMap(),memoires=new WeakMap(),copies=new WeakMap()
let numero=0
function identifiant(obj){
 if(!identifiants.has(obj))identifiants.set(obj,++numero)
 return identifiants.get(obj)
}
function signature(engine){
 const liste=[]
 for(const g of engine.heights){
  liste.push(identifiant(g),identifiant(g.data),g.version,g.x,g.y,g.width,g.height,g.step,
   g.seam?.length||0,...(g.seam||[]))
 }
 return liste
}
const meme=(a,b)=>a?.length===b.length&&b.every((v,i)=>Object.is(a[i],v))
function copieInitiale(z){
 let copie=copies.get(z)
 if(!copie){copie=z.slice();copies.set(z,copie)}
 return copie
}

// Une seule vue par moteur. La copie immuable sert aussi à l'étalonnage.
// Garde les accès caméra fixe (chargement progressif, pin, choix de couche)
// en dehors des mesures. Le raster écrit toujours sur un tableau privé.
export function terrainRendu(engine,args){
 const {m,W,T,s,sx,sy}=args
 const classique=()=>terrainClassique(engine,args)
 if(!m.layers.relief||!engine.heights?.length){
  memoires.delete(engine)
  return classique()
 }
 const calcul=()=>engine.terrainNatif?engine.terrainNatif(engine,args,classique):classique()
 if(W*T>2*1024*1024){
  memoires.delete(engine)
  return calcul()
 }
 const cle=[W,T,s,sx,sy,m.X,m.Y,m.s,m.ca,m.sa,m.sp,m.cp,m.exaggeration,...signature(engine)]
 const precedent=memoires.get(engine)
 if(precedent?.z&&meme(precedent.cle,cle))return precedent.z.slice()
 const vue={cle}
 memoires.set(engine,vue)
 const retenir=z=>{
  if(memoires.get(engine)===vue)vue.z=copieInitiale(z)
  return z
 }
 const resultat=calcul()
 return resultat instanceof Float32Array?retenir(resultat):resultat.then(retenir)
}

export function paquetTerrain(engine,{W,T,s,sx,sy,m},revision=1,reutiliser=false){
 const grilles=engine.heights
 if(!Number.isInteger(W)||!Number.isInteger(T)||Math.min(W,T)<1||Math.max(W,T)>8192||
    W*T>6*1024*1024||!grilles.length||grilles.length>64||!(s>0)||
    !Number.isInteger(revision)||revision<1||revision>0xffffffff)throw RangeError('Dimensions du relief')
 let mots=base
 if(!reutiliser){
  mots+=fiche*grilles.length
  for(const g of grilles){
   if(!(g.data instanceof Int16Array)||g.width<2||g.height<2||
      g.width>1024||g.height>1024||g.width*g.height!==g.data.length||
      ![g.x,g.y,g.step,g.width,g.height].every(Number.isInteger)||
      g.step<1||g.step>256||Math.abs(g.x)>1e6||Math.abs(g.y)>1e6||
      (g.seam&&(g.seam.length!==5||!g.seam.every(Number.isInteger))))throw RangeError('Grille de relief')
   mots+=Math.ceil(g.data.length/2)
  }
  if(mots>8*1024*1024)throw RangeError('Dalles de relief trop volumineuses')
 }
 const a=new Uint32Array(mots)
 const valeurs=[sx,sy,m.ca/s,m.sa/s,engine.get(m.X,m.Y),m.exaggeration]
 if(!valeurs.every(Number.isFinite))throw RangeError('Caméra de relief')
 a.set([magic,W,T,pas(s),grilles.length,revision,reutiliser?1:0,mots])
 new Float64Array(a.buffer,32,6).set(valeurs)
 if(!reutiliser){
  const source=new Int16Array(a.buffer)
  let pos=base+fiche*grilles.length
  for(let i=0;i<grilles.length;i++){
   const g=grilles[i]
   a.set([g.x,g.y,g.step,g.width,g.height,pos,...(g.seam||[])],base+fiche*i)
   source.set(g.data,pos*2)
   pos+=Math.ceil(g.data.length/2)
  }
 }
 return new Uint8Array(a.buffer)
}

// Référence du raster classique. Chaque coin est calculé dans le même ordre
// qu'à l'origine, y compris au dernier pas tronqué d'une ligne ou d'une colonne.
export function terrainClassique(engine,{W,T,s,sx,sy,m}){
 const Z=new Float32Array(W*T)
 if(!m.layers.relief)return Z
 const get=(x,y)=>engine.get(x,y)
 const ref=get(m.X,m.Y),exag=m.exaggeration
 const stride=pas(s),da=m.ca/s,db=m.sa/s
 for(let y=0;y<T;y+=stride){
  const row=y*W,dy=(y-sy),kmax=Math.min(T-y,stride)
  for(let x=0;x<W;x+=stride){
   const dx=x-sx,X=dx*da+dy*db,Y=dy*da-dx*db
   const a=get(X,Y),b=get(X+da*stride,Y-db*stride),u=get(X+db*stride,Y+da*stride),v=get(X+stride*(da+db),Y+stride*(da-db))
   const nx=Math.min(W-x,stride)
   for(let k=0;k<kmax;k++){
    const left=a+(u-a)*k/stride,right=b+(v-b)*k/stride
    let z=(left-ref)*exag,dz=(right-left)*exag/stride
    for(let l=0,pos=row+k*W+x;l<nx;l++,z+=dz)Z[pos+l]=z
   }
  }
 }
 return Z
}

function temoins(engine,{W,T,s,sx,sy,m},z){
 const stride=pas(s),da=m.ca/s,db=m.sa/s
 const ref=engine.get(m.X,m.Y)
 const cols=Math.floor((W-1)/stride),rows=Math.floor((T-1)/stride)
 for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
  const x=Math.floor(i*cols/8)*stride,y=Math.floor(j*rows/8)*stride
  const dx=x-sx,dy=y-sy
  const h=engine.get(dx*da+dy*db,dy*da-dx*db)
  if(z[y*W+x]!==Math.fround((h-ref)*m.exaggeration))return false
 }
 return true
}
function identique(a,b){
 if(a.byteLength!==b.byteLength)return false
 const ref=new Uint32Array(a.buffer,a.byteOffset,a.length)
 const lu=new Uint32Array(b.buffer,b.byteOffset,b.length)
 for(let i=0;i<ref.length;i++)if(ref[i]!==lu[i])return false
 return true
}
export function bilanTerrain(engine){
 const etat=etats.get(engine)
 if(!etat)return null
 const {actif,stop,essais,natif,reference,octets}=etat
 return {actif,stop,essais,natif,reference,octets}
}

export async function reliefNatif(engine,args,solutionJS,transmettre){
 const n=args.W*args.T
 if(!args.m.layers.relief||!engine.heights.length||n<65536)return solutionJS()
 let etat=etats.get(engine)
 if(!etat){
  etat={actif:false,stop:false,enCours:false,revision:0,essais:0,erreurs:0}
  etats.set(engine,etat)
 }
 if(etat.stop||etat.enCours)return solutionJS()
 const dalles=signature(engine),reutiliser=meme(etat.dalles,dalles)
 if(!reutiliser)etat.revision=etat.revision%0xffffffff+1
 const debut=maintenant()
 let operation
 try{
  const paquet=paquetTerrain(engine,args,etat.revision,reutiliser)
  etat.octets=paquet.byteLength
  operation=Promise.resolve(transmettre(paquet)).catch(()=>null)
 }catch{return solutionJS()}
 etat.enCours=true
 const recevoir=reponse=>{
  etat.enCours=false
  const buffer=reponse?.buffer,fin=reponse?.fin
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==4*n||!(fin>debut)){
   etat.dalles=null
   if(++etat.erreurs>=2)etat.stop=true
   return null
  }
  etat.erreurs=0;etat.dalles=dalles
  etat.natif=fin-debut
  return new Float32Array(buffer)
 }
 if(!reutiliser||!etat.actif){
  // Pas d'attente à froid, ni au changement de dalles. Les deux contrôles
  // à chaud doivent battre le CPU d'au moins 10 %, transferts compris.
  const t=performance.now(),z=solutionJS()
  etat.reference=performance.now()-t
  const copie=copieInitiale(z) // Le reste du raster modifie Z dès le retour.
  operation.then(reponse=>{
   const obtenu=recevoir(reponse)
   if(!obtenu)return
   if(!identique(copie,obtenu)){etat.stop=true;etat.actif=false;return}
   if(reutiliser){
    if(!(etat.natif<.90*etat.reference)){etat.stop=true;etat.actif=false;return}
    etat.actif=++etat.essais>=2
   }
  })
  return z
 }
 const z=recevoir(await operation)
 if(!z)return solutionJS()
 if(!temoins(engine,args,z)){etat.stop=true;etat.actif=false;return solutionJS()}
 if(etat.natif>=etat.reference){etat.stop=true;etat.actif=false}
 return z
}
