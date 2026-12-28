"""Contrôle du mode Promenade, 29 communes. Exécuter avec Chromium et Playwright."""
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
parser.add_argument('--rotations',action='store_true',help='Tester les huit orientations et formats au lieu de produire des images')
parser.add_argument('--choix',nargs='*')
parser.add_argument('--chromium',default='/usr/bin/chromium')
args=parser.parse_args()
root=Path(__file__).resolve().parents[3]/'app/src/main/assets/atlas'
class Source(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        path=unquote(urlsplit(self.path).path[1:])
        p=(root/path).resolve()
        if root.resolve() not in p.parents:
            return self.send_error(404)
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
    args.sortie.mkdir(exist_ok=True,parents=True)
    import base64, csv
    details=[]
    angles=json.loads(Path(__file__).with_name('angles.json').read_text())
    assert len(angles)==29
    poses={k:[*views[k]['vue'][:2],a] for k,a in angles.items()}
    for code in args.choix or sorted(poses):
        if args.rotations:
            r=p.evaluate('''async ([x,y,a])=>{
             const {buildScene}=await import('./scene.js'),{focal}=await import('./projection.js')
             const scene=await buildScene(mm,x,y),data=[]
             for(let turn=0;turn<4;turn++){
              const cam={x,y,z:scene.level(x,y)+1.7,a:a+turn*Math.PI/2,pitch:.10}
              for(const [w,h] of [[1054,622],[664,1040]]){
               scene.focus(cam,w,h,focal(w,h),false)
               const st=scene.detailStats
               if(!Number.isFinite(cam.z)||!st)throw Error('Caméra ou texture absente')
               data.push({turn,w,h,en_vue:st.requests.length,loin:st.fallbacks-st.nearFallbacks,proche:st.nearFallbacks})
              }
             }
             if(!scene.data.every(Number.isFinite)||!scene.data.length)throw Error('Sommet erroné')
             return data
            }''',poses[code])
            assert not errors,errors
            print(code,sum(i['en_vue'] for i in r),sum(i['loin'] for i in r),sum(i['proche'] for i in r),views[code]['commune'],flush=True)
            for item in r:
                details.append(dict(insee=code,commune=views[code]['commune'],**item))
            continue
        r=p.evaluate('''async ([x,y,a])=>{
         const {buildScene}=await import('./scene.js'),{camera,present}=await import('./projection.js')
         const scene=await buildScene(mm,x,y)
         if(!scene.data.every(Number.isFinite)||!scene.data.length)throw Error('Sommet erroné')
         const c=window.canvasTemoin??=document.createElement('canvas'),display=window.displayTemoin??=camera(c)
         const cam={x,y,z:scene.level(x,y)+1.7,a,pitch:.10}
         const render=night=>{
          scene.m.sky={night}
          present(display,c,scene,cam,620,366)
          const page=document.createElement('canvas')
          page.width=c.width;page.height=c.height
          const ctx=page.getContext('2d')
          const g=ctx.createLinearGradient(0,0,0,c.height)
          g.addColorStop(0,night?'#12223e':'#66b8e4')
          g.addColorStop(.32,night?'#223c58':'#badff0')
          g.addColorStop(.53,night?'#3b4b64':'#e0edf1')
          g.addColorStop(1,night?'#3b4b64':'#c2d2cd')
          ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height)
          ctx.drawImage(c,0,0)
          const v=ctx.getImageData(0,0,c.width,c.height).data
          let total=0
          for(let i=0;i<v.length;i+=40)total+=v[i]+v[i+1]+v[i+2]
          return [page.toDataURL('image/jpeg',.925).split(',')[1],Math.round(total*40/(v.length*3))]
         }
         return [render(0),render(1),scene.data.length/27,scene.walls.length,!!display.soft]
        }''',poses[code])
        assert not errors,errors
        print(code,*r[2:],r[0][1],r[1][1],views[code]['commune'],flush=True)
        for i,k in enumerate(['jour','nuit']):
            (args.sortie/(code+'-'+k+'.jpg')).write_bytes(base64.b64decode(r[i][0]))
        assert 0<r[1][1]<r[0][1]
    if args.rotations:
        with (args.sortie/'rotations.csv').open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.DictWriter(f,fieldnames=details[0].keys(),delimiter=';',lineterminator='\n')
            w.writeheader()
            w.writerows(details)
        assert len(details)==8*len(args.choix or poses)
        assert not any(i['proche'] for i in details), 'Façade sans texture détaillée à moins de 18 m'
    else:
        p.evaluate('displayTemoin?.drop()')
    b.close()
server.shutdown()
