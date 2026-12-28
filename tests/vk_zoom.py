"""Premier zoom 2D couvert, sur le même atlas avec et sans le raccourci de cache.

python3 tests/vk_zoom.py resultat.json
Mesure Canvas uniquement pour isoler l'économie de calcul commune aux deux moteurs.
"""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse, json, mimetypes, statistics
from urllib.parse import unquote,urlsplit
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('output',type=Path)
ap.add_argument('--chromium',default='/usr/bin/chromium')
args=ap.parse_args()
root=Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas'
class Source(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        path=unquote(urlsplit(self.path).path[1:])
        p=(root/path).resolve()
        if root not in p.parents or not p.is_file():return self.send_error(404)
        data=p.read_bytes()
        if path=='mobile.js':
            data=data.replace(b'const bridge=window.Angers',b'window.mm=map;const bridge=window.Angers')
        if path=='atlas.js':
            gate=b'if(old&&couvreEcran(this,old))'
            assert data.count(gate)==1
            data=data.replace(gate,b'if(window.cacheTest&&old&&couvreEcran(this,old))')
        self.send_response(200)
        self.send_header('Content-type',mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
server=ThreadingHTTPServer(('127.0.0.1',0),Source)
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=390,height=625),device_scale_factor=1.5,is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script('''window.Angers={message:()=>{}}
        const original=Date
        window.Date=class extends original{
         constructor(...a){super(...(a.length?a:['2026-06-10T14:00:00+02:00']))}
         static now(){return +new Date()}
        }''')
    page.set_default_timeout(90000)
    page.goto('http://127.0.0.1:%s/index.html'%server.server_port)
    page.wait_for_function('window.mm&&mm.transit&&mm.cities?.length===29')
    page.evaluate('''()=>{carte("settings",[true,false,{trams:false,pins:false}]);carte("ambiance",["day",0,0,0,0])}''')
    rows=[]
    for i in range(29):
        page.evaluate('i=>{mm.moving=false;mm.fly(mm.cities[i].center,.7,.1,0,true);mm.draw()}',i)
        page.wait_for_function('!mm.rendered3D&&mm.planCache?.key')
        page.wait_for_timeout(140)
        row=page.evaluate('''i=>{
         const start=mm.s,angle=mm.angle,w=mm.el.width,h=mm.el.height
         mm.moving=true;mm.s=start*1.23;mm.angle=angle+.026;mm.basis()
         function draw(cache){
          window.cacheTest=cache;mm.gestureBase=null
          const t=performance.now()
          mm.gesture()
          const buf=mm.c.getImageData(0,0,w,h)
          const ms=performance.now()-t
          if((!mm.gestureBase)!==cache)throw Error('Mauvais chemin de dessin')
          return {ms,data:new Uint32Array(buf.data.buffer)}
         }
         const before=[],after=[]
         let diff=0
         for(let j=0;j<6;j++){
          const first=(i+j)%2===0
          const a=draw(first),b=draw(!first)
          if(j===0)continue
          before.push(first?b.ms:a.ms);after.push(first?a.ms:b.ms)
          if(j===5)for(let k=0;k<a.data.length;k++)diff+=a.data[k]!==b.data[k]
         }
         mm.moving=false;mm.s=start;mm.angle=angle;mm.basis()
         return {ville:mm.cities[i].name,before,after,w,h,diff}
        }''',i)
        print(row['ville'],round(statistics.median(row['before']),2),round(statistics.median(row['after']),2),row['diff'],flush=True)
        rows.append(row)
    result={'chromium':browser.version,'centres':rows,'errors':errors}
    for key in ['before','after']:
        values=sorted(x for r in rows for x in r[key])
        result[key]={'n':len(values),'p50':statistics.median(values),'p95':values[int(.95*len(values))]}
    browser.close()
    print(result['before'],result['after'],len(errors))
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2))
    assert not errors
server.shutdown()
