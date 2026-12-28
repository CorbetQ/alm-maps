// Caméra orientée sur le cap et légèrement décalée vers l'avant pour garder
// la prochaine manœuvre en vue. Les calculs utilisent des mètres locaux.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export function vueGuide(map,point,bearing,guide){
 const [mode,meters]=guide
 const [near,far,start,end]=mode==='CAR'?[2.6,.89,35,245]:mode==='BIKE'?[3.05,1.56,20,110]:[3.85,2.1,12,65]
 const k=clamp((meters-start)/(end-start),0,1)
 const scale=near+(far-near)*k*k*(3-2*k)
 const next=Number.isFinite(bearing)?-bearing*Math.PI/180:map.angle
 const turn=Math.atan2(Math.sin(next-map.angle),Math.cos(next-map.angle))
 const angle=map.angle+(Math.abs(turn)>.044?turn:0)
 const lead=clamp(map.h*.112/(scale*Math.max(.47,map.cp)),0,75)
 const x=point[0]-lead*Math.sin(angle),y=point[1]-lead*Math.cos(angle)
 // Un GPS immobile ne doit pas relancer le rendu du terrain à chaque mesure.
 const move=Math.hypot(map.X-x,map.Y-y)*scale>4 || Math.abs(turn)>.044 || Math.abs(scale-map.s)>.08
 return {x,y,scale,angle,move}
}

export function cible(c,map,point){
 const [x,y]=map.trackScreen(...point)
 if(x< -68||x>map.w+68||y< -68||y>map.h+68)return
 c.save()
 c.translate(x,y)
 c.scale(1,map.cp)
 c.beginPath();c.arc(0,0,24,0,Math.PI*2)
 c.fillStyle='#be3c2a36';c.fill()
 c.lineWidth=7;c.strokeStyle='#fff';c.stroke()
 c.lineWidth=4;c.strokeStyle='#be3c2a';c.stroke()
 c.restore()
}

// Un panneau virtuel au point de manœuvre. Les deux appuis et le
// soubassement suivent la caméra et le niveau du pont le cas échéant.
export function panneau(c,map,line,guide){
 if(!guide || !map.rendered3D || map.pitch<.15)return
 const [mode,d,i,label,action,final]=guide,point=line[i]
 if(!point||i===0||final||d<8||d>(mode==='CAR'?205:85))return
 const [x,y]=map.trackScreen(...point)
 if(x<6||x>map.w-6||y<72||y>map.h-48)return
 const dir=({right:'↱',left:'↰',slight_left:'↖',slight_right:'↗',reverse:'↶',through:'↑'})[action]||'↑'
 const text=dir+'  '+(label.length>22?label.slice(0,21)+'…':label)
 c.save()
 c.font='700 13px Atlas, sans-serif'
 const width=Math.min(map.w-20,Math.ceil(c.measureText(text).width)+22)
 const u=clamp(x,width/2+6,map.w-width/2-6)
 const z=Math.max(24,Math.min(58,5.6*map.s*map.sp))
 const top=map.trackScreen(...point,z/(map.s*map.sp))
 const v=top[1]
 if(v<38){c.restore();return}
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
 c.lineWidth=5;c.strokeStyle='#f8fcff';c.stroke()
 c.lineWidth=2.5;c.strokeStyle='#354f69';c.stroke()
 c.beginPath();c.moveTo(u-width/2,v);c.lineTo(u+width/2,v);c.lineTo(u+width/2-5,v+4);c.lineTo(u-width/2+4,v+4);c.closePath()
 c.fillStyle='#0a2738';c.fill()
 c.fillStyle=mode==='CAR'?'#174b8d':'#00645a';c.fillRect(u-width/2,v-31,width,31)
 c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(u-width/2,v-31,width,31)
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
 c.fillText(text,u,v-15,width-12)
 c.restore()
}
