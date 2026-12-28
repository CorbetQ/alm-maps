async ([[x,y,angle,pitch,mode],count,save])=>{
 const [{buildScene},{camera,focal},{morceauxScene,paquetImage,tailleScene}]=await Promise.all([
  import('./scene.js'),import('./projection.js'),import('./paquet-pieton.js')
 ])
 const store=async(name,body)=>{
  const response=await fetch('/'+name,{method:'POST',body})
  if(!response.ok)throw Error('Écriture impossible '+name)
 }
 const w=720,h=450,f=focal(w,h)
 carte('settings',[false,false,{trams:false,pins:false,labels:false}])
 carte('ambiance',[mode,0,0,0,0])
 mm.tones=await fetch('./data/regards/tons.json').then(r=>r.json())
 // Aucune animation de carte concurrente. Le générateur des scènes vient
 // directement de la promenade de l’application.
 mm.redraw=()=>{}
 const before=performance.now()
 const scene=await buildScene(mm,x,y)
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const display=camera(c)
 if(display.soft)throw Error('WebGL absent')
 const gl=c.getContext('webgl'), info=gl.getExtension('WEBGL_debug_renderer_info')
 const poses=Array.from({length:48},(_,i)=>({x,y,z:scene.level(x,y)+1.62,
  a:angle*Math.PI/180+.08*Math.sin(2*Math.PI*i/48),pitch}))
 scene.focus(poses[0],w,h,f,false)
 // Figer la géométrie et les textures pour mesurer la projection seule.
 scene.rames?.([])
 if(scene.forceVent?.())throw Error('Vent actif')
 if(!scene.data.every(Number.isFinite)||!scene.data.length)throw Error('Sommets invalides')
 const loaded=performance.now()
 const meta={x,y,angle,pitch,w,h,night:scene.m.sky?.night||0,
  renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
  samples:gl.getParameter(gl.SAMPLES),anisotropy:!!gl.getExtension('EXT_texture_filter_anisotropic'),
  triangleCount:scene.data.length/27,glass:(scene.glass?.length||0)/27,
  textures:scene.maps.map(v=>v&&[v.width,v.height]),load_ms:loaded-before}
 const one=new Uint8Array(4),all=new Uint8Array(w*h*4)
 const draw=(cam)=>{
  const t0=performance.now()
  display.draw(scene,cam,w,h,f)
  const t1=performance.now()
  // Un pixel force la fin du rendu avant la lecture de la trame entière.
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one)
  const t2=performance.now()
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,all)
  const t3=performance.now()
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Lecture WebGL')
  return {submit_ms:t1-t0,finish_ms:t2-t0,read_ms:t3-t2,total_ms:t3-t0}
 }
 meta.cold=draw(poses[0])
 const flipped=new Uint8Array(all.length)
 for(let row=0;row<h;row++)
  flipped.set(all.subarray(row*w*4,(row+1)*w*4),(h-1-row)*w*4)
 await store('webgl.rgba',flipped)
 if(save){
  const t0=performance.now()
  const data=new Blob([...morceauxScene(scene)])
  meta.pack_ms=performance.now()-t0
  meta.scene_bytes=data.size
  if(data.size!==tailleScene(scene))throw Error("Paquet tronqué")
  await store('scene.bin',data)
  for(const [i,p] of poses.entries())
   await store('frame'+String(i).padStart(2,'0')+'.bin',paquetImage(scene,p,w,h,f,0))
 }
 if(count){
  meta.affinity=await window.fixerAffinite()
  meta.warmup=poses.slice(0,8).map(draw)
  console.log("préchauffage",meta.warmup.map(x=>Math.round(x.total_ms)).join(","))
  meta.frames=poses.slice(0,count).map(draw)
 }
 display.drop()
 const sky=getComputedStyle(document.getElementById('viewport')).backgroundImage
 const sheet=document.createElement('div')
 sheet.style.cssText='position:fixed;inset:0;z-index:2147483647;pointer-events:none'
 sheet.style.backgroundImage=sky
 document.body.appendChild(sheet)
 return meta
}
