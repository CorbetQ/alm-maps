import {actualiserSol,appliquerSaison} from './saisons.js'
// Algorithme solaire NOAA simplifié. Temps UTC, longitude positive vers l'est.
// Pas de dépendance à l'heure d'été, ni au service météo.
const rad=Math.PI/180
const unit=x=>Math.max(0,Math.min(x,1))
export function solar(ms,lon,lat){
 const date=new Date(ms),y=date.getUTCFullYear()
 const d=(ms-Date.UTC(y,0,1))/86400000
 const a=2*Math.PI*(d-.5)/((Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/86400000)
 const c=Math.cos,s=Math.sin
 const eq=229.18*(.000075+.001868*c(a)-.032077*s(a)-.014615*c(2*a)-.040849*s(2*a))
 const decl=.006918-.399912*c(a)+.070257*s(a)-.006758*c(2*a)+.000907*s(2*a)-.002697*c(3*a)+.00148*s(3*a)
 const hour=((d%1)*360-180+lon+eq/4)*rad
 return Math.asin(s(lat*rad)*s(decl)+c(lat*rad)*c(decl)*c(hour))/rad
}
export function sky(input,ms=Date.now(),lon=-.555,lat=47.47){
 const [mode,code,rain,wind,clouds]=input
 const sun=solar(ms,lon,lat)
 const night=mode==='night'?1:mode==='day'?0:Math.round(unit((4-sun)/10)*20)/20
 const snow=code>=71&&code<=77||code===85||code===86
 const wet=code>=51
 return {night,overcast:Math.round(unit(clouds/100)*10)/10,fog:code===45||code===48,
  rain:wet?Math.min(1,.22+rain*.34):0,snow,wind:Math.min(1,wind/65)}
}
// Une seule surface d'effets sans impact sur le calcul des reliefs.
// L'animation s'arrête hors écran et lorsque l'accessibilité le demande.
export function atmosphere(m,wgs){
 let config=['auto',0,0,0,0],timer,prev
 const veil=document.createElement('canvas'),walk=document.getElementById('walk')
 veil.id='meteo';veil.ariaHidden='true'
 Object.assign(veil.style,{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'})
 const g=veil.getContext('2d')
 function mount(){
  if(walk.open)document.getElementById('viewport').append(veil)
  else document.getElementById('trams').after(veil)
  veil.style.zIndex=walk.open?'0':'1'
  effects()
 }
 function effects(){
  clearTimeout(timer)
  const v=m.sky
  if(!v||document.hidden||m.layers.photo||m.layers.heights||!v.rain&&!v.fog&&!v.overcast){veil.hidden=true;return}
  veil.hidden=false
  const w=Math.ceil(m.w),h=Math.ceil(m.h)
  if(veil.width!==w||veil.height!==h){veil.width=w;veil.height=h}
  g.clearRect(0,0,w,h)
  if(v.fog||v.overcast>0){
   const f=g.createLinearGradient(0,0,0,h)
   const fog=v.fog?.27:v.overcast*.095
   f.addColorStop(0,'rgba(151,177,200,'+fog+')');f.addColorStop(1,'rgba(50,76,108,'+fog*.61+')')
   g.fillStyle=f;g.fillRect(0,0,w,h)
  }
  if(!v.rain)return
  const animate=!m.reduceMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const time=animate?performance.now()/1000:0
  g.beginPath()
  const n=Math.min(220,Math.floor(w*h/1600*v.rain)+20)
  for(let i=1;i<=n;i++){
   const k=(i*.7883)%1
   const x=(i*873+time*(v.wind*100+16)+13*Math.cos(i+time*.4)+w)%(w+10)-5
   const y=(i*173+time*(v.snow?36:315)*(.63+k))%(h+21)-12
   g.moveTo(x,y)
   if(v.snow)g.arc(x,y,.5+k,0,Math.PI*2)
   else g.lineTo(x-1-v.wind*4,y-5-k*7)
  }
  g.strokeStyle='rgba(233,247,255,.50)';g.stroke()
  if(animate)timer=setTimeout(effects,60)
 }
 function update(){
  const v=sky(config,Date.now(),...wgs([m.X,m.Y]))
  m.sky=v
  appliquerSaison(m,m.modeSaison)
  actualiserSol(m,v)
  document.body.style.setProperty('--nuit',v.night)
  const viewport=document.getElementById('viewport')
  viewport.style.background=v.night>.65?'linear-gradient(#0b1737,#2a416a 32%,#596781 55%,#283e57)':v.night>.2?'linear-gradient(#536b99,#efa57c 39%,#fad1a4 53%,#748698)':''
  if(prev!==v.night){m.redraw();prev=v.night;document.dispatchEvent(new Event("atlas-light"))}
  effects()
 }
 new MutationObserver(mount).observe(walk,{attributes:true,attributeFilter:['open']})
 document.addEventListener('atlas-effects',effects)
 document.addEventListener('visibilitychange',update)
 window.addEventListener('resize',effects)
 setInterval(()=>{if(!document.hidden)update()},60000)
 mount()
 return v=>{config=v;update()}
}
