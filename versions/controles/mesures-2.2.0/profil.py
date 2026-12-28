from collections import Counter
"""Chronométrage hors réseau d'une version de l'atlas. Voir docs/performances."""
import argparse
import json
import mimetypes
import statistics
import urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--atlas', type=Path, default=Path(__file__).resolve().parents[3] / 'app/src/main/assets/atlas')
parser.add_argument('--avant', type=Path, help='Vérifier le plan 2D avec cet ancien moteur sur le même état chargé')
parser.add_argument('--sortie', type=Path, required=True)
parser.add_argument('--repetitions', type=int, default=2)
args = parser.parse_args()
src = args.atlas.resolve()
views = {
    'centre': [-35, -185, 1.3, .96, .4],
    'pont': [-130, -436, 8, .78, -.19],
    'ronceray': [-326, -546, 6, .8, -.52],
    'station': [-394, -491, 6, .65, -.79],
    'arnauld': [-554, -328, 5.9, .55, -.77],
    'stjacques': [-1702, -392, 4.6, .8, .67],
    'chateau': [-266, 74, 2, .95, -.22],
}
issues = []

def routeurl(r):
    url = urllib.parse.urlparse(r.request.url)
    if args.avant and url.path=='/ancien.js':
        r.fulfill(path=args.avant/'atlas.js', content_type='text/javascript')
        return
    p = src / urllib.parse.unquote(url.path[1:])
    if url.hostname != 'appassets.androidplatform.net' or src not in p.resolve().parents or not p.is_file():
        r.abort()
        return
    if p.name == 'mobile.js':
        r.fulfill(body=p.read_text().replace('const bridge=window.Angers',
                  'window.mm=map;window.wgs=wgs;const bridge=window.Angers'), content_type='text/javascript')
    elif p.name == 'relief-worker.js':
        r.fulfill(body=p.read_text().replace('const result=engine.raster(args)',
                  'const t=performance.now(), result=engine.raster(args);result.ms=performance.now()-t'),
                  content_type='text/javascript')
    else:
        r.fulfill(path=p, content_type=mimetypes.guess_type(p.name)[0] or 'application/octet-stream')

def run(browser, trial):
    pg = browser.new_page(viewport=dict(width=415, height=650), device_scale_factor=1.5,
                          is_mobile=True, has_touch=True, locale='fr-FR', timezone_id='Europe/Paris')
    pg.route('**/*', routeurl)
    pg.on('pageerror', lambda e: issues.append(str(e)))
    pg.add_init_script('''window.Angers={message:()=>{}}
      const original=Date
      window.Date=class extends original{
        constructor(...a){super(...(a.length?a:['2026-06-10T14:00:00+02:00']))}
        static now(){return +new Date()}
      }''')
    pg.goto('https://appassets.androidplatform.net/index.html')
    ready = 'window.mm&&mm.transit&&mm.rendered3D&&!mm.model.job&&mm.model.view&&Math.abs(mm.X-mm.model.view.x)<.01&&!mm.model.loading'
    pg.wait_for_function(ready, timeout=65000)
    start = pg.evaluate('''() => {
      const t=performance.now()
      carte("settings",[true,false,{trams:true}]);carte("ambiance",["day",0,0,0,0])
      const end=mm.model.finish
      mm.model.finish=function(d){window.workerMS=d.ms;return end.call(this,d)}
      window.hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",v))).map(n=>n.toString(16).padStart(2,"0")).join("")
      window.imageHash=c=>hash(c.getImageData(0,0,c.canvas.width,c.canvas.height).data)
      window.r=Array.from({length:2000},(_,i)=>wgs([i*.8-950,Math.sin(i/120)*60-400]))
      carte("route",r)
      return t
    }''')
    print('Premier relief (ms)', start, flush=True)

    cdp=pg.context.new_cdp_session(pg)
    cdp.send('Profiler.enable')
    cdp.send('Profiler.setSamplingInterval',{'interval':750})
    results=[]
    for name in ['centre','ronceray']:
        point=views[name]
        pg.evaluate('v=>carte("view",[wgs(v),v[2],v[4],v[3],true])',point)
        pg.wait_for_function(ready,timeout=65000)
        pg.wait_for_timeout(450)
        for pitch in [0,point[3]]:
            pg.evaluate('p=>{mm.pitch=p;mm.draw()}',pitch)
            cdp.send('Profiler.start')
            pg.evaluate('''() => {
              const x=mm.X,y=mm.Y,a=mm.angle
              mm.moving=true
              for(let j=0;j<60;j++){
                mm.X=x+20*Math.sin(j/9)/mm.s;mm.Y=y+12*Math.sin(j/6)/mm.s
                mm.angle=a+.007*j;mm.draw()
              }
              mm.moving=false;mm.X=x;mm.Y=y;mm.angle=a;mm.draw()
            }''')
            prof=cdp.send('Profiler.stop')['profile']
            c=Counter()
            for node in prof['nodes']:
                frame=node['callFrame']
                module=frame['url'].rsplit('/',1)[-1]
                key=module+' L'+str(1+frame['lineNumber'])+' · '+frame['functionName']
                if node['hitCount']:c[key]+=node['hitCount']
            print(name,pitch,c.most_common(5),flush=True)
            results.append([name,pitch,sum(c.values()),c.most_common(16)])
    cdp.detach()
    pg.close()
    return results
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-unsafe-swiftshader'])
    r=run(browser,0)
    browser.close()
    assert not issues,issues
    args.sortie.write_text(json.dumps(r,ensure_ascii=False,indent=2))
