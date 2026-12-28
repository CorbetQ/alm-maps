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
  "kopa": [
    1822,
    1068,
    1.88,
    0.68,
    -0.394
  ],
  "lac": [
    -2160,
    70,
    1.68,
    0.68,
    -0.61
  ],
  "tournesol": [
    4261,
    2573,
    4.5,
    0.76,
    -0.3
  ],
  "clinique": [
    3150,
    1565,
    2.1,
    0.85,
    0.28
  ],
  "saint-serge": [
    330,
    -970,
    2.8,
    0.86,
    -0.52
  ],
  "baune": [
    17773,
    -3153,
    9,
    0.94,
    0.1
  ],
  "delibes": [
    7026,
    -5646,
    7,
    0.91,
    0.6
  ]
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
    if args.avant:
        pg.evaluate("async ()=>{window.ancien=(await import('./ancien.js')).Atlas.prototype}")
    records = []
    for name, point in views.items():
        pg.evaluate('v=>{window.t0=performance.now();carte("view",[wgs(v),v[2],v[4],v[3],true])}',point)
        pg.wait_for_function(ready,timeout=40000)
        settle = pg.evaluate("performance.now()-t0")
        pg.wait_for_timeout(145)
        pg.wait_for_function(ready,timeout=40000)
        v = pg.evaluate('''async () => {
          const values={worker:workerMS},m=mm.model
          function measure(f,n){
            const times=[]
            for(let i=0;i<n;i++){const t=performance.now();f(i);times.push(+(performance.now()-t).toFixed(2))}
            return times
          }
          function sweep(){
            let x=mm.X,y=mm.Y,a=mm.angle
            mm.moving=true
            const times=measure(j=>{
              mm.X=x+20*Math.sin(j/9)/mm.s;mm.Y=y+12*Math.sin(j/6)/mm.s
              mm.angle=a+.007*j;mm.draw()
            },15)
            mm.moving=false;mm.X=x;mm.Y=y;mm.angle=a;mm.draw()
            return times
          }
          values.gps=measure(i=>carte("gps",[r[800+i],6,28,i+793,false,false]),30)
          values.overlay=await imageHash(document.getElementById("mobile-track").getContext("2d"))
          values.pixel3D=await imageHash(m.out)
          values.pick=await hash(m.pick)
          values.depth=await hash(m.depth)
          values.fixe3D=measure(()=>mm.draw(),10)
          values.geste3D=sweep()
          mm.pitch=0;mm.draw()
          values.fixe2D=measure(()=>mm.draw(),8)
          values.geste2D=sweep()
          values.pixel2D=await imageHash(mm.c)
          if(!m.worker||mm.hasWarned)throw Error('Échec relief')
          return values
        }''')
        if args.avant:
            # Pendant ce seul appel, ni la géométrie ni les tuiles ne peuvent
            # changer. Comparer les dessins bruts et la relecture du cache.
            v['plan'] = pg.evaluate("""async ()=>{
              const save={},methods=['gather','ground','structures','vegetation','labels','screen']
              function capture(){return mm.c.getImageData(0,0,mm.el.width,mm.el.height).data}
              // Sur une dalle 415×1,5, le dernier demi-pixel peut garder la
              // couleur du dessin précédent. Partir du même tampon vide.
              mm.c.reset()
              mm.planCache=null
              mm.draw()
              const direct=capture()
              mm.draw()
              const cached=capture()
              for(const m of methods){save[m]=mm[m];mm[m]=ancien[m]}
              try{
                mm.c.reset()
                ancien.draw.call(mm)
                const original=capture()
                return {ancien:await hash(original),direct:await hash(direct),cache:await hash(cached),
                    pixels:original.reduce((n,x,i)=>n+(i%4===0&&[0,1,2,3].some(j=>direct[i+j]!==original[i+j])?1:0),0)}
              }finally{Object.assign(mm,save)}
            }""")
            print('Contrôle 2D',name,v['plan'],flush=True)
            if len({v['plan'][k] for k in ('direct','cache','ancien')})!=1:
                issues.append('Écart 2D à '+name)
        v.update(trial=trial, vue=name, stabilisation=settle)
        records.append(v)
        print(name, *(key+'='+str(round(statistics.median(val) if isinstance(val,list) else val,2))
                      for key,val in v.items() if isinstance(val,(int,float,list))),flush=True)
    pg.close()
    return dict(premier=start, vues=records)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                 args=['--enable-unsafe-swiftshader'])
    results = [run(browser,i) for i in range(args.repetitions)]
    args.sortie.write_text(json.dumps(dict(chromium=browser.version, mesures=results, erreurs=issues),indent=2))
    browser.close()
    if issues:
        raise RuntimeError(issues)
