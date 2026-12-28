"""Comparer le rendu logiciel à partir des tuiles réellement chargées par Chromium."""
import os
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from vk_webgl import Source, POSES

ESSAI = """async ([x,y,angle,pitch,mode])=>{
 const [{buildScene,facadesClassiques},{soft,focal},{facadesProjetees}]=await Promise.all([
    import('./scene.js'),import('./projection.js'),import('./perspective.js')])
 const w=720,h=450,f=focal(w,h)
 carte('settings',[false,false,{trams:false,pins:false,labels:false}])
 carte('ambiance',[mode,0,0,0,0])
 mm.tones=await fetch('./data/regards/tons.json').then(r=>r.json())
 mm.redraw=()=>{}
 const scene=await buildScene(mm,x,y)
 const cam={x,y,z:scene.level(x,y)+1.62,a:angle*Math.PI/180,pitch}
 scene.focus(cam,w,h,f,false)
 scene.rames?.([])
 if(!scene.data.every(Number.isFinite)||!scene.data.length)throw Error('Sommets invalides')
 const murs=scene.skins
 const candidats=facadesProjetees(murs,cam,w,h,f)
 const ref=facadesClassiques(murs,cam,w,h,f)
 if(!candidats||ref.length!==candidats.length||ref.some((v,i)=>Object.keys(v).some(k=>v[k]!==candidats[i][k])))
    throw Error('Détail des façades')
 function affichage(wasm){
  let image
  const moteur=soft({createImageData:(width,height)=>new ImageData(width,height),
        putImageData:a=>{image=a.data}},wasm)
  return ()=>{
    const t=performance.now()
    moteur.draw(scene,cam,w,h,f)
    const ms=performance.now()-t
    if(moteur.wasm!==wasm)throw Error('Moteur non chargé')
    return {image,ms}
  }
 }
 const js=affichage(false),cpp=affichage(true),temps=[]
 let ecarts=0,peints=0
 for(let i=0;i<5;i++){
  cam.a=angle*Math.PI/180+.08*Math.sin(2*Math.PI*i/5)
  const a=i%2?cpp():js(),b=i%2?js():cpp()
  temps.push(i%2?[b.ms,a.ms]:[a.ms,b.ms])
  for(let k=0;k<a.image.length;k++){
   if(a.image[k]!==b.image[k])ecarts++
   if(k%4===3&&a.image[k])peints++
  }
 }
 return {mode,triangles:scene.data.length/27,murs:murs.length,proches:ref.length,ecarts,peints,temps}
}"""

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Source) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
        for name in ['iceparc','ralliement']:
            page=browser.new_page(viewport={'width':720,'height':450})
            page.set_default_timeout(120000)
            page.add_init_script('window.Angers={message(){}}')
            page.goto('http://127.0.0.1:%s/index.html'%server.server_port)
            page.wait_for_function('!!(window.mm&&mm.transit&&window.carte)')
            result=page.evaluate(ESSAI,POSES[name])
            print(name,result,flush=True)
            assert result['peints']>0 and result['ecarts']==0
            page.close()
        browser.close()
        server.shutdown()
