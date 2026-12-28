"""Chronométrage hors Android. Exécuter avec Chromium et Playwright."""
import argparse
import json
import statistics
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import mimetypes
from threading import Thread
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('sortie',type=Path)
parser.add_argument('--scripts',type=Path,help='Répertoire du moteur JavaScript à comparer, sans les données')
parser.add_argument('--temoin',type=Path,help='Ancien atlas.js, avec les mêmes données et le même navigateur')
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
        if args.temoin and path=='temoin.js': p=args.temoin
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
    p=b.new_page(viewport=dict(width=390,height=625),device_scale_factor=1.7,is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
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
    data={'chromium':b.version,'demarrage':p.evaluate('performance.now()'),'essais':{}}
    print('prêt',data['demarrage'],flush=True)
    p.evaluate('carte("settings",[true,false,{trams:true}]);carte("ambiance",["day",0,0,0,0])')
    if args.temoin:
        p.evaluate("async ()=>{window.legacy=(await import('./temoin.js')).Atlas.prototype}")
    for nom,pt in [('centre',[-35,-185,1.3,.96,.4]),('quai',[-326,-546,6,.8,-.52]),('moulin',[707,-2097,5.25,.72,2.8])]:
        p.evaluate('v=>{window.t0=performance.now();carte("view",[wgs(v),v[2],v[4],v[3],true])}',pt)
        p.wait_for_function(ready)
        settle=p.evaluate('performance.now()-t0')
        p.wait_for_timeout(200)
        p.wait_for_function(ready)
        result=p.evaluate('''async()=>{
          const m=window.mm
          const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v))).map(n=>n.toString(16).padStart(2,'0')).join('')
          const sample=()=>m.c.getImageData(0,0,m.el.width,m.el.height).data
          let gathers=0,streets=0,ground=0
          const gather=m.gather,select=m.streets.select,drawGround=m.ground
          m.gather=function(...a){gathers++;return gather.apply(this,a)}
          m.streets.select=function(...a){streets++;return select.apply(this,a)}
          m.ground=function(...a){ground++;return drawGround.apply(this,a)}
          function test(fn,n){
            const times=[]
            for(let i=0;i<n;i++){
              const t=performance.now()
              fn(i);m.draw()
              m.c.getImageData(0,0,1,1)
              times.push(+(performance.now()-t).toFixed(2))
            }
            return times
          }
          function sweep(){
            let x=m.X,y=m.Y,a=m.angle,s=m.s
            m.moving=true
            const t=test(i=>{
              m.X=x+50*Math.sin(i/8)/s;m.Y=y+36*Math.sin(i/7)/s;m.angle=a+.012*i;m.s=s*(1+.19*Math.sin(i/5))
            },24)
            m.moving=false;Object.assign(m,{X:x,Y:y,angle:a,s});m.draw()
            return t
          }
          let out={}
          for(let mode of ['3D','2D']){
            if(mode==='2D')m.pitch=0
            m.draw();m.draw()
            const before=sample()
            gathers=streets=ground=0
            out['fixe'+mode]=test(()=>{},12)
            out['geste'+mode]=sweep()
            out['travail'+mode]={gathers,streets,ground}
            const after=sample()
            out['different'+mode]=before.reduce((n,x,i)=>n+(x!==after[i]),0)
            out['empreinte'+mode]=await digest(before)
            if(window.legacy){
              const {draw,labels}=m
              m.planCache=m.reliefCache=null
              m.draw=legacy.draw;m.labels=legacy.labels
              m.draw();m.draw()
              gathers=streets=ground=0
              out['ancienFixe'+mode]=test(()=>{},12)
              out['ancienGeste'+mode]=sweep()
              out['ancienTravail'+mode]={gathers,streets,ground}
              m.draw=draw;m.labels=labels;m.planCache=m.reliefCache=null
            }
          }
          m.gather=gather;m.streets.select=select;m.ground=drawGround
          if(!m.model.worker||m.hasWarned)throw Error('Échec relief')
          return out
        }''')
        result['stabilisation']=settle
        print(nom,settle,[(k,round(statistics.median(v),2) if isinstance(v,list) else str(v)[:10]) for k,v in result.items()],flush=True)
        data['essais'][nom]=result
        args.sortie.write_text(json.dumps({**data,'erreurs':errors},indent=2))
    b.close()
server.shutdown()
assert not errors,errors
if not args.scripts or args.temoin:
    for v in data['essais'].values():
        for mode in ('3D','2D'):
            assert not v['different'+mode]
            assert v['travail'+mode]['streets']==v['travail'+mode]['ground']==0
