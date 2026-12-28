"""Contrôle du chemin JavaScript → C++ → Vulkan → Canvas sous Chromium Linux.

Serveur local sur port aléatoire, actif uniquement pendant l'essai. Le transport
HTTP remplace le pont AndroidX. Ces durées ne servent pas à mesurer Android.
g++ -std=c++17 -O3 -fPIC -shared tests/vk_carte.cpp app/src/main/cpp/{carte,survol,promenade,terrain}.cpp -lvulkan -o carte.so
python tests/vk_atlas.py ./carte.so verification
"""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse,ctypes as ct,struct,mimetypes,json,time
from urllib.parse import unquote,urlsplit
from threading import Thread,Lock
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('library',type=Path)
ap.add_argument('output',type=Path)
ap.add_argument('--chromium',default='/usr/bin/chromium')
ap.add_argument('--communes',action='store_true')
ap.add_argument('--survol-communes',action='store_true',help='Capturer aussi le centre des 29 communes en 3D')
ap.add_argument('--worker-autonome',action='store_true',help='Charger le worker Android dans Chromium sans accès direct aux ressources depuis le worker')
args=ap.parse_args()
args.output.mkdir(exist_ok=True,parents=True)
root=Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas'
fn=ct.CDLL(str(args.library.resolve())).essai
fn.argtypes=ct.c_void_p,ct.c_size_t,ct.c_void_p,ct.POINTER(ct.c_size_t)
fn.restype=ct.c_bool
memory=ct.create_string_buffer(32*1024**2)
lock=Lock()
ops=[]
class Source(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        path=unquote(urlsplit(self.path).path[1:])
        p=(root/path).resolve()
        if root not in p.parents or not p.is_file():return self.send_error(404)
        data=p.read_bytes()
        if args.worker_autonome:
            if path=='relief-worker.js':return self.send_error(404)
            if path=='paysage.js':
                before=b'https://appassets.androidplatform.net'
                assert before in data
                data=data.replace(before,origin.encode())
        if path=='mobile.js':
            data=data.replace(b'const bridge=window.Angers',b'window.mm=map;window.wgs=wgs;const bridge=window.Angers')
        self.reply(data,mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
    def reply(self,data,mime):
        self.send_response(200)
        self.send_header('Content-type',mime)
        if args.worker_autonome and mime=='text/html':
            self.send_header('Content-Security-Policy',"default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'")
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_POST(self):
        size=int(self.headers.get('Content-Length','0'))
        if self.path!='/native' or self.headers.get('Origin')!=origin or not 16<size<=1048592:
            return self.send_error(403)
        packet=self.rfile.read(size)
        op,ident,total,off=struct.unpack_from('<4I',packet)
        count=ct.c_size_t()
        with lock:
            ok=fn(packet,size,memory,ct.byref(count))
            data=memory.raw[:count.value] if ok and count.value else b''
        if not ok or data:
            ops.append(dict(op=op,id=ident,total=total,retour=len(data),ok=ok))
            print(ops[-1],flush=True)
        if not ok:return self.send_error(422)
        self.reply(data,'application/octet-stream')
server=ThreadingHTTPServer(('127.0.0.1',0),Source)
origin='http://127.0.0.1:%s'%server.server_port
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=390,height=625),device_scale_factor=1.5,is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
    page.on('pageerror',lambda e: (errors.append(str(e)),print('Erreur',e,flush=True)))
    page.on('console',lambda msg:print(msg.type,msg.text[:190],flush=True) if 'worker' in msg.text.lower() or 'relief' in msg.text.lower() else None)
    page.add_init_script('''window.messages=[];window.Angers={message:s=>{if(JSON.parse(s)[0]==='rendu')messages.push(JSON.parse(s)[1])}}
        window.reponses={}
        window.AtlasGPU={async postMessage(buffer){
          const op=new Uint32Array(buffer,0,1)[0]
          const response=await fetch('/native',{method:'POST',body:buffer})
          const bytes=await response.arrayBuffer()
          this.onmessage({data:response.ok?(bytes.byteLength?bytes:'suite'):'erreur'})
          if(response.ok&&bytes.byteLength)reponses[op]=(reponses[op]||0)+1
        }}
        const original=Date
        window.Date=class extends original{
         constructor(...a){super(...(a.length?a:['2026-06-10T14:00:00+02:00']))}
         static now(){return +new Date()}
        }''')
    page.set_default_timeout(120000)
    # La sonde de Playwright wait_for_function emploie eval(), interdit par la CSP Android.
    def attendre(condition,timeout=120000):
        fin=time.monotonic()+timeout/1000
        while not page.evaluate('Boolean('+condition+')'):
            if time.monotonic()>fin:raise TimeoutError(condition,page.evaluate('[window.messages,reponses]'))
            page.wait_for_timeout(80)
    page.goto(origin+'/index.html')
    ready='window.mm&&mm.transit&&mm.rendered3D&&!mm.model.job&&mm.model.view&&Math.abs(mm.X-mm.model.view.x)<.01&&!mm.model.loading&&!mm.streets.pending'
    attendre(ready)
    page.evaluate('''()=>{carte("settings",[true,false,{trams:false,pins:false}]);carte("ambiance",["day",0,0,0,0])
        mm.fly(wgs([-326,-546]),6,-.52,.8,true)}''')
    attendre(ready+'&&mm.model.key===mm.model.viewKey()&&reponses[3]>0')
    page.screenshot(path=args.output/'survol.png')
    page.evaluate('''()=>{mm.moving=true;mm.s*=1.24;mm.angle+=.01;mm.draw()}''')
    attendre('reponses[4]>0')
    page.screenshot(path=args.output/'geste3d.png')
    page.evaluate('''()=>{mm.moving=false;mm.fly(wgs([-326,-546]),4,0,0,true)}''')
    attendre('!mm.rendered3D&&mm.planCache?.key')
    names=page.evaluate('mm.cities.map(v=>v.name)')
    results=[]
    for i in range(len(names) if args.communes else 1):
        if args.communes:
            page.evaluate('i=>{mm.moving=false;mm.fly(mm.cities[i].center,.7,.1,0,true);mm.draw()}',i)
            attendre('!mm.rendered3D&&mm.planCache?.key')
        n=page.evaluate('''()=>{mm.moving=true;mm.s*=1.23;mm.angle+=.026;mm.draw();return reponses[4]}''')
        attendre('reponses[4]>'+str(n),timeout=30000)
        page.wait_for_timeout(80)
        results.append(names[i] if args.communes else 'Ronceray')
        print('Plan',results[-1],flush=True)
        if i==0:page.screenshot(path=args.output/'geste2d.png')
    vols=[]
    if args.survol_communes:
        dossier=args.output/'communes'
        dossier.mkdir(exist_ok=True)
        for i,name in enumerate(names):
            page.evaluate("i=>{mm.moving=false;mm.fly(mm.cities[i].center,3.8,-.52,.8,true);mm.draw()}",i)
            attendre(ready+'&&Math.abs(mm.Y-mm.model.view.y)<.01&&mm.model.key===mm.model.viewKey()')
            page.wait_for_timeout(450)
            attendre(ready+'&&mm.model.key===mm.model.viewKey()')
            file=f'{i+1:02}.png'
            page.screenshot(path=dossier/file)
            vols.append(dict(commune=name,capture=file,centre=page.evaluate('i=>mm.cities[i].center',i)))
            (dossier/'index.json').write_text(json.dumps(vols,ensure_ascii=False,indent=2))
            print('Survol',i+1,name,flush=True)
    page.evaluate('''()=>{mm.moving=false;mm.draw();carte("walk","aubin-ice")}''')
    attendre('reponses[2]>0')
    page.wait_for_timeout(150)
    page.screenshot(path=args.output/'rue.png')
    status=page.evaluate('[reponses,window.messages]')
    if args.worker_autonome:
        assert any('worker autonome actif' in v and '2/2' in v for v in status[1]),status
        assert not any('hors worker' in v for v in status[1]),status
    assert {1,2,3,4,6}.issubset(map(int,status[0])),status
    page.evaluate('carte("back")')
    attendre('reponses[5]>0')
    browser.close()
    print(status,flush=True)
    (args.output/'atlas.json').write_text(json.dumps(dict(operations=ops,plans=results,survols=vols,statut=status,errors=errors),indent=2,ensure_ascii=False))
    assert not errors and all(o['ok'] for o in ops)
server.shutdown()
