// Les saisons météorologiques changent le 1er du mois à Angers, quelle
// que soit la zone horaire du téléphone. Pas de dépendance au DOM du worker.
const mois=new Intl.DateTimeFormat('fr-FR',{month:'numeric',timeZone:'Europe/Paris'})
const saisons=['hiver','printemps','ete','automne']
export function saisonDuJour(date=Date.now()){
 return saisons[Math.floor((+mois.format(date)%12)/3)]
}
function repeindre(m){
 m.planCache=m.reliefCache=m.gestureBase=null
 m.model?.update?.()
 m.redraw?.()
 m.ambianceModifiee?.()
}
export function appliquerSaison(m,mode='auto',date=Date.now()){
 m.modeSaison=saisons.includes(mode)?mode:'auto'
 const valeur=m.modeSaison==='auto'?saisonDuJour(date):mode
 if(m.saison!==valeur){m.saison=valeur;repeindre(m)}
 return valeur
}

// Mouillage indicatif en trois paliers. Garder la dernière pluie en mémoire
// pendant la session, sans lancer un autre minuteur météo ni prédire les crues.
export function actualiserSol(m,ciel,now=Date.now()){
 if(ciel.rain>0&&!ciel.snow){
  m.pluieA=now
  m.pluieForce=Math.ceil(Math.min(1,ciel.rain)*3)
 }
 const eau=Math.max(0,(m.pluieForce||0)-Math.floor(Math.max(0,now-(m.pluieA??now))/360000))
 if((m.humidite||0)!==eau){m.humidite=eau;repeindre(m)}
 return eau
}
const teintes={
 printemps:{wood:'#89bd72',park:'#b8dc8f',meadow:'#d1e8a4',fields:'#e2ebcb',voile:'#b5ed663b'},
 automne:{wood:'#c09a5a',park:'#c4ba7d',meadow:'#d4ce99',fields:'#ebe1c7',voile:'#e3954770'},
 hiver:{wood:'#91a693',park:'#b5c2a8',meadow:'#d0d5c1',fields:'#e5e5dc',voile:'#ced2c3ad'}
}
export function sol(m,nature,defaut){
 const l=m.layers
 if(!m.eye&&(l.photo||l.groundPhoto||l.recorded||l.heights))return defaut
 return teintes[m.saison]?.[nature]||defaut
}
let nappe
function reflets(){
 // Motif de 32 m dans le repère du sol. Les reflets restent immobiles
 // pendant un zoom et raccordés entre les trois résolutions de la rue.
 const tuile=document.createElement('canvas'),s=16
 tuile.width=tuile.height=32*s
 const g=tuile.getContext('2d')
 g.scale(s,s)
 for(let i=0;i<27;i++){
  const t=i*71.37,x=2+28*((i*.618)%1),y=2+28*((i*.414)%1)
  g.save();g.translate(x,y);g.rotate(Math.sin(t)*1.48)
  g.scale(1.09+.48*Math.sin(t*5),.44+.17*Math.sin(t*3))
  const reflet=g.createLinearGradient(0,-1,.3,1)
  reflet.addColorStop(0,'#506c80');reflet.addColorStop(.4,'#a6c8d8');reflet.addColorStop(.84,'#c7e4eb');reflet.addColorStop(1,'#789db2')
  g.beginPath()
  for(let j=0;j<=32;j++){
   const a=j*Math.PI/16,r=.87+.12*Math.sin(5*a+t)+.082*Math.cos(3*a-t)
   g.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
  g.closePath()
  g.fillStyle=reflet;g.fill()
  g.strokeStyle='#445c7088';g.lineWidth=.06;g.stroke()
  g.beginPath();g.ellipse(.03,.07,.61,.52,0,.4,1.98)
  g.strokeStyle='#efffff';g.lineWidth=.085;g.stroke()
  g.restore()
 }
 const p=g.createPattern(tuile,'repeat')
 p.setTransform(new DOMMatrix().scale(1/s))
 return p
}
export function mouiller(m,c,path){
 if(!m.humidite||!m.eye&&(m.layers.photo||m.layers.groundPhoto||m.layers.recorded||m.layers.heights))return
 c.save()
 c.globalAlpha*=m.humidite/3
 c.fillStyle='#20395455';c.fill(path,'nonzero')
 if(m.s>=1.15){
  c.globalAlpha*=.76
  c.fillStyle=nappe??=reflets()
  c.fill(path,'nonzero')
 }
 c.restore()
}

// Même individu à tous les niveaux de détail. Les coordonnées sont les seules
// données communes aux relevés LiDAR, aux objets OSM et aux parcs Blender.
function graine(x,y){
 let a=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(y*10),19349663)
 a=Math.imul(a^(a>>>16),0x45d9f3b)
 return (a^(a>>>16))>>>0
}
const ocres=[0xbe5534,0xe29a3d,0xe9b84b,0xcd7435,0xa47637,0x9b9f4b,0xc38125,0xd18d37]
const bourgeons=[0xf1b4bb,0xffd5cd,0xefd8be,0xec99a1,0x9bc65b,0x84b853,0x85bc67,0x9ebd43,0x8ebe49,0x95c059,0x93bd6c,0x83b557,0xb6cf66,0x8bc55c,0x7db65e,0x95ba57]
const persistants=[0x347457,0x447c65,0x457354,0x547951]
// null = palette estivale existante. 0 = branches apparentes.
export function feuillage(saison,x,y){
 if(!saison||saison==='ete')return null
 const k=graine(x,y)
 if(k%7===0)return persistants[(k>>>4)%4]
 if(saison==='hiver')return 0
 if(saison==='automne')return ocres[k%8]
 return bourgeons[k%16]
}
export function branchage(z,x,y,b,h,r){
 const pres=z.close(x,y,36),n=pres?8:5,a=graine(x,y)%60
 z.bar([x,y,b-.17],[x,y,b+h*.96],Math.min(.33,h*.027),0x71513e,6,.034)
 for(let i=0;i<n;i++){
  const angle=a+i*2.39,c=Math.cos(angle),s=Math.sin(angle)
  const rayon=r*(1-.44*i/n)
  const P=(u,v,t)=>[x+rayon*(u*c-v*s),y+rayon*(u*s+v*c),b+h*(t+.25*i/n)]
  const p=P(0,0,.34),q=P(.56,.07,.53)
  z.bar(p,q,.092,0x6a4c3a,4,.055)
  z.bar(q,P(.94,-.17,.73),.055,0x6a4c3a,4,.013)
  z.bar(q,P(.68,.35,.76),.05,0x775944,3,.014)
  if(pres){
   z.bar(q,P(.56,.08,.8),.042,0x83624a,3,.008)
   z.bar(P(.75,-.05,.63),P(1.06,.08,.69),.033,0x775944,3,.01)
  }
 }
}
export function hiverPlan(c,x,y,r){
 c.beginPath()
 for(let j=0;j<7;j++){
  const a=j*2.39+x+y,dx=Math.cos(a)*r,dy=Math.sin(a)*r
  c.moveTo(x,y);c.lineTo(x+dx*.5,y+dy*.5);c.lineTo(x+dx,y+dy)
  c.moveTo(x+dx*.5,y+dy*.5);c.lineTo(x+dx*.74-dy*.31,y+dy*.74+dx*.31)
 }
 c.strokeStyle='#735945';c.lineWidth=.18;c.stroke()
}
// Seules les primitives sans texture réutilisent les deux composantes UV
// libres pour le mouvement. Pas de copie du maillage à chaque image.
export function debutVent(z,x,y,b,h,drapeau=false){
 if(z.aerial)return
 z.vent={x,y,b,h,drapeau,phase:(graine(x,y)%100)*.063}
 z.anime=true
}
export function forceVent(m){
 if(!m.sky?.wind||m.reduceMotion||globalThis.document?.hidden)return 0
 if((media??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches)return 0
 return Math.min(1,Math.max(0,m.sky.wind))
}
let media
