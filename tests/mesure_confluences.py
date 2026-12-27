"""Chromium, 7 points de vue et 20 déplacements par vue. Chronomètre le travail
synchrone de draw() sans attendre le GPU. Les temps de stabilisation incluent
la lecture des tuiles. Lancer sur les deux révisions avec le même lot de données.
"""
from pathlib import Path
import json,time,urllib.parse,mimetypes,statistics
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
src=base/'app/src/main/assets/atlas'
out=base/'verification'
out.mkdir(exist_ok=True)
def routeurl(r):
 p=src/urllib.parse.unquote(urllib.parse.urlparse(r.request.url).path[1:])
 if src not in p.resolve().parents or not p.is_file():r.abort();return
 if p.name=='mobile.js':
  r.fulfill(body=p.read_text().replace('const bridge=window.Angers','window.mm=map;window.wgs=wgs;const bridge=window.Angers'),content_type='text/javascript')
 else:r.fulfill(path=p,content_type=mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-unsafe-swiftshader'])
 pg=b.new_page(viewport=dict(width=415,height=650),device_scale_factor=1.5,is_mobile=True,has_touch=True,locale='fr-FR')
 pg.route('**/*',routeurl)
 pg.on('pageerror',lambda e: print('ERROR',e,flush=True))
 pg.on('console',lambda msg:print(msg.type,msg.text[:120]) if msg.type in ('warning','error') else None)
 pg.add_init_script('window.events=[];window.Angers={message:s=>events.push(JSON.parse(s))}')
 t=time.time()
 pg.goto('https://appassets.androidplatform.net/index.html')
 pg.wait_for_function('window.mm&&mm.model.view&&mm.transit',timeout=65000)
 print('First',time.time()-t,flush=True)
 pg.evaluate("carte('settings',[false,false,{trams:true}]);carte('ambiance',['day',0,0,0,0])")
 areas={'pont':[-130,-436,8,.78,-.19],'ronceray':[-326,-546,6,.8,-.52],'station':[-394,-491,6,.65,-.79],'arnauld':[-554,-328,5.9,.55,-.77],'stjacques':[-1702,-392,4.6,.8,.67],'confluences':[212,-1150,1.62,.92,-.22],'centre':[-35,-185,1.3,.96,.4],'aubin':[-1178,-2557,4.2,.92,0],'chateau':[-266,74,2,.95,-.22]}
 results=[]
 for name,(x,y,scale,pitch,a) in areas.items():
  if name not in ('pont','ronceray','station','arnauld','stjacques','centre','chateau'):continue
  t=time.time()
  pg.evaluate('v=>carte("view",[wgs(v),v[2],v[4],v[3],true])',[x,y,scale,pitch,a])
  pg.wait_for_function('mm.rendered3D&&!mm.model.job&&mm.model.view&&Math.abs(mm.X-mm.model.view.x)<.01&&!mm.model.loading',timeout=40000)
  dt=time.time()-t
  pg.wait_for_timeout(175)
  times=pg.evaluate('''() => {
   let times=[],x=mm.X,y=mm.Y,a=mm.angle
   mm.moving=true
   for(let j=0;j<20;j++){
    const t=performance.now()
    mm.X=x+20*Math.sin(j/9)/mm.s;mm.Y=y+12*Math.sin(j/6)/mm.s
    mm.angle=a+.007*j;mm.draw()
    times.push(+(performance.now()-t).toFixed(2))
   }
   mm.moving=false;mm.X=x;mm.Y=y;mm.angle=a;mm.draw()
   return times
  }''')
  print(name,round(dt,2),sorted(times)[10],sorted(times)[18],flush=True)
  results.append([name,dt,times])
  pg.wait_for_timeout(370)
 (out/'benchmark.json').write_text(json.dumps(results))
 times=[n for _,_,series in results for n in series]
 print('Médiane et p95 en ms',statistics.median(times),sorted(times)[132])
 print('Stabilisation médiane en s',statistics.median(t for _,t,_ in results))
 b.close()
