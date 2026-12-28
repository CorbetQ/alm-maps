// Les talus sont drapés sous la voie et sous les autres objets cartographiés.
// Le bruit des pixels de classification n'introduit plus de bordures de route.
const paths=new WeakMap()
function courbe(r){
 let p=paths.get(r)
 if(p)return p
 const pts=r.xy
 p=new Path2D();p.moveTo(...pts[0])
 for(let i=1;i<pts.length-1;i++){
  const [x,y]=pts[i],[a,b]=pts[i+1],[X,Y]=pts[i-1]
  const u=Math.hypot(x-X,y-Y),v=Math.hypot(a-x,b-y)
  const d=Math.min(u*.36,v*.36,4)
  if(d<.02){p.lineTo(x,y);continue}
  p.lineTo(x+(X-x)*d/u,y+(Y-y)*d/u);p.quadraticCurveTo(x,y,x+(a-x)*d/v,y+(b-y)*d/v)
 }
 p.lineTo(...pts.at(-1));paths.set(r,p)
 return p
}
export function talus(m,c,F){
 talusDuTunnel(m,c)
 if(!F.highways||m.s<.15||m.layers.photo)return
 const rows=F.highways.flat.filter(r=>r.k===8&&r.kind!=='bridge'&&r.kind!=='tunnel'&&r.kind!=='covered'&&!r.rail&&!r.round)
 if(!rows.length)return
 c.save();c.lineJoin='round';c.lineCap='round'
 const n=m.moving?1:6
 // Fondu en marches concentriques. La largeur reste métrique quel que soit le zoom.
 for(let i=n;i>=0;i--){
  c.strokeStyle=i===0?'#abcb89':'#a7c986'
  c.globalAlpha=i===0?.85:i===n?.14:.24
  for(const r of rows){
   c.lineWidth=r.w+2*((r.link?3.2:5.7)+(r.link?1.26:2.08)*i)
   c.stroke(courbe(r))
  }
 }
 c.globalAlpha=1
 if(m.s>.46)for(const r of rows){
  c.strokeStyle='#92b476';c.lineWidth=r.w+3.45;c.stroke(courbe(r))
 }
 c.restore()
}
// Bordures de l'emprise non bâtie délimitées entre le dépôt, le talus sud,
// le parking et le portail ouest d'après la vue géoréférencée du site.
export function talusDuTunnel(m,c){
 if(m.layers.photo||m.s<=.48||Math.abs(m.X+925)>520+m.w/m.s||Math.abs(m.Y+2755)>450+m.h/m.s)return
 c.save()
 c.transform(.902,-.4312,.4312,.902,-932,-2758)
 const bande=new Path2D('M-246 -34 L-229 -59 Q-181 -43 -133 -41 C-56 -38 -3 -48 60 -49 Q92 -49 138 -68 L160 -49 L171 -30 L150 -17 L120 -8 L255 -5 L262 18 L230 18 Q173 20 154 33 Q135 42 110 37 L78 32 Q45 41 23 37 L-27 28 Q-84 30 -110 39 L-165 34 L-196 39 L-222 32 Z')
 const g=c.createLinearGradient(0,-48,0,38)
 for(const [t,col] of [[0,'#a8c989'],[.25,'#b3cf90'],[.59,'#90b875'],[.73,'#96bb72'],[1,'#b4cf8d']])g.addColorStop(t,col)
 c.globalAlpha=.89;c.fillStyle=g;c.fill(bande)
 c.clip(bande)
 c.strokeStyle='#82af66';c.lineWidth=7;c.globalAlpha=.38
 c.stroke(new Path2D('M-232 18 Q-93 22 -12 17 T132 23 L235 18'))
 c.globalAlpha=.65;c.lineWidth=2.2;c.strokeStyle='#cee09a'
 c.stroke(new Path2D('M-215 -28 Q-114 -27 -50 -28 Q52 -28 119 -34'))
 c.restore()
}
