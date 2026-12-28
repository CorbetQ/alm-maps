"""Cadrages de contrôle des 29 communes. Exécuter avec Chromium et Playwright."""
import argparse
import json
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import mimetypes
from threading import Thread
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('sortie',type=Path)
parser.add_argument('--scripts',type=Path,help='Répertoire du moteur JavaScript à comparer, sans les données')
parser.add_argument('--lavoir',action='store_true',help='Deux vues du clocher pour le contrôle des noms de rue')
parser.add_argument('--choix',nargs='*')
parser.add_argument('--chromium',default='/usr/bin/chromium')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas'
class Source(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        path=unquote(urlsplit(self.path).path[1:])
        p=(root/path).resolve()
        if root.resolve() not in p.parents:
            return self.send_error(404)
        if args.scripts and '/' not in path and path.endswith('.js') and (args.scripts/path).is_file():
            p=args.scripts/path
        if not p.is_file(): return self.send_error(404)
        data=p.read_bytes()
        if path=='mobile.js':
            data=data.replace(b'const bridge=window.Angers',b'window.mm=map;window.wgs=wgs;const bridge=window.Angers')
        self.send_response(200)
        self.send_header('Content-type',mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
server=ThreadingHTTPServer(('127.0.0.1',0),Source)
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=dict(width=726,height=448),device_scale_factor=1.45,is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('''window.Angers={message:()=>{}}
      const original=Date
      window.Date=class extends original{
        constructor(...a){super(...(a.length?a:['2026-06-10T14:00:00+02:00']))}
        static now(){return +new Date()}
      }''')
    p.set_default_timeout(220000)
    p.goto('http://127.0.0.1:%s/index.html'%server.server_port)
    ready='window.mm&&mm.transit&&mm.rendered3D&&!mm.model.job&&mm.model.view&&Math.abs(mm.X-mm.model.view.x)<.01&&!mm.model.loading&&!mm.streets.pending'
    p.wait_for_function(ready)
    p.evaluate('carte("settings",[true,false,{trams:false}]);carte("ambiance",["day",0,0,0,0])')
    views=json.loads((root.parents[4]/'outils/ardoisieres/cadrages.json').read_text())
    if args.lavoir:
        views={'clocher': dict(rue='Tour',vue=[-11621,1184,8.5,1.02,-.30]),
               'place':dict(rue='Place',vue=[-11618,1189,8,.93,.87])}
    args.sortie.mkdir(exist_ok=True,parents=True)
    for code in args.choix or views:
        v=views[code]['vue']
        p.evaluate('v=>{window.t0=performance.now();carte("view",[wgs(v),v[2],v[4],v[3],true])}',v)
        p.wait_for_timeout(240)
        state=ready if v[3] else '!mm.moving&&!mm.streets.pending&&!mm.roads.pending&&![...mm.tiles.values()].some(t=>t.pending)'
        p.wait_for_function(state)
        p.wait_for_timeout(300)
        p.wait_for_function(state)
        assert not errors,errors
        assert p.evaluate('v=>!mm.hasWarned&&Math.hypot(mm.X-v[0],mm.Y-v[1])<.1',v)
        p.screenshot(path=args.sortie/(code+'.png'))
        print(code,views[code]['rue'],round(p.evaluate('performance.now()-t0')),flush=True)
    b.close()
server.shutdown()
