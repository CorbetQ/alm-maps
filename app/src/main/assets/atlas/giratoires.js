// Grand-Maine · quatre centres franchissables. Orthophotos IGN, Licence ouverte.
// Les fronts des petits carrés ont été relevés sur les mêmes images.
// Origines et liens de contrôle dans docs/rocade/chaussees.md.
import {asphaltPath} from './chaussees.js'

const centres=[
 // Montreuil-Juigné. La plateforme circulaire existe dans les tuiles (g100).
 {x:-4001.91,y:-6456.92,r:1.26,anneau:3.93,blanc:true,
  lignes:[[-7.95,3.35,-6.12,6.35,4],[-7.26,-5.64,-4.06,-7.91,4],[5.3,-7.43,7.14,-5.15,4],[4.92,6.84,3.21,7.87,3]]},
 // Le Plessis-Grammoire. Les cinq lignes de priorité sont dans les tuiles.
 {x:9515.09,y:-3390.67,r:3.42,angle:.56,passage:[8.75,-12.78]},
 // Savennières. Partie droite sur le raccord clair du parking.
 {x:-7612.92,y:9835.77,r:1.81,anneau:3.06,patine:true,
  lignes:[[5.41,7.32,3.52,7.79,3]]},
 // Trélazé. Conserver les lignes de priorité et les refuges des deux voies.
 {x:6428.41,y:2725.85,r:2.73,angle:-.09}
]
const tour=Math.PI*2
function cercle(c,r,color){
 c.beginPath();c.arc(0,0,r,0,tour);c.fillStyle=color;c.fill()
}
function franchissable(c,t,s){
 const r=t.r
 if(t.anneau){
  if(t.blanc)cercle(c,t.anneau,'#b6b5b2')
  else{
   // L'accès en gravier s'interrompt progressivement devant la pastille.
   const g=c.createRadialGradient(0,0,r,0,0,t.anneau)
   g.addColorStop(0,'#9aa8b0');g.addColorStop(1,'rgba(154,168,176,0)')
   cercle(c,t.anneau,g)
  }
 }
 cercle(c,r+.08,'#8e979c')
 cercle(c,r,t.blanc?'#fcf9eb':t.patine?'#c3c4bc':'#d0cec6')
 c.save();c.clip()
 if(s>3&&!t.blanc){
  c.rotate(t.angle||0)
  c.beginPath()
  for(let i=-r+1.18;i<r;i+=1.18){c.moveTo(i,-r);c.lineTo(i,r)}
  c.lineWidth=.035;c.strokeStyle='rgba(114,113,102,.29)';c.stroke()
 }
 c.restore()
 c.beginPath();c.arc(0,0,r-.09,0,tour)
 c.strokeStyle=t.blanc?'#e1dfd5':'#e3dfd1';c.lineWidth=t.patine?.19:.115;c.stroke()
}
function marques(c,t){
 c.fillStyle='#fffcf0'
 for(const [x,y,X,Y,n] of t.lignes||[]){
  c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x))
  const pas=Math.hypot(X-x,Y-y)/(n-1)
  for(let j=0;j<n;j++)c.fillRect(j*pas-.24,-.24,.48,.48)
  c.restore()
 }
 if(t.passage){
  // Conserver uniquement les parties appuyées sur la chaussée actuelle.
  c.translate(...t.passage);c.rotate(t.angle)
  for(let i=0;i<8;i++)c.fillRect((i-3.5)*.98-.238,-.96,.476,1.92)
 }
}
export function miniGiratoires(c,f,s,hauteur=false){
 if(!f.surfaces?.length)return
 if(!hauteur)passagesReleves(c,f,s)
 for(const t of centres){
  if(!f.surfaces.some(r=>r.bounds[0]<t.x+21&&r.bounds[2]>t.x-21&&r.bounds[1]<t.y+21&&r.bounds[3]>t.y-21))continue
  c.save();c.translate(t.x,t.y)
  if(hauteur){
   // La couronne de g100 n'est pas un îlot de trottoir surélevé.
   if(t.blanc)cercle(c,t.anneau,'rgb(1,1,1)')
   cercle(c,t.r,'rgb(3,3,3)')
  }else{
   c.setLineDash([]);franchissable(c,t,s)
  }
  c.restore()
  if(!hauteur&&(t.passage||t.lignes)){
   c.save();c.clip(asphaltPath(f.surfaces),'nonzero')
   c.translate(t.x,t.y);marques(c,t);c.restore()
  }
 }
}

// Les angles suivent l'orientation mesurée des bandes, indépendamment
// du sens de la voie. Les composantes obliques sont conservées à Sarrigné.
// x, y, angle, longueur des bandes, nombre, pas, décalage, matériau
const traversees=[
 [12866.48,-3670.53,-.08,2.4,3,1.06,-.43,'blanc'],
 [2408.9,11780.52,1.391,3,6,.99,0,'blanc'],
 [2430.48,11762.59,-.31,4.75,4,.96,0,'parvis'],
 [10004.53,-10076.62,.21,2.6,4,.92,0,'use'],
 // Sur les quatre approches de Rives-du-Loir, seuils clairs sans zébrures.
 [10012.6,-10074.81,.19,5.55,0,0,0,'pierre'],
 [10034.7,-10069.16,.306,5.7,0,0,0,'pierre'],
 [10025.32,-10081.98,-1.34,5.84,0,0,0,'pierre'],
 [10021.25,-10064.29,-1.36,5.65,0,0,0,'pierre']
]
function passagesReleves(c,f,s){
 for(const [x,y,a,l,n,d,k,mat] of traversees){
  if(!f.surfaces.some(r=>r.bounds[0]<x+6&&r.bounds[2]>x-6&&r.bounds[1]<y+6&&r.bounds[3]>y-6))continue
  c.save();c.clip(asphaltPath(f.surfaces),'nonzero')
  c.translate(x,y);c.rotate(a)
  if(mat==='pierre'||mat==='parvis'){
   // Le contraste est celui du matériau en travers de la rue.
   c.fillStyle=mat==='parvis'?'#d9d3c7':'#bebfba'
   c.fillRect(-l/2,-4.2,l,8.4)
   c.fillStyle='#e3ded1'
   for(const i of [-1,1])c.fillRect(i*l/2-.08,-4.2,.16,8.4)
   if(s>3){
    c.fillStyle='rgba(98,97,96,.21)'
    for(let i=1;i<6;i++)c.fillRect((i/6-.5)*l,-4.2,.036,8.4)
    for(let j=-4;j<=4;j++)c.fillRect(-l/2,j*.93,l,.04)
   }
  }else if(mat==='blanc'){
   // Masquer le trait longitudinal provenant de l'ancienne détection.
   c.fillStyle='#9aa8b0';c.fillRect(-l/2-.2,-1.56,l+.4,3.12)
  }
  c.fillStyle=mat==='parvis'?'#a6a6a0':mat==='use'?'rgba(255,251,232,.61)':'#fffcf0'
  for(let i=0;i<n;i++){
   const h=(i-(n-1)/2)*d
   c.fillRect(h*k-l/2,h-.237,l,.474)
  }
  c.restore()
 }
}
