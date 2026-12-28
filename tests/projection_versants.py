"""Répétition des UV de toiture et pignon, GPU WebGL et raster logiciel.

À exécuter depuis la racine du dépôt sous Chromium. Chaque plaque reçoit
une teinte témoin. Une face proche de son raccord doit garder sa couleur,
même avec un nombre fractionnaire de motifs dans un triangle.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-unsafe-swiftshader'])
    p=b.new_page()
    src=base64.b64encode(Path("app/src/main/assets/atlas/projection.js").read_bytes()).decode('ascii')
    values=p.evaluate('''async source=>{
  const {camera}=await import("data:text/javascript;base64,"+source)
  const canvas=s=>{
    const c=document.createElement('canvas');c.width=c.height=s
    return c
  }
  const scene={m:{sky:{night:0}},maps:[canvas(1),canvas(2048),canvas(1)],x:0,y:0,
    placage:[4.5/2048,4.5/2048],innerUV:[0,0],wallVersion:0,pavingVersion:0,revision:0}
  const wall=scene.maps[1].getContext('2d')
  const rows=[]
  for(let i=0;i<8;i++){
   wall.fillStyle='rgb('+(28+24*i)+','+(32+24*i)+','+(48+24*i)+')'
   wall.fillRect(4+i%4*136,4+Math.floor(i/4)*136,136,136)
   const x=-1+(i%4)*.5,z=-1+Math.floor(i/4)
   for(const [a,t] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]])rows.push(x+.5*a,-1,z+t,1,1,1,-1.23+a*3.46,-1.47+t*2.99,7+i)
  }
  scene.data=Float32Array.from(rows)
  const values=[]
  for(const soft of [true,false]){
   const c=canvas(128),display=camera(c,soft)
   display.draw(scene,{x:0,y:0,z:0,pitch:0,a:0},128,128,64)
   const read=canvas(128).getContext('2d')
   read.drawImage(c,0,0)
   const tests=Array.from({length:8},(_,i)=>read.getImageData(i%4*32+16,96-(i>>2)*64,1,1).data[0])
   if(!tests.every((v,i)=>Math.abs(28+24*i-v)<2))throw Error("Fuite de texture sur le raccord "+tests)
   values.push({mode:display.soft?'CPU':'GPU',valeurs:tests})
   display.drop()
  }
  return values
 }''',src)
    b.close()
    assert [r['mode'] for r in values]==['CPU','GPU']
    print(values)
