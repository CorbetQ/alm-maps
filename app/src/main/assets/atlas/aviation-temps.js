// Angers-Avrillé. Relevés sur les clichés IGN, voir versions/controles/Epoques/Aviation.md.
// Coordonnées de travail en pixels de l'ortho PM16, colonne 32661 et ligne 22915.
import {color} from './formes.js'

const pi=Math.PI,rad=pi/180,R=6378137*Math.cos(47.47*rad)
const pas=2*pi*R/16777216,X0=(32661*360/65536-180+.555)*R*rad
const Y0=R*(Math.asinh(Math.tan(47.47*rad))-pi*(1-2*22915/65536))
const gps=(x,y)=>[(32661+x/256)*360/65536-180,
 Math.atan(Math.sinh(pi*(1-2*(22915+y/256)/65536)))/rad]
const blanc=0xe7e6d6,alu=0xa2adb1,mur=0xd2c6aa,bleu=0x456470,fer=0x434d56
const cadre=(w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]

// Les tracés sont peints avant projection du terrain. Une dalle plane de
// 1 200 m enfouirait les seuils ou décollerait du sol au milieu de la piste.
// Les anciens terrains du nord, dans le cadrage de Terra Botanica.
// Décalage de la fenêtre étudiée dans la mosaïque PM16.
function perriere(c,an,zone,trait){
 c.save();c.translate(596,159)
 const chemin='#dfcfaf',haie='#72935b',bois='#6e9152'
 zone('#a7bb74',13,102,24,27,84,12,212,21,266,48,350,165,439,196,
  397,289,381,344,477,354,460,457,284,433,205,395,159,382,174,292,19,182)
 zone('#bccc89',203,294,391,342,385,375,208,355)
 zone('#98af72',207,364,376,380,389,422,278,425,191,388)
 trait(haie,4,270,423,376,425,455,443)
 // La bande boisée au nord de la piste longe l'ancien chemin de fer.
 trait(bois,18,-8,174,177,280,283,322,391,346,460,348)
 trait(chemin,2.4,-8,174,177,280,283,322,391,346,460,348)
 trait(bois,12,31,197,17,115,23,43,35,22,128,12,211,18,292,43)
 if(an<=1965){
  zone('#e1cd8a',22,37,48,28,158,24,128,104,26,102)
  zone('#d7bb76',128,105,163,24,211,23,236,39,192,117)
  zone('#ced78d',199,118,237,42,270,52,239,130)
  zone('#e3d791',168,252,205,129,236,138,206,270)
  zone('#bbce88',241,131,274,58,310,88,355,165,338,184)
  zone('#c6bc77',215,224,334,250,352,199,240,143)
  zone('#dfcf87',300,311,337,267,402,299,388,334)
  trait(haie,4,128,106,210,25)
  trait(haie,3,215,223,333,255,353,194)
  trait(chemin,3,22,104,123,107,237,133,358,196,436,230)
  if(an===1900)trait(haie,8,32,104,59,126,126,115)
 }else{
  trait(haie,5,141,107,207,24)
  trait(haie,6,202,265,215,198,241,133)
  trait('#b5bd77',3,20,105,140,109,245,129,406,206)
  if(an>=1992){
   // Parcours visible sur l'orthophoto de 1992 puis sur celle de 2002.
   const ovale=(x,y,w,d,a,k)=>{
    c.beginPath();c.ellipse(x,y,w,d,a,0,2*pi);c.fillStyle=k;c.fill()
   }
   zone(bois,200,288,393,343,386,375,275,382,291,426,258,425,228,396,176,386)
   trait(bois,14,177,281,165,369,222,405,238,431)
   for(const [x,y,a] of [[74,127,1.08],[117,89,.54],[157,211,.57],[229,262,.39],[315,288,.66],[212,110,1.11]]){
    ovale(x,y,38,12,a,'#8eb866')
    ovale(x+25*Math.cos(a),y+25*Math.sin(a),10,8,a,'#abd36e')
    ovale(x+22*Math.cos(a)-6,y+25*Math.sin(a)+8,4.7,2.5,a,'#f1deb2')
   }
   for(const [x,y,w,d] of [[106,157,12,17],[164,164,10,6],[284,238,13,5]]){
    ovale(x,y,w+2,d+2,.36,haie);ovale(x,y,w,d,.36,'#6eabab')
   }
  }
 }
 c.restore()
}

// Alignements visibles sur les lisières et bordures de parcelles. Les
// essences, hauteurs et distances individuelles sont interprétées.
function arbres(g,an){
 const {z,detail}=g
 if(z.m?.layers?.trees===false)return
 function rangee(x,y,u,v,nombre){
  for(let i=0;i<nombre;i++){
   const h=i/nombre,b=Math.sin(i*3.2+x)
   const X=X0+(596+x+h*(u-x)+b)*pas,Y=Y0+(159+y+h*(v-y)+Math.cos(i+x))*pas
   if(z.aerial?!z.inView(X,Y,7,17):!z.close(X,Y,z.R+8))continue
   const H=z.level(X,Y),r=5.1+b*.92,haut=H+11+b*2
   z.box(X,Y,H-.3,.58,.58,5.3,0x836849)
   const n=detail?7:5,pt=(j,t,k)=>[X+r*t*Math.cos(j*2*pi/n),Y+r*t*Math.sin(j*2*pi/n),k]
   for(let j=0;j<n;j++){
    const a=pt(j,1,H+6),d=pt(j+1,1,H+6)
    const k=(i%2?0x739c54:0x5e934f),q=.9+.15*Math.sin(j*2*pi/n)
    z.tri([X,Y,H+3],d,a,color(k,q*.77))
    z.quad(a,d,pt(j+1,.63,haut-1.6),pt(j,.63,haut-1.6),color(k,q))
    z.tri(pt(j,.63,haut-1.6),pt(j+1,.63,haut-1.6),[X,Y,haut],color(k,q*1.16))
   }
  }
 }
 rangee(-7,170,174,271,31);rangee(174,271,363,336,31)
 rangee(25,176,15,37,22)
 if(an<=1965)rangee(116,108,205,21,17)
 else{
  rangee(141,107,207,24,17)
  rangee(202,265,241,133,18)
  rangee(212,222,326,258,9)
 }
 if(an>=1992){rangee(172,297,224,403,19);rangee(229,318,379,365,23)}
}

export function solAviation(an,c,s){
 if(an<1900||an>2000)return
 // Rejeter le site sans allouer les tracés quand il est hors champ.
 if(c.getTransform){
  const t=c.getTransform(),x=X0+635*pas,y=Y0+583*pas
  const u=t.a*x+t.c*y+t.e,v=t.b*x+t.d*y+t.f,d=Math.hypot(t.a,t.b)*1080
  if(u< -d||v< -d||u>c.canvas.width+d||v>c.canvas.height+d)return
 }
 c.save()
 c.translate(X0,Y0);c.scale(pas,pas)
 const ancien=an<=1965,ferme=an>=1998,beton=ferme?'#a5a294':'#9d9c97',blanc='#fff9de'
 const zone=(k,...pts)=>{
  c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fillStyle=k;c.fill()
 }
 const trait=(k,w,...pts)=>{
  c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.lineWidth=w;c.strokeStyle=k;c.stroke()
 }
 const croix=(x,y,a,l,w)=>{
  c.save();c.translate(x,y);c.rotate(a)
  trait(blanc,w,-l,0,l,0);trait(blanc,w,0,-l,0,l);c.restore()
 }
 perriere(c,an,zone,trait)
 const chemin='#dfcfaf'
 if(an===1900){
  // Champ de manœuvres antérieur aux meetings. Le tracé par le bois de la
  // Perrière est une hypothèse guidée par la feuille d'état-major.
  zone('#a7b879',305,417,380,284,565,347,632,388,765,457,757,541,832,573,873,633,
   852,813,784,901,606,914,530,870,471,833,274,487)
  const chemin=[628,267,660,386,627,507,554,767,504,930]
  trait('#6f8e54',12,...chemin)
  trait('#cfbe8c',5,...chemin)
  c.restore();return
 }
 if(an===1925){
  // IGN 1522-0411, vue 61. La lisière nord, le chemin du hangar et les
  // marques circulaires sont visibles. La limite sud sort du négatif.
  zone('#8caa6c',180,378,320,174,641,357,819,461,855,568,780,844,
    670,906,572,915,461,825,282,497,250,476,223,420)
  zone('#a6b981',249,488,301,399,341,376,383,378,603,505,782,574,
    825,630,781,842,676,904,577,914,461,822,289,514)
  trait('#708d54',8,184,381,321,174,630,352,790,441)
  trait(chemin,3,200,448,222,429,262,408,280,381,321,339,377,374,480,429,596,502,734,534,820,561)
  trait(chemin,4,272,498,300,428,325,402,349,387,380,386,444,424,577,501,646,549)
  trait('#b9be8c',5,280,499,381,678,477,834,548,908)
  trait('#c7ca90',3,623,360,625,399,595,502,557,636,534,699)
  for(const [x,y,rx,ry] of [[401,679,17,18],[507,493,13,12],[789,598,26,19],[538,553,22,32]]){
   c.beginPath();c.ellipse(x,y,rx,ry,.48,0,2*pi)
   c.strokeStyle='#c2c992';c.lineWidth=1.6;c.stroke()
  }
  c.restore();return
 }
 const gazon=ancien?'#b1be84':'#a7b977'
 zone(gazon,238,455,284,425,343,290,389,245,565,347,632,388,765,457,757,541,832,573,873,633,
  ...(ancien?[853,816]:[879,655,1070,788,1036,842,937,840,857,805]),
  784,901,606,914,530,870,471,833,274,487)
 // Emprise de la cour de l'école et du hangar oriental avant les bassins.
 zone(gazon,492,871,551,837,657,882,612,931,546,962,520,960,498,908)
 trait('#d9c8a9',4,479,910,522,890,550,893,579,911)
 // Chemin de desserte et accès à l'école au sud.
 trait(chemin,3,226,464,268,495,473,835,513,893,556,894,609,910,775,901)
 trait(chemin,2,520,900,559,929,598,929)
 if(ancien){
  trait(chemin,3,271,492,337,300,386,246,405,251,631,389,751,449,773,462,762,544,828,567,869,608,865,774,788,894,774,902)
  if(an===1950){
   // La trace oblique de 1949 diverge de l'axe de la piste en dur.
   zone('#bfbd8d',426,340,453,320,797,748,770,772)
   trait('#c8c79c',4,439,337,728,698)
   trait(chemin,2.4,318,562,608,605,870,638)
   trait(chemin,2,442,822,636,387)
   trait(chemin,5,222,449,258,466,281,483)
  }else{
   zone('#c3c28e',347,426,372,403,792,682,772,712)
   zone('#b6bd89',689,740,725,748,837,736,796,760)
   trait('#d4cda2',4,305,486,362,418,711,655)
   trait('#b7c190',27,390,776,824,743)
   zone(beton,231,446,277,415,302,428,331,459,302,495,268,488)
   if(s>.5)for(let i=0;i<7;i++)trait(blanc,1,307+i*2.7,452-i*2.7,311+i*2.7,455-i*2.7)
   trait('#e5dfc2',2,442,821,567,872,556,900)
  }
  c.restore();return
 }
 const a=Math.atan2(375,562)
 trait(chemin,3.8,320,593,338,622,409,661,382,677)
 trait(chemin,4,311,593,358,554,410,580,403,654)
 zone('#bcca8a',368,372,403,317,971,697,948,731)
 zone('#b2c47e',395,458,412,434,891,754,872,779)
 trait(chemin,3,378,665,611,706,793,751)
 trait(chemin,3,467,834,588,793,769,755)
 zone(beton,237,450,270,417,311,432,355,463,331,501,273,496)
 zone(beton,337,493,369,510,388,516,437,546,418,577,320,520)
 zone('#a89e91',311,557,331,539,409,584,388,602,337,588)
 if(!ferme){
  zone('#71767a',334,506,361,515,389,519,432,550,417,573,327,520)
  croix(333,465,0,4,3.1)
  trait('#ebdbb3',.44,333,452,348,462,336,478,320,468,333,452)
  trait('#e5d4aa',.52,384,395,336,428,321,445,321,458,340,478,337,491,373,514,391,519,427,542)
  if(s>.38){
   c.save();c.translate(350,516);c.rotate(a)
   for(let i=0;i<6;i++)trait('#ead694',.35,i*14,0,i*14,12)
   for(let i=0;i<19;i++)trait('#e6dcc3',.35,7+i*2,36,7+i*2,40)
   c.restore()
  }
 }
 // Liaison des hangars avec le seuil 13, puis raquette du seuil opposé.
 const pave=ferme?'#8a8b86':'#646b70'
 trait(pave,7,320,442,376,400,398,396)
 trait('#d2b774',.49,320,442,376,400,398,396)
 c.save();c.translate(389,391);c.rotate(a)
 const fin=Math.hypot(562,375)
 c.fillStyle=pave;c.fillRect(0,-9,fin+48,18)
 c.beginPath();c.moveTo(fin+10,-5);c.lineTo(fin+26,-27);c.bezierCurveTo(fin+33,-38,fin+47,-36,fin+47,-20)
 c.lineTo(fin+47,-7);c.strokeStyle=pave;c.lineWidth=7;c.stroke()
 trait('#c0c3ba',.44,0,-8.6,fin,-8.6);trait('#c0c3ba',.44,0,8.6,fin,8.6)
 for(let i=45;i<fin-35;i+=36)trait('#e1ded1',.58,i,0,i+17,0)
 for(const h of [0,1]){
  c.save()
  if(h){c.translate(fin,0);c.rotate(pi)}
  trait(blanc,.72,0,-10,0,10)
  c.fillStyle=ferme?'#d8d6c6':blanc
  for(const v of [-7,-4.5,-2,2,4.5,7])c.fillRect(3,v-.73,17,1.46)
  c.translate(31,0);c.rotate(pi/2);c.scale(.75,1)
  c.font='bold 14px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(h?'31':'13',0,0)
  c.restore()
 }
 c.restore()
 if(ferme){
  for(const [x,y] of [[461,435],[600,529],[809,670],[520,430],[623,499],[727,569],[483,514],[585,582],[689,651],[793,722],[564,657],[667,726]])
   croix(x,y,a+pi/4,6,1.7)
 }
 c.restore()
}

// Hangars avec voûte segmentaire, nervures et panneaux coulissants.
function hangar(g,w,d,h,bombe,k,face=1){
 const {box,bar,p,socle,detail,z}=g
 socle(cadre(w,d));box(0,0,-2.4,w,d,h+2.4,mur)
 const n=detail===2?16:8
 const toit=(i,v)=>{const a=(i/n-.5)*2;return p(a*w*.51,v,h+bombe*(1-a*a))}
 const a=-d/2-.33,b=-a
 for(let i=0;i<n;i++){
  z.quad(toit(i,a),toit(i,b),toit(i+1,b),toit(i+1,a),color(k,.95+.15*i/n))
  for(const v of [a,b])z.tri(p(0,v,h-.17),toit(i,v),toit(i+1,v),color(k,.88))
 }
 if(!detail)return
 const v=face*(d/2+.18)
 for(let i=0;i<6;i++){
  const u=(i-2.5)*w*.15
  box(u,v,0,w*.148,.29,h-.25,i%2?0x889da2:0x9caeb0)
  box(u,v+face*.16,h*.68,w*.14,.12,.98,bleu)
 }
 box(0,v,h-.37,w,.78,.28,fer)
 if(detail===2){
  for(let i=1;i<n;i++)z.bar(toit(i,a),toit(i,b),.046,alu,4)
  for(const q of [-1,1])for(let i=0;i<5;i++){
   const y=(i-2)*d*.18
   box(q*w/2,y,h*.64,.21,d*.16,1.3,bleu)
   bar([q*w/2,y,0],[q*w/2,y,h],.09,fer,4)
  }
 }
}

function ecole(g,an){
 const {box,socle,detail,nom}=g
 socle(cadre(78,11))
 box(0,0,-2,78,11,11.3,0xb7af97)
 box(0,0,9.3,78.5,11.5,.4,0x93918a)
 box(0,-1.3,0,6,15,12,0xbdb9a4)
 // Les clichés de 2004 montrent les baies ouvertes et les menuiseries dégradées.
 if(!detail)return
 for(let i=-9;i<=9;i++)for(const q of [-1,1]){
  const y=i?q*5.56:q*7.56-1.3
  for(const z of [1.4,5.63]){
   box(i*4,y,z,2.3,.16,3.08,an>=2000?0x30363c:bleu)
   if(detail===2)box(i*4,y+q*.09,z,.13,.16,3.08,mur)
  }
  if(i)box(i*4+1.79,y,.4,.36,.33,8.8,0xcac1ab)
 }
 if(an<2000)nom('AVIATION',0,-9,9.5,pi,5,1.15)
}

function terminal(g){
 const {box,bar,detail,socle,nom}=g
 socle(cadre(46,12))
 box(0,0,-1.6,46,12,6,blanc)
 box(0,0,4.4,47,13,.4,fer)
 box(-13,0,4.8,13,11,2.2,mur)
 box(-13,0,7,10,9,2.8,bleu)
 box(-13,0,9.8,11,10,.5,blanc)
 if(!detail)return
 for(const q of [-1,1]){
  box(0,q*6,1,45,.24,2.9,bleu)
  for(let i=-10;i<=10;i++)box(i*2.1,q*6.14,0,.16,.29,4.4,blanc)
  for(let i=-2;i<=2;i++)box(-13+i*2.15,q*4.5,7,.16,.16,2.8,alu)
 }
 box(0,7.2,3.1,19,3,.32,blanc)
 bar([-13,0,10],[-13,0,14.4],.086,fer,5)
 nom('ANGERS',0,8.8,3.28,0,10,1.24)
}

// Appareils statiques. Les silhouettes du parc ne constituent pas une
// identification d’un type, d’une immatriculation ou d’une compagnie.
function avion(g,d){
 const {box,bar,detail}=g,t=d/11
 bar([-4.5*t,0,1.6*t],[3.6*t,0,1.6*t],.63*t,blanc,8)
 box(0,0,1.65*t,1.57*t,11*t,.18*t,blanc)
 box(-4*t,0,1.8*t,1.1*t,3.8*t,.15*t,alu)
 box(-4*t,0,2.46*t,1.48*t,.19*t,1.55*t,0xac4937)
 box(1.43*t,0,2*t,1.95*t,1*t,.33*t,bleu)
 if(!detail)return
 for(const q of [-1,1]){
  bar([0,q*.9*t,.25*t],[0,q*.53*t,1.45*t],.114*t,fer,4)
  box(0,q*.9*t,0,.47*t,.28*t,.51*t,fer)
  box(-.12*t,q*5.25*t,1.66*t,1.7*t,.49*t,.21*t,0xb04e40)
  if(d>20)bar([-.7*t,q*2.5*t,1.55*t],[1.33*t,q*2.5*t,1.55*t],.5*t,alu,7)
 }
 bar([2.56*t,0,.19*t],[2.56*t,0,1.6*t],.13*t,fer,4)
}

export function aviation(plan){
 const sites=[{id:'avrille-perriere',xy:plan(gps(795,365)),a:0,r:545,debut:1900,fin:2005,empreintes:[],dessiner:arbres}]
 const site=(id,x,y,a,w,d,debut,fin,dessiner)=>{
  sites.push({id:'avrille-'+id,xy:plan(gps(x,y)),a,r:Math.hypot(w,d)*.5+5,debut,fin,
   empreintes:w?[[0,0,w,d]]:[],dessiner})
 }
 site('ecole',512,933,62,78,11,1939,2005,ecole)
 site('hangar-sud',556,922,-26,49,39,1939,2005,g=>hangar(g,49,39,9,5.3,0x9e7052,-1))
 site('club',266,437,35,23,36,1914,1998,g=>hangar(g,23,36,5.6,2.4,0xbac0bc))
 site('hangar-nord',289,439,24,32,34,1949,1998,g=>hangar(g,32,34,6.6,3.7,alu))
 site('atelier',277,464,26,13,21,1969,1998,g=>hangar(g,13,21,4,1.5,0xa8a998))
 site('aerogare',378,553,33,46,12,1969,1998,terminal)
 site('annexe',329,521,33,18,14,1969,1998,g=>hangar(g,18,14,4,1,alu))
 site('abri',396,630,-6,20,82,1969,2005,g=>hangar(g,20,82,5.1,2.2,blanc))
 for(const [i,[x,y,a,d]] of [[320,553,105,32],[355,522,74,11],[365,528,74,11],[375,534,74,11],[410,552,65,10],[315,446,117,10]].entries())
  site('avion-'+i,x,y,a,0,d,1969,1998,g=>avion(g,d))
 return sites
}
