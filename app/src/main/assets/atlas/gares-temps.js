// Le repère métrique est celui d'axes-temps.js. Les références kilométriques
// localisent une station sur une ligne, pas la façade ou le côté du quai.
import * as axes from './axes-temps.js'
import {color} from './formes.js'

const sncf='https://ressources.data.sncf.com/explore/dataset/liste-des-gares/'
const petit='https://umap.openstreetmap.fr/fr/map/reseau-du-petit-anjou_479412'
const photo=(n)=>'https://data.geopf.fr/telechargement/download/pva/1522-0401/IGNF_PVA_1-0__1923-08-21__C1522-0401_1923_NP11_'+n+'.tif'
const ligne=id=>'https://fr.wikipedia.org/wiki/'+id
const ign='https://remonterletemps.ign.fr/'
const fleche=ligne('Ligne_d%27Angers-Saint-Laud_'+encodeURIComponent('à_La_Flèche'))
const segre=ligne('Ligne_de_Segr%C3%A9_%C3%A0_Angers-Saint-Serge')
const rfn=ligne('Ligne_du_Mans_%C3%A0_Angers-Ma%C3%AEtre-%C3%89cole')
const R=6378137*Math.cos(47.47*Math.PI/180),U=Math.PI/180,Y=Math.asinh(Math.tan(47.47*U))
const coord=([x,y])=>[x/R/U-.555,Math.atan(Math.sinh(Y-y/R))/U]
// Les deux gares monumentales sont construites dans patrimoine-temps.js.
// Les haltes mal documentées reçoivent uniquement un quai et un panneau.
const sites=[
 ['laud','Angers-Saint-Laud',null,-131,611,0,'grande',photo('0021'),'Le bâtiment en U précède les destructions de 1944. Le Petit Anjou rejoint les abords de la gare.'],
 ['serge','Angers-Saint-Serge',null,325,-784,0,'grande',photo('0013'),'Terminus en impasse au nord du boulevard Ayrault. Le bâtiment voyageurs disparaît en 1944.'],
 ['maitre','Angers-Maître-École','lm',1688,347,1,'gare',photo('0008'),'Bifurcation des voies du Mans et de Tours. Le vaste faisceau marchandises est simplifié.'],
 ['ecouflant','Écouflant','lm',2662,-3748,1,'gare',sncf,'Station de la ligne du Mans ouverte en 1863.'],
 ['sylvain','Saint-Sylvain – Briollay','lm',5037,-8309,-1,'gare',rfn,'Station de la ligne du Mans, au nord d’Écouflant.'],
 ['briollay','Le Vieux-Briollay','lm',5429,-11567,1,'halte',ligne('Gare_du_Vieux-Briollay'),'Station ouverte le 7 décembre 1863. L’équipement de 1925 reste incertain.'],
 ['trelaze','Trélazé · grande ligne','std',6108,1782,-1,'gare',ligne('Gare_de_Tr%C3%A9laz%C3%A9'),'Gare ouverte en 1849 au PK 336,537, à 418 m de l’arrêt de 2018. Transbordement des ardoises.'],
 ['bohalle','La Bohalle','std',11592,3953,-1,'gare',sncf,'Grande ligne de Tours en rive droite de la Loire.'],
 ['mathurin','Saint-Mathurin','std',17828,6429,1,'gare',sncf,'Desservie par les trains de la ligne de Tours.'],
 ['pointe','La Pointe – Bouchemaine','std',-4712,5878,-1,'gare',sncf,'Station de la grande ligne en aval du franchissement de la Maine.'],
 ['savennieres','Savennières – Béhuard','std',-7492,9842,1,'gare',sncf,'Station de la ligne de Nantes au pied du bourg de Savennières.'],
 ['avrille','Avrillé','seg',-2330,-4200,-1,'gare',segre,'Ancienne gare de la ligne de Segré, avant la coupure de 1944.'],
 ['montreuil','Montreuil-Belfroy','seg',-4705,-6171,-1,'gare',sncf,'La voie se prolonge vers La Membrolle et Segré. Après la guerre, le fret est limité à Montreuil.'],
 ['membrolle','La Membrolle','ouest',-9570,-9820,-1,'gare',segre,'Au sud du bourg, sur le couloir vers Segré du SCAN 50 historique.'],
 ['pyramide','La Pyramide','loudun',3898,3171,1,'gare',sncf,'Gare de la ligne de Loudun, au nord de l’Authion.'],
 ['ponts','Les Ponts-de-Cé','loudun',3675,5110,1,'halte',ign,'Secteur de l’ancienne ligne de Loudun en amont des ouvrages sur la Loire. Position à confirmer.'],
 ['barthelemy','Saint-Barthélemy','fleche',4320,-135,-1,'gare',fleche,'Ligne de La Flèche. Position approchée à partir du point kilométrique 4,126.'],
 ['plessis','Le Plessis-Grammoire','fleche',8290,-4170,1,'gare',fleche,'Ligne de La Flèche. Position approchée, au point kilométrique 10,517.'],
 ['villeveque','Villevêque – Corzé','fleche',11399,-9270,-1,'halte',fleche,'Dernier secteur représenté avant la limite orientale. Implantation du quai incertaine.'],
 ['anjou','Angers · Petit Anjou',null,-135,560,0,'repere',petit,'Desserte métrique près de Saint-Laud. Les installations exactes de correspondance restent à identifier.'],
 ['noyers','Angers-Noyers','noyant',1170,445,1,'halte',petit,'Halte de la branche de Noyant. Position indicative.'],
 ['leonard','Saint-Léonard','noyant',2640,1015,1,'halte',petit,'La voie métrique s’écarte des voies principales.'],
 ['malacquais','Malacquais','noyant',5096,3022,1,'halte',petit,'Desserte ouvrière du bassin ardoisier, position indicative.'],
 ['trelaze-pa','Trélazé · Petit Anjou','noyant',6730,3230,1,'halte',petit,'Couloir métrique avant la poursuite vers Brain. Arrêt et correspondance à confirmer.'],
 ['brain','Brain-sur-l’Authion','noyant',10793,1821,-1,'halte',petit,'Arrêt estimé sur le tracé de l’ancienne route.'],
 ['andard','Andard','noyant',11830,1298,-1,'halte',petit,'Arrêt estimé sur la branche en direction de Baugé.'],
 ['rezeau','Rézeau','noyant',13450,142,-1,'halte',petit,'Halte approchée sur le tracé ancien.'],
 ['corne','Corné','noyant',14750,-483,-1,'halte',petit,'Halte approchée au nord du bourg, sur la branche vers Baugé.'],
 ['croix','La Croix-Verte','pruniers',-2010,3086,1,'halte',petit,'Le Petit Anjou s’écarte ici de la ligne de Nantes.'],
 ['pruniers-pa','Pruniers','pruniers',-3780,2671,1,'petite',petit,'Station à l’ouest du pont métallique, dans la courbe.'],
 ['roche','La Roche – Saint-Jean','pruniers',-7720,1575,1,'jonction',petit,'Bifurcation vers Candé et vers Beaupréau. La liaison avec le réseau du sud ouvre en 1910.'],
 ['leger','Saint-Léger – Saint-Lambert','cande',-10711,149,-1,'petite',petit,'Desserte des bourgs au nord de Saint-Léger, implantation approchée.'],
 ['gourmaillon','Gourmaillon – Saint-Clément','cande',-12640,-669,1,'halte',petit,'Halte approchée de la ligne de Candé.'],
 ['martin','Saint-Martin-du-Fouilloux','beaupreau',-10789,4177,-1,'petite',petit,'Branche vers La Possonnière. Localisation approchée au droit du chemin d’accès.']
]
function station([id,nom,ligne,x,y,cote,forme,source,precision]){
 let a=0
 if(ligne){
  let min=Infinity
  const p=axes[ligne],u=x,v=y
  for(let i=1;i<p.length;i++){
   const [X,Y]=p[i-1],dx=p[i][0]-X,dy=p[i][1]-Y
   const t=Math.max(0,Math.min(1,((u-X)*dx+(v-Y)*dy)/(dx*dx+dy*dy)))
   const q=X+dx*t,r=Y+dy*t,d=(u-q)**2+(v-r)**2
   if(d<min){min=d;x=q;y=r;a=Math.atan2(dy,dx)+(cote<0?Math.PI:0)}
  }
 }
 const c=Math.cos(a),s=Math.sin(a),metrique=source===petit
 const halte=forme==='halte',grande=!ligne
 const w=halte?0:forme==='gare'?18:forme==='jonction'?15:10
 // Le PK du fichier SNCF est parfois porté par une voie latérale.
 // Écart à l'axe de référence jusqu'au bord du quai le plus proche,
 // recalé sur les voies réellement tracées dans les tuiles.
 const offsets={maitre:3.35,ecouflant:7.6,sylvain:2.5,briollay:11.2,trelaze:6.4,
  bohalle:6.8,mathurin:3.8,pointe:5.7,savennieres:4.4}
 const ecart=offsets[id]??(metrique?2.1:2.55)
 const pos=(u,v)=>[x+c*u-s*v,y+s*u+c*v]
 const centre=coord(pos(0,grande?0:ecart+(halte?1.4:7)))
 const fiche={id:'gare-'+id,nom,an:1925,type:'gare',statut:'voyageurs',centre,source,
  precision:precision+(grande?'':halte?' Quai indicatif.':' Bâtiment interprété.')}
 return {x,y,c,s,a,w,halte,grande,ecart,forme,pos,metrique,fiche}
}
const liste=sites.map(station)
export function garesTemps(an){return an===1925?liste.map(v=>v.fiche):[]}
const inactif={remplace:()=>false,clairiere:()=>false,sol(){},construire(){}}
export function installationsTemps(an,visible){
 if(an!==1925)return inactif
 const lieux=liste.filter(p=>!p.grande)
 const cellules=new Map()
 for(const p of lieux){
  for(let i=(p.x-55)>>7;i<=(p.x+55)>>7;i++)for(let j=(p.y-55)>>7;j<=(p.y+55)>>7;j++){
   const cle=i*65536+j
   if(!cellules.has(cle))cellules.set(cle,[])
   cellules.get(cle).push(p)
  }
 }
 const dedans=(x,y,marge)=>{
  const cellule=cellules.get((x>>7)*65536+(y>>7))
  return !!cellule&&cellule.some(p=>{
   const dx=x-p.x,dy=y-p.y,u=Math.abs(dx*p.c+dy*p.s),v=dy*p.c-dx*p.s-p.ecart
   return u<(marge? p.halte?11:35:p.halte?10:p.w/2+(p.metrique?1:6.5))&&v>-.3&&v<(p.halte?2.3:12)
  })
 }
 return {
  remplace:f=>dedans(f.X,f.Y,false),
  clairiere:(x,y)=>dedans(x,y,true),
  sol(c,s){
   if(s<.3||!c.fillRect)return
   for(const p of lieux){
    c.save();c.translate(p.x,p.y);c.rotate(p.a)
    c.fillStyle='#d5c3a9';c.fillRect(p.halte?-10:p.metrique?-21.5:-33,p.ecart,p.halte?20:p.metrique?43:66,p.halte?2:3)
    if(!p.halte){c.fillStyle='#5e6574';c.fillRect(-p.w/2,p.ecart+3,p.w,8)}
    c.restore()
   }
  },
  construire(z,detail){
   for(const p of lieux)if(visible(z,p.x,p.y,p.halte?14:40))batiment(z,p,detail)
  }
 }
}
function batiment(z,p,detail){
 const {x,y,a,w,halte,metrique,pos,ecart}=p
 const sol=(u,v)=>z.z?z.z(u,v):z.level(u,v)
 const niveau=sol(x,y),H=niveau+.45
 const point=(u,v,h)=>[...pos(u,ecart+v),H+h]
 const bloc=(u,v,h,L,D,T,k)=>z.box(...point(u,v,h),L,D,T,k,a)
 const pierre=0xe7d9bb,brique=0xad684b,bois=0x6a4830,fer=0x354854,verre=0x25445b
 const l=halte?20:metrique?43:66,d=halte?2:3
 for(let i=0,m=Math.ceil(l/7);i<m;i++){
  const u=l*((i+.5)/m-.5),b=Math.min(-.5,sol(...pos(u,ecart+d/2))-H-.14)
  bloc(u,d/2,b,l/m+.012,d,-b,0xc0ad8e)
  bloc(u,.16,0,l/m+.012,.32,.06,pierre)
 }
 for(const v of [-1,1]){
  const u=v*l*.38
  bloc(u,d-.28,0,.1,.1,2.4,fer)
  bloc(u,d-.28,1.96,2.25,.13,.55,fer)
  if(detail){
   bloc(u,d-.35,2.02,2.06,.025,.42,pierre)
   for(let j=0;j<4;j++)bloc(u-.64+j*.36,d-.37,2.15,.22,.025,.12,fer)
  }
 }
 if(halte)return
 // Un étage sous deux pans d'ardoise, un soubassement et des baies
 // symétriques. Les stations du réseau métrique ont un corps plus court.
 const h=metrique?5.9:7.3,r=metrique?1.95:2.8
 function corps(u,L,Haut,R,annexe){
  const A=u-L/2,B=u+L/2
  bloc(u,7,-.82,L,8,Haut+.82,pierre)
  bloc(u,7,-.55,L+.27,8.24,.98,0xb6a892)
  bloc(u,7,Haut-.28,L+.34,8.32,.28,brique)
  for(const [x,s] of [[A,-1],[B,1]]){
   z.tri(point(x,3,Haut),point(x,11,Haut),point(x,7,Haut+R),color(pierre))
   if(!annexe)bloc(x+s*.04,7,Haut+.2,.08,.72,.74,verre)
  }
  for(const v of [2.6,11.4])z.quad(point(A-.37,v,Haut-.15),point(B+.37,v,Haut-.15),
   point(B+.37,7,Haut+R+.05),point(A-.37,7,Haut+R+.05),color(v<7?0x4c5a73:0x394659))
  bloc(u,7,Haut+R+.04,L+.85,.19,.15,0x444953)
  if(!annexe)for(const sens of [-1,1]){
   const j=u+sens*L*.32
   bloc(j,7.36,Haut+R-.61,.78,.85,1.65,brique)
   bloc(j,7.36,Haut+R+1.04,.93,.97,.2,pierre)
  }
  if(!detail)return
  const n=annexe?2:L>14?5:3
  for(const s of [-1,1]){
   const f=7+s*4
   for(const t of [-1,1])bloc(u+t*(L/2-.23),f,0,.44,.17,Haut,brique)
   for(let j=0;j<n;j++){
    const i=A+L*(j+.5)/n
    const porte=annexe||j===(n-1)/2
    const baie=(b,h,w)=>{
     bloc(i,f+s*.056,b-.12,w+.35,.15,h+.33,brique)
     bloc(i,f+s*.16,b,w,.095,h,porte&&b===0?bois:verre)
     bloc(i,f+s*.22,b+h*.68,w,.05,.074,pierre)
     bloc(i,f+s*.22,b,.095,.051,h,pierre)
    }
    baie(porte?0:.78,porte?2.54:1.75,annexe?1.9:1.24)
    if(!annexe)baie(Haut-2.67,1.84,1.12)
   }
  }
 }
 corps(0,w,h,r,false)
 if(!metrique)for(const s of [-1,1])corps(s*(w/2+3.1),6.2,3.8,1.32,true)
 if(p.forme==='jonction')corps(13.4,11.8,4,1.7,true)
 // Marquise sur consoles sur le quai. Les portées sont restituées.
 bloc(0,1.74,2.96,w-.4,2.82,.15,fer)
 if(detail)for(let i=-1;i<=1;i++){
  const u=i*(w/2-.86)
  z.bar(point(u,2.97,2.43),point(u,.62,3.02),.075,fer)
  bloc(u,.65,.02,.13,.13,2.95,fer)
 }
}
