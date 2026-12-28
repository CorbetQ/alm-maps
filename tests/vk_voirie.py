"""Contrôle du chargement réel de voirie.wasm sur le plan, CSP Android."""
import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from time import monotonic
from urllib.parse import urlsplit,unquote

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
atlas = root / 'app/src/main/assets/atlas'
csp = (root / 'app/src/main/java/fr/angersloire/carte/CarteView.kt').read_text().split(
    '"Content-Security-Policy" to "')[1].split('"')[0]


class Local(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = (atlas / unquote(urlsplit(self.path).path[1:])).resolve()
        if atlas not in path.parents or not path.is_file():
            return self.send_error(404)
        data = path.read_bytes()
        if path.name == 'mobile.js':
            data = data.replace(b'const bridge=window.Angers',
                                b'window.mm=map;window.wgs=wgs;const bridge=window.Angers')
        self.send_response(200)
        self.send_header('Content-type', mimetypes.guess_type(path.name)[0] or 'application/octet-stream')
        self.send_header('Content-Security-Policy', csp)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def attendre(page, condition):
    fin=monotonic()+120
    while not page.evaluate('Boolean('+condition+')'):
        if monotonic()>fin:
            raise TimeoutError(condition,page.evaluate('voirie'))
        page.wait_for_timeout(120)


server=ThreadingHTTPServer(('127.0.0.1',0),Local)
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
                                   args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':720,'height':450})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.add_init_script("""window.Angers={message(){}}
        window.voirie={axe:0,contour:0}
        const initial=WebAssembly.instantiate
        WebAssembly.instantiate=async function(...args) {
          const result=await initial(...args)
          const e=result.instance?.exports
          if(!e?.drapeaux||!e.axe||!e.contour)return result
          const exports={...e}
          for(const k of ['axe','contour'])exports[k]=(...a)=>{voirie[k]++;return e[k](...a)}
          return {module:result.module,instance:{exports}}
        }""")
        page.goto('http://127.0.0.1:%s/index.html'%server.server_port,timeout=120000)
        attendre(page,'window.mm&&window.carte&&mm.model')
        page.evaluate("""()=>{carte('settings',[true,false,{streets:true,trams:false,pins:false}])
            mm.fly(wgs([-326,-546]),4,0,0,true)}""")
        attendre(page,"voirie.contour>0&&voirie.axe>0&&mm.streets.cells.get('-1_-1')?.data")
        stats=page.evaluate("""async()=>{
          const appels={...voirie}
          const {contour,contourClassique}=await import('./chaussees.js')
          const {linework,axeClassique}=await import('./voirie.js')
          function image(natif){
            const canvas=document.createElement('canvas')
            canvas.width=720;canvas.height=450
            const ctx=canvas.getContext('2d',{willReadFrequently:true})
            ctx.setTransform(4,0,0,4,360+326*4,225+546*4)
            for(const r of mm.streets.cells.get('-1_-1').data){
              const b=r.bounds
              if(!b||b[2]<-426||b[0]>-226||b[3]<-615||b[1]>-477)continue
              const path=new Path2D()
              if(r.kind==='asphalte'){
                for(const ring of [r.xy,...r.holes||[]]){
                  const n=ring.length-(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?1:0)
                  if(n<3)continue
                  if(natif)contour(path,r,ring,false)
                  else contourClassique(path,r,ring,false,n)
                }
                ctx.fillStyle='#84909a';ctx.fill(path)
              }else if(r.motor&&r.xy?.length>1){
                ctx.lineWidth=.25;ctx.strokeStyle='#f8eed5'
                if(natif)ctx.stroke(linework({...r}).path)
                else{axeClassique(path,r);ctx.stroke(path)}
              }
            }
            return ctx.getImageData(0,0,720,450).data
          }
          const a=image(false),b=image(true)
          let changements=0,colores=0
          for(let i=0;i<a.length;i+=4){
            if(a[i+3])colores++
            if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changements++
          }
          return {appels,colores,changements}
        }""")
        print(json.dumps(stats))
        assert stats['colores']>1000 and not stats['changements'] and not errors, (stats,errors)
        browser.close()
finally:
    server.shutdown()
