import {grainLocal} from './enrobe.js'
// A11 × D323, sortie de Beaucouzé. Calage en mètres dans le repère local,
// d'après BD ORTHO® IGN, licence ouverte 2.0. Les contrôles gardent le tracé brut.
export const auNordEst=new Set([530797222,772907698,142270789])
export function bretelle(c,s,textures=false){
 const grain=grainLocal(c,s,textures)
const abord=new Path2D('M -72 10.8 C -59 13 -46.6 21.3 -39.1 36.2 L -37.5 40')
const tourne=new Path2D('M -53 19 Q -48 22.8 -42.1 31.2')
const emb=new Path2D('M 87.3 14.35 C 68 13 40 13 26 13.35 C 6 13.8 -17 15.1 -34.6 3.14 Q -53 -8 -57.85 -31.3 L -61.9 -30 Q -56 -5 -36.7 6.8 Q -28 12.7 -16 15.8 Q -13 17.4 -16 19 L -46.8 21.45 Q -51 21.2 -54 18.3 L -42.7 32.8 Q -42.6 28.9 -38.5 28.3 C 2 25.9 41 23.8 87.3 23.5 Z')
const axe=new Path2D('M 87.3 20.45 C 46 20.15 2 22.05 -43 25')
const seuil=new Path2D('M -45 21.1 L -38.9 28.2')
const rive=new Path2D('M -57.92 -30.4 Q -53 -8 -34.7 3.5 C -17 15.45 6 14.15 26 13.7 C 40 13.35 68 13.35 87.3 14.7 M 87.3 23.15 C 41 23.45 2 25.55 -38.5 27.95')
const ilot=new Path2D('M -34.8 7.5 Q -25 13.1 -15 15.82 Q -5 18.05 17 17.1 C 1 18.5 -27 20.5 -42 21.3')
const acces=new Path2D('M 17 17.1 Q 46 16.65 87.3 17.15')
const nez=new Path2D('M -14.1 16.33 L -12.35 17.8 L -13.9 19.35 M -9.9 16.95 L -8.3 17.84 L -9.85 19.03 M -5.7 17.32 L -4.25 17.85 L -5.7 18.73 M -1.5 17.48 L -.38 17.9 L -1.5 18.42')
 c.save();c.translate(-5033,-2741)
 c.lineJoin='round';c.lineCap='butt'
 const trait=(p,w,col,d=[])=>{c.setLineDash(d);c.lineWidth=w;c.strokeStyle=col;c.stroke(p)}
 const enrobe='#63768a',blanc='#fffdf2',l=Math.max(.15,.83/s)
 c.fillStyle=enrobe;c.fill(emb);grain?.(emb)
 trait(abord,7.13,'#72879a');grain?.(abord,true)
 trait(tourne,6.6,'#72879a');grain?.(tourne,true)
 trait(abord,l,blanc,[1.6,3])
 trait(rive,l,blanc);trait(ilot,l,blanc);trait(nez,.5,blanc)
 trait(axe,l,blanc,[3,10]);trait(acces,l*1.35,blanc,[3,3])
 trait(seuil,.52,blanc,[.5,.5])
 c.restore()
}

// A87 à Mûrs-Erigné. Le tireté de la voie d'insertion précède de plus de
// 70 m le nœud routable. Les quatre axes restent inchangés pour le GPS.
// Unités du relevé de contrôle de 360 m sur 760 colonnes, origine au centre.
export const auLayon=new Set([25155057,146327466,1422888935,120248675])
export function voieInsertion(c,s,textures=false){
 const grain=grainLocal(c,s,textures)
 c.save();c.translate(1722.62,8292.65);c.scale(360/760,360/760);c.translate(-380,-141)
 c.lineJoin='round';c.lineCap='butt';c.lineDashOffset=0
 const f=(v,w,col,d=[])=>{c.setLineDash(d);c.strokeStyle=col;c.lineWidth=w;const p=new Path2D(v);c.stroke(p);if(col===sol)grain?.(p,true)}
 const blanc='#fffdf2',sol='#63768a',l=Math.max(.35,1.8/s)
 const sud='M 124 223 C 307 172 489 139 706 119'
 const axe='M 119 202 C 306 151 489 116 706 98'
 const voie='M 369 134 C 473 113 563 103 615 84 Q 654 70 682 45'
 f(axe,22.7,sol);f(sud,20.55,sol);f(voie,9.55,sol)
 c.fillStyle=sol
 const fond=new Path2D('M 122 187 C 310 136 497 100 588 88 L 628 96 L 572 133 C 410 150 280 172 126 222 Z')
 c.fill(fond);grain?.(fond)
 const sep='M 123 213 Q 398 136 706 108'
 f(sep,2.1,'#455968');f(sep,.62,'#ced4c6')
 f('M 119 188 C 331 130 477 111 562 96 Q 639 83 680 42',l,blanc)
 f('M 122 210 Q 395 133 706 105',l,blanc)
 f('M 124 216 Q 398 139 706 111',l,blanc)
 f('M 120 195 Q 320 140 556 104',l*1.14,blanc,[6.33,6.33])
 f('M 121 203 Q 395 126 706 98',l,blanc,[6.33,21.11])
 f('M 124 223 Q 399 146 707 118',l,blanc,[6.33,21.11])
 f('M 127 230 Q 398 153 708 125',l*1.34,blanc,[82.33,27.45])
 f('M 556 104 Q 638 94 706 90 M 556 104 Q 651 87 685 48',l*1.2,blanc)
 f('M 572 101 L 575 101.9 L 572.4 102.2 M 580 99.4 L 583.6 100.5 L 580.4 101.5 M 589 97.4 L 593.5 98.8 L 590 100.4 M 598 95 L 603 97 L 599 99.3 M 607 92.4 L 613 94.8 L 608 98.1 M 617 89.2 L 624 92 L 618 97.1',1.25,blanc)
 c.restore()
}

// A11 à Verrières-en-Anjou. La route de Saint-Sylvain passe au-dessus.
// La zone hachurée et la file d'insertion appartiennent au niveau inférieur.
export function saintSylvain(c,s,textures=false){
 const grain=grainLocal(c,s,textures)
 c.save();c.translate(8152.17,-4365.85);c.scale(756/5.75/550,756/5.75/550);c.translate(-275,-177.5)
 c.lineJoin='round';c.lineCap='butt';c.lineDashOffset=0
 const f=(v,w,col,d=[])=>{c.setLineDash(d);c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D(v))}
 const blanc='#fffdf2',l=Math.max(.7,3.55/s)
 const sud='M 134 294 Q 309 163 498 -21'
 const fond=new Path2D('M 123 280 Q 304 138 481 -44 L 526 2 Q 386 142 246 245 Q 192 286 158 324 Z')
 c.fillStyle='#63768a';c.fill(fond);grain?.(fond)
 f('M 123 280 Q 306 132 481 -44',2.45,'#495f72')
 f('M 125 283 Q 308 135 483 -41',l,blanc)
 f(sud,l,blanc,[12.55,41.83])
 f('M 147 308 Q 238 237 266 205',l*1.52,blanc)
 f('M 143 305 Q 221 248 251 219 L 147 311 Z',l*1.2,blanc)
 f('M 152 300 L 158 302 M 162 292 L 168 294 M 172 285 L 178 286 M 182 277 L 187 278 M 192 270 L 197 271',1.8,blanc)
 f('M 266 205 Q 382 110 510 -8',1.5*l,blanc,[12.55,12.55])
 f('M 170 312 Q 339 172 524 5',1.32*l,blanc,[163,54.4])
 c.restore()
}
