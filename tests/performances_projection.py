"""Comparer le rendu en promenade à une ancienne version de projection.js."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('avant',type=Path,help='projection.js de référence')
args=parser.parse_args()
now=Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas/projection.js'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                               args=['--enable-unsafe-swiftshader'])
    page=browser.new_page()
    for soft in [True,False]:
        results=[]
        for path in [args.avant,now]:
            result=page.evaluate("""async ([src,soft])=>{
             const {camera,focal}=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
             const el=document.createElement('canvas'),display=camera(el,soft)
             if(!!display.soft!==soft)throw Error('WebGL indisponible')
             const cam={x:0,y:0,a:0,pitch:0,z:1}
             const maps=Array.from({length:6},()=>{
               const a=document.createElement('canvas')
               a.width=a.height=16
               const c=a.getContext('2d')
               c.fillStyle='#387989';c.fillRect(0,0,16,16)
               c.fillStyle='#ffdcbd';c.fillRect(2,2,12,12)
               return a
             })
             const lamps=Array.from({length:16},(_,i)=>[i%4-2,-(i%5),i%7])
             const t=(x,y,k)=>[x,y,0,.7,.9,1,0,0,k, x+2,y,0,.7,.9,1,1,0,k, x+1,y,2,.7,.9,1,.5,1,k]
             const scene={m:{sky:{night:0}},maps,x:0,y:0,innerUV:[.5,.5],lamps,revision:1,
               data:new Float32Array([...t(-1,-3,2),...t(1,-4,1),...t(-3,-8,0),...t(1,1,2)]),
               glass:new Float32Array(t(-.5,-2.5,-.4))}
             const frames=[]
             for(let i=0;i<8;i++){
               cam.x=(i%3)*.25;cam.a=i*.066;cam.pitch=i*.03-.1
               scene.m.sky.night=i%2;scene.dynamic=new Float32Array(t(i*.15-2,-2.4,4))
               const w=i<4?134:152,h=96
               if(el.width!==w){el.width=w;el.height=h}
               display.draw(scene,cam,w,h,focal(w,h))
               frames.push(el.toDataURL())
             }
             display.drop()
             return frames
            }""",[path.read_text(),soft])
            assert len(set(result))==len(result)
            results.append(result)
        assert results[0]==results[1]
        print('Canvas 2D' if soft else 'WebGL',len(results[0]),'images identiques')
    browser.close()
