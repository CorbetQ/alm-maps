"""Comparer la promenade WebGL et Vulkan à géométrie, caméra et textures fixes.

Depuis la racine du dépôt, après installation des ressources de l'atlas :
python tests/vk_webgl.py REPERTOIRE --lieux iceparc ralliement
Chaque sous-dossier contient les 48 poses, la scène et les temps bruts.
Le pilote Vulkan peut alors les rejouer sans faire tourner Chromium.
"""
import argparse
import json
from hashlib import sha256
import math
import os
import subprocess
import mimetypes
import re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image

POSES = {
    'iceparc': [418,-1046,16,.22,'day'],
    'ralliement': [234,-133,223,.285,'night'],
    'chateau': [-224.7,107.8,303,.04,'day'],
    'bessonneau': [587.57,-157.89,90,.1,'day'],
    'theatre': [234,-133,223,.285,'day'],
}
ROOT = Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas'
class Source(BaseHTTPRequestHandler):
    def log_message(self,*a):
        pass
    def do_GET(self):
        path=unquote(urlsplit(self.path).path[1:])
        p=(ROOT/path).resolve()
        if ROOT not in p.parents or not p.is_file():
            return self.send_error(404)
        data=p.read_bytes()
        if path=='atlas.js':
            data=data.replace(b' redraw(){\n  if(!this.frame)',b' redraw(){return;\n  if(!this.frame)')
        if path=='mobile.js':
            data=data.replace(b'const bridge=window.Angers',b'window.mm=map;window.wgs=wgs;const bridge=window.Angers')
        self.send_response(200)
        self.send_header('Content-type',mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_POST(self):
        name=self.path[1:]
        n=int(self.headers.get('Content-Length',0))
        if not re.fullmatch(r'(scene|frame[0-4][0-9])\.bin|webgl\.rgba',name) or not 1<=n<=180*1024**2:
            return self.send_error(400)
        if self.headers.get('Origin')!='http://127.0.0.1:%s'%self.server.server_port:
            return self.send_error(403)
        with (self.server.destination/name).open('wb') as f:
            while n:
                block=self.rfile.read(min(n,256*1024))
                if not block:
                    return self.send_error(400)
                f.write(block)
                n-=len(block)
        self.send_response(204)
        self.end_headers()

def fixer_affinite():
    """SwiftShader change parfois l’affinité de ses threads après taskset."""
    if not Path('/proc/self/task').exists() or not hasattr(os,'sched_getaffinity'):
        return None
    cpus=os.sched_getaffinity(0)
    # Le noyau Android/Linux de certains conteneurs n’expose pas
    # /proc/PID/task/TID/children. Ne retenir que ce navigateur de test.
    tree={}
    for line in subprocess.check_output(['ps','-eo','pid=,ppid='],text=True).splitlines():
        pid,parent=map(int,line.split())
        tree.setdefault(parent,[]).append(pid)
    descendants=[os.getpid()]
    vus=set()
    count=0
    while descendants:
        pid=descendants.pop()
        if pid in vus:
            continue
        vus.add(pid)
        descendants.extend(tree.get(pid,()))
        task=Path('/proc')/str(pid)/'task'
        for thread in task.glob('*'):
            try:
                if re.fullmatch(r'Thread<\d+>',(thread/'comm').read_text().strip()):
                    tid=int(thread.name)
                    os.sched_setaffinity(tid,cpus)
                    assert os.sched_getaffinity(tid)==cpus
                    count+=1
            except (ProcessLookupError, FileNotFoundError):
                continue
    print('Affinité SwiftShader',sorted(cpus), count, 'threads',flush=True)
    return dict(cpus=sorted(cpus),threads=count)


def run(args,server):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,headless=True,
                 args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-rasterization','--disable-accelerated-2d-canvas'])
        for key in args.lieux:
            path=server.destination=args.sortie/key
            path.mkdir(parents=True,exist_ok=True)
            page=browser.new_page(viewport=dict(width=720,height=450),device_scale_factor=1,
                        is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
            page.on('console',lambda msg: print(msg.text[:240],flush=True) if msg.type in ('warning','error') or msg.text.startswith('préchauffage') else None)
            page.on('pageerror',lambda e: print('Erreur',e))
            page.add_init_script('''window.Angers={message:()=>{}}
              const original=Date
              window.Date=class extends original{
                constructor(...a){super(...(a.length?a:['2026-06-10T14:00:00+02:00']))}
                static now(){return +new Date()}
              }''')
            page.expose_function('fixerAffinite',fixer_affinite)
            page.set_default_timeout(120000)
            page.goto('http://127.0.0.1:%s/index.html'%server.server_port)
            page.wait_for_function('!!(window.mm&&mm.transit&&window.carte)')
            print(key,'préparation',flush=True)
            metadata=page.evaluate(Path(__file__).with_suffix('.js').read_text(),
                         [POSES[key],args.images,args.export])
            metadata.update(chromium=browser.version, site=key)
            if args.images:
                times=sorted([m['total_ms'] for m in metadata['frames']])
                metadata.update(p50=times[math.ceil(.5*len(times))-1],
                    p95=times[math.ceil(.95*len(times))-1],mean_ms=sum(times)/len(times),
                    fps=1000*len(times)/sum(times))
            if args.export:
                assert metadata['scene_bytes']==(path/'scene.bin').stat().st_size
                metadata.update(scene_sha256=sha256((path/'scene.bin').read_bytes()).hexdigest(),
                    poses_sha256=sha256(b''.join(p.read_bytes() for p in sorted(path.glob('frame??.bin')))).hexdigest())
            (path/'webgl.json').write_text(json.dumps(metadata,indent=2,ensure_ascii=False)+'\n')
            if args.export:
                (path/'frame.bin').write_bytes((path/'frame00.bin').read_bytes())
            # Lire les mêmes pixels bruts que dans readPixels, sans recoder en JPEG.
            image=Image.frombytes('RGBa',(720,450),(path/'webgl.rgba').read_bytes()).convert('RGBA')
            image.save(path/'webgl-alpha.png')
            # Le fond CSS du mode piéton est commun aux deux moteurs.
            page.screenshot(path=path/'sky.png',clip=dict(x=0,y=0,width=720,height=450))
            background=Image.open(path/'sky.png').convert('RGBA')
            Image.alpha_composite(background,image).convert('RGB').save(path/'webgl.png')
            print(key,metadata['triangleCount'],metadata['renderer'],metadata['textures'],
                  metadata['night'],metadata['load_ms'],flush=True)
            page.close()
        browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sortie',type=Path)
    parser.add_argument('--lieux',choices=POSES,nargs='+',default=['iceparc','ralliement'])
    parser.add_argument('--chromium',default='/usr/bin/chromium')
    parser.add_argument('--images',default=48,type=int,choices=[0,48])
    parser.add_argument('--export',action=argparse.BooleanOptionalAction,default=True)
    with ThreadingHTTPServer(('127.0.0.1',0),Source) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        run(parser.parse_args(),server)
