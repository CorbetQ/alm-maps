import {grainLocal} from './enrobe.js'
// A11, entrée/sortie 16, parvis AquaVita. Repère local métrique aligné sur
// la BD ORTHO. Courbes des nez, îlots et potences relevés sur le profil IGN.
export const auDroitDuDepot=new Set([32335123,26531452,767384268,767384269,767384270,767384271,772907702,772907704])
export function pertuis(c,s,portiques=true,textures=false){
 const grain=grainLocal(c,s,textures)
 const asphalte='#63768a',blanc='#fffdf1',rive='#4e6276',gazon='#a6c87d'
 const w=Math.max(.157,.84/s),fort=Math.max(.245,1.04/s)
 c.save()
 c.transform(.902,-.4312,.4312,.902,-932,-2758)
 // Les bretelles rejoignent les profils ordinaires au premier tronçon
 // régulier. Conserver cette transition hors du masque du profil central.
 c.beginPath();c.rect(-233.3,-31,529,50);c.clip()
 c.lineCap='butt';c.lineJoin='round'
 const trait=(path,color,b,dashes=[],phase=0)=>{
  c.strokeStyle=color;c.lineWidth=b;c.setLineDash(dashes);c.lineDashOffset=phase;c.stroke(path)
  if(color===asphalte)grain?.(path,true)
 }
 function axe(x,y,u,v=y){const p=new Path2D();p.moveTo(x,y);p.lineTo(u,v);return p}
 const h=(x,y,u,b,col,dashes,phase)=>trait(axe(x,y,u),col,b,dashes,phase)
 function nord(d){
  const p=new Path2D();p.moveTo(-235,-19.2+d);p.bezierCurveTo(-144,-19.25+d,-76,-18.95+d,-38,-19+d)
  p.bezierCurveTo(25,-19.07+d,76,-21.5+d,127,-24.24+d)
  p.bezierCurveTo(151,-27.1+d,177,-35.1+d,200,-49+d);return p
 }
 function sud(d){
  const p=new Path2D();p.moveTo(-236,.0+d);p.bezierCurveTo(-180,.0+d,-125,.0+d,-78,.15+d);p.bezierCurveTo(-30,.48+d,53,1.95+d,116,3.54+d)
  p.bezierCurveTo(165,5.75+d,204,7.36+d,249,7.51+d)
  p.bezierCurveTo(273,7.75+d,286,12.35+d,300,23.82+d);return p
 }
 // Les deux bretelles ont des chaussées indépendantes dès le musoir.
 h(-237,-8.55,300,32.6,"#a4c481")
 for(const p of [nord(0),sud(0)])trait(p,gazon,10.2)
 for(const p of [nord(0),sud(0)])trait(p,'#c7c7ad',7.45)
 h(-237,-8.56,300,22.2,'#d7d2ba')
 h(-237,-8.56,300,21.6,rive)
 for(const p of [nord(0),sud(0)])trait(p,rive,6.74)
 h(-237,-8.58,300,20.82,asphalte)
 for(const p of [nord(0),sud(0)])trait(p,asphalte,6.12)
 const large=new Path2D('M-235 -19.3 L-35 -19 L103 -24 L103 -15 L-235 -15 Z M-12 -1 L269 -1 L269 7 L160 5.85 L0 1.3 Z')
 c.fillStyle=asphalte;c.fill(large);grain?.(large)
 // Les accotements sont légèrement plus sombres que les voies de circulation.
 trait(nord(-2.39),rive,1.24);trait(sud(2.40),rive,1.26)

 h(-235,-8.61,300,1.51,'#434f5e')
 h(-235,-8.55,300,.76,'#b4bfc1')
 h(-235,-8.66,300,.29,'#e1e3df')
 if(s>1.3)h(-234,-8.62,300,.57,'#6d7980',[.22,3.78])
 h(-235,-9.78,300,w,blanc)
 h(-235,-7.41,300,w,blanc)
 h(-235,-13.53,300,w,blanc,[3,10],.18)
 h(-235,-3.69,300,w,blanc,[3,10],.18)
 trait(nord(-1.85),blanc,w);trait(nord(1.81),blanc,w)
 trait(new Path2D("M107 .035 C143 1.16 196 5.67 264 5.86 Q284 7.6 300 22"),blanc,w);trait(sud(1.82),blanc,w)
 h(-236,-17.28,-33,fort,blanc,[3,3.5])
 h(-33,-17.28,265,w,blanc)
 h(-235,.035,-6,fort,blanc,[39,13],15)
 h(-6,.035,106,fort,blanc,[3,3.5])
 h(106,.035,300,w,blanc)
 // Zébras de divergence et de convergence masqués à la forme du séparateur.
 const chevrons=(path,a,b,y,sens)=>{
  c.save();c.clip(path)
  c.fillStyle='#708194';c.fill(path);grain?.(path)
  const p=new Path2D()
  for(let x=a;x<b;x+=4.35){
   p.moveTo(x-sens*6.7,y-6.7);p.lineTo(x,y);p.lineTo(x-sens*6.7,y+6.7)
  }
  trait(p,blanc,Math.max(.49,1.16/s));c.restore()
  trait(path,blanc,fort)
 }
 chevrons(new Path2D('M-33 -17.28 C19 -17.35 62 -19.0 102 -21.01 L102 -17.28 Z'),-31,109,-19.18,1)
 chevrons(new Path2D('M106 .035 C143 1.16 196 5.67 264 5.86 L264 .035 Z'),107,272,2.97,-1)
 for(const [x,y,t]of [[102,-19.11,1],[264,2.92,-1]]){
  h(x,x>200?2.45:-18.18,x+33,1.06,'#d8d1b3')
  h(x,x>200?2.45:-18.18,x+33,.48,'#778387')
  c.fillStyle='#158273';c.fillRect(x-.65,y-.8,1.3,1.6)
  trait(axe(x-.54,y+.56,x+.54,y-.56),blanc,.35)
 }
 // Ramener les bords vers les sections courantes avant le pont suivant.
 const fin=new Path2D('M265 -19.66 L297 -18.18 L297 -17.9 L265 -19 Z M265 2.54 L297 1.57 L297 1.11 L265 2.25 Z')
 c.fillStyle='#c2c6af';c.fill(fin)
 c.fillStyle=gazon;c.fill(new Path2D('M264 -19.65 L300 -22 L300 -18.1 Z M266 2.57 L300 1.5 L300 4.65 L281 3.84 Z'))
 trait(axe(265,-17.28,299,-17.64),blanc,w)
 // La trémie ouest rejoint les deux lignes pointillées souterraines.
 if(portiques){
  for(const [y,v] of [[-21.42,-27.3],[3.58,8.52]]){
   const p=axe(-245,v,-233,y)
   trait(p,'#55625f',1.25);trait(p,'#e1decb',.72)
  }
  trait(axe(-234,-21.95,-234,4.14),'#435461',1.84)
  trait(axe(-234.55,-22,-234.55,4.16),'#e3dfc5',.68)
 }
 if(portiques&&s>1){
  for(const [x,y,z]of [[51,-23,-9.25],[37,-7.63,5.62]]){
   const p=axe(x,y,x,z)
   c.save();c.translate(2.05,2.35)
   trait(p,'#243b5059',.64);trait(axe(x,y+1,x,z-1),'#243b503d',2.4)
   c.restore()
   for(const v of [y,z]){c.fillStyle='#455667';c.fillRect(x-.44,v-.46,.88,.92)}
   trait(p,'#425364',.68);trait(p,'#e0e6dd',.35)
   trait(axe(x-.35,y+1.5,x-.35,z-1.6),'#254753',.89)
   trait(axe(x-.67,y+1.5,x-.67,z-1.6),'#f4fcf8',.165)
  }
 }
 c.restore()
}
