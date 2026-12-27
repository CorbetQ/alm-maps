import {wgs} from './atlas.js'
const $=q=>document.querySelector(q)
const go=el=>el?.focus({preventScroll:true})
export function initialLight(){
 const mode=new URL(window.location.href).searchParams.get('mode')
 if(mode==='leger'||mode==='complet')return mode==='leger'
 try{const x=localStorage.getItem('angers-mode');if(x)return x==='leger'}catch{}
 const device=window.navigator||{}
 return !!(device.connection?.saveData||['slow-2g','2g'].includes(device.connection?.effectiveType)||device.deviceMemory<=2||matchMedia('(prefers-reduced-data: reduce)').matches)
}
export function navSetup(map,{closePop,inspect,showDialog,notice,esc,fmt,icon}){
 const nav=$('#movement'),btn=$('#navigator'),canvas=$('#canvas'),modal=$('#modal'),panel=$('#panel')
 const compact=()=>matchMedia('(max-width:1020px)').matches
 const target=()=>{panel.classList.remove('expanded');go(canvas)}
 const enable=()=>{if(!map.layers.buildings||map.s<.205){
  map.layers.buildings=true;map.change({scale:Math.max(map.s,1.3)})
  notice('Zoom sur les bâtiments. Réessayez une fois la carte chargée.')
  return false
 }return true}
 const near=()=>{
  closePop();inspect(null);if(!enable())return target()
  const items=map.objs.map(f=>[Math.hypot(f.X-map.X,f.Y-map.Y),f]).sort((a,b)=>a[0]-b[0]).slice(0,12)
  const directions=['est','sud-est','sud','sud-ouest','ouest','nord-ouest','nord','nord-est']
  const content=items.map(([distance,f],i)=>{
    const dir=directions[(8+Math.round(4*Math.atan2(f.Y-map.Y,f.X-map.X)/Math.PI))%8]
    const title=f.p.n&&f.p.n!=='Indifférenciée'?f.p.n:(f.p.u||'Bâtiment')
    return `<button data-choose="${i}"><span><strong>${esc(title)} · ${fmt(Math.round(distance))} m au ${dir}</strong><small>Hauteur ${fmt(f.p.h)} m${f.p.estim?' estimée':''} · Emprise ${fmt(f.p.m2)} m² · n° ${esc(f.id)}</small></span></button>`.replace('au est','à l’est').replace('au ouest','à l’ouest')
  }).join('')
  target()
  showDialog(`<h2>Bâtiments proches</h2>${items.length?'<p>Distance à vol d’oiseau entre le viseur et le centre de chaque bâtiment. Les directions suivent le nord géographique.</p>':'<p>Aucun bâtiment chargé dans cette vue. Rapprochez-vous d’une rue ou attendez la fin du chargement.</p>'}<div class="nav-choices">${content}</div>`)
  modal.querySelectorAll('[data-choose]').forEach(b=>b.onclick=()=>{
   modal.close();inspect(items[Number(b.dataset.choose)][1]);go($('#building'))
  })
 }
 map.inspectCenter=()=>{
  closePop();target()
  if(!enable())return
  inspect(null)
  map.hit(map.w/2,map.h/2,true)
  if(!$('#building').hidden)go($('#building'))
  else near()
 }
 btn.onclick=()=>{
  const opened=!nav.hidden
  closePop()
  if(opened){go(btn);return}
  nav.hidden=false;btn.setAttribute('aria-expanded','true')
  go(nav.querySelector('[data-pan]'))
 }
 nav.querySelector('.exit').onclick=()=>closePop(true)
 nav.querySelectorAll('[data-pan]').forEach(b=>b.onclick=()=>map.pan(...b.dataset.pan.split(',').map(Number),$('#fine-pan').checked))
 nav.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
  if(b.dataset.go==='locate'){closePop();target()}
  $('#'+b.dataset.go).click()
 })
 nav.querySelectorAll('[data-center]').forEach(b=>b.onclick=map.inspectCenter)
 $('#neighbors').onclick=near
 $('#shortcuts').onclick=()=>showDialog('<h2>Explorer au clavier</h2><p>Sur la carte, utilisez les flèches pour vous déplacer. Maintenez Maj pour un pas plus court. Les touches + et − changent le zoom. Q et D font tourner la vue.</p><p>Appuyez sur Entrée ou Espace pour inspecter le centre. Si le centre est libre, la liste des bâtiments proches s’ouvre.</p><p>Alt et / placent le curseur dans la recherche. Échap ferme le volet actif.</p>')
 $('#compact-tools').onclick=()=>{
  const choices=[['facades','building-2','Façades en 3D'],['relief','mountain','Altitude du terrain'],['water','waves','Niveau de la Maine'],['neighbors','box','Bâtiments proches'],['fit','scan','Toute la métropole'],['locate','locate-fixed','Me localiser'],['layers','layers','Couches et démarrage léger']]
  showDialog(`<h2>Explorer la carte</h2><div class="nav-choices">${choices.map(([id,i,label])=>`<button data-explore="${id}">${icon(i)}${label}</button>`).join('')}</div>`)
  modal.querySelectorAll('[data-explore]').forEach(b=>b.onclick=()=>{modal.close();$('#'+b.dataset.explore).click()})
 }
 document.querySelectorAll('#skips a').forEach(a=>a.onclick=e=>{
  e.preventDefault();document.body.classList.remove('collapsed')
  if(a.hash==='#query'){map.transit?.close();if($('#detail').hidden===false)$('#back').click();go($('#query'))}
  else {target();if(a.hash==='#navigator')go(btn)}
 })
 let last='',timer
 map.announce=()=>{
  if(map.moving||!(document.activeElement===canvas||nav.contains(document.activeElement)))return
  const [lon,lat]=wgs([map.X,map.Y]),city=map.at(map.X,map.Y)
  const step=map.model.getStep(map.X,map.Y)
  const desc=`${city?.name||'Métropole'} · ${fmt(Math.round((map.angle*180/Math.PI%360+360)%360))} degrés · largeur ${fmt(Math.round(map.w/map.s))} m · ${lat.toFixed(5)} nord, ${Math.abs(lon).toFixed(5)} ouest${step?' · altitude '+fmt(map.model.get(map.X,map.Y))+' m':''}`
  if(desc===last)return
  last=desc;clearTimeout(timer);timer=setTimeout(()=>{if(!map.moving)$('#position-info').textContent=desc},240)
 }
 canvas.addEventListener('focus',()=>{last='';map.announce()})
 canvas.addEventListener('blur',()=>{if(nav.hidden)clearTimeout(timer)})
 for(const pin of document.querySelectorAll('.pin')){
  const reset=()=>pin.classList.remove('dismissed')
  pin.addEventListener('pointerleave',reset);pin.addEventListener('blur',reset)
 }
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){
   const b=document.querySelector('.pin:not(.dismissed):hover,.pin:not(.dismissed):focus')
   if(b){b.classList.add('dismissed');e.stopImmediatePropagation()}
  }
 },true)
 map.returnTo=id=>{
  if((id==='#structures'||id==='#sols')&&!$(id).getClientRects().length)id='#layers'
  go($(id==='#water'&&compact()?'#compact-tools':id))
 }
}

