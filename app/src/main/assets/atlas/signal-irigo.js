import {network,routes} from './quais-irigo.js'
const palette={A:'#d82239',B:'#1764b2',C:'#288448'}
const ribbon=['#774a98','#355ec0','#14a5bb','#7dbd48','#efc549','#ef8234','#d93446']
const dark='#1a2e3b',cream='#fffcf0'
const names=Object.fromEntries(network.map(s=>[s.c,s.name]))
function ray(c,x,y,k){
 for(let i=0;i<7;i++){
  c.fillStyle=ribbon[i];c.beginPath()
  const u=x+i*k,h=(3-Math.abs(3-i))*k*.46
  c.moveTo(u,y);c.lineTo(u+1.6*k,y-2.7*k-h)
  c.lineTo(u+2.42*k,y-2.7*k-h);c.lineTo(u+.82*k,y);c.fill()
 }
}
function dot(c,x,y,r,k){c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function text(c,s,x,y,n,col=dark,max=999,align='left'){
 c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;c.font='bold '+n+'px sans-serif'
 c.fillText(s,x,y,max)
}
function tag(c,l,x,y,r){
 dot(c,x,y,r,'#ffffff');dot(c,x,y,r*.89,palette[l]);text(c,l,x,y+.5,r*1.27,cream,r*1.6,'center')
}
export function flag(c,s,w,h){
 c.fillStyle='#192b38';c.fillRect(0,0,w,h)
 c.fillStyle='#354551';c.fillRect(0,0,w,3)
 let x=11
 for(const l of s.lines){tag(c,l,x+22,h*.51,21);x+=47}
 text(c,s.name,(x+w-74)*.5,h*.51,42,cream,w-x-95,'center');ray(c,w-68,h*.76,6.6)
}
export function timetable(c,s,w,h){
 // Nearby stops come from the simulated GTFS trip patterns.
 c.fillStyle='#fffdf3';c.fillRect(0,0,w,h)
 c.fillStyle=dark;c.fillRect(0,0,w,37);text(c,s.name,9,19,17,cream,w-14)
 const halves=s.lines.length,space=w/halves
 for(let i=0;i<halves;i++){
  const l=s.lines[i],a=routes[l],j=a.indexOf(s.c),from=Math.min(a.length-9,Math.max(0,j-4))
  const x=i*space+16
  tag(c,l,x,55,12);text(c,names[a.at(-1)],x+15,55,10,dark,space-38)
  c.fillStyle=palette[l];c.fillRect(x-2,77,4,144)
  for(let k=0;k<9;k++){
   const active=k+from===j,y=77+k*18
   dot(c,x,y,active?6:4,active?dark:palette[l]);dot(c,x,y,active?3:2,cream)
   text(c,names[a[k+from]],x+9,y,active?12:10,active?dark:'#516a74',space-29)
  }
 }
 c.fillStyle='#e2e8de';c.fillRect(6,h-45,w-12,39)
 text(c,'Tramway  •  Irigo',12,h-32,14,dark,w-60)
 text(c,'Schéma de proximité',12,h-16,11,'#40606f',w-66);ray(c,w-46,h-15,4)
}
export function led(c,dirs,w,h){
 c.fillStyle='#14222a';c.fillRect(0,0,w,h)
 dirs.forEach(([l,a],i)=>{
  const y=h*(i+.5)/dirs.length
  tag(c,l,24,y,16);text(c,a,48,y,dirs.length===2?28:32,'#ffcb60',w-61)
 })
 c.fillStyle='#00000027'
 for(let i=1;i<h;i+=4)c.fillRect(0,i,w,1)
}
export function terminal(c,w,h){
 c.fillStyle='#304250';c.fillRect(0,0,w,h);text(c,'Titres de transport',10,20,18,cream,w-22)
 c.fillStyle='#d2ede6';c.fillRect(8,41,w-16,h-49)
 text(c,'Bienvenue',19,65,21)
 ;['Acheter un titre','Recharger ma carte'].forEach((a,i)=>{
  c.fillStyle=i?'#096e71':'#285777';c.fillRect(18,88+39*i,w-36,32);text(c,a,24,105+39*i,14,cream,w-50)
 })
 ray(c,w-54,h-18,4)
}
export function tramT(c,w,h){
 c.fillStyle='#203440';c.fillRect(0,0,w,h);dot(c,w/2,h/2,.424*w,'#faf9ef')
 text(c,'T',w/2,h*.545,h*.89,dark,w*.72,'center')
}
