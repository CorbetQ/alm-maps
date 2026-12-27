from playwright.sync_api import sync_playwright
from pathlib import Path
import mimetypes,json,urllib.parse,sys
base=Path(__file__).resolve().parents[1]
src=base/'app/src/main/assets/atlas'
out=base/'verification'
out.mkdir(exist_ok=True)
def intercept(route):
 url=urllib.parse.urlparse(route.request.url)
 f=src/urllib.parse.unquote(url.path[1:])
 if url.netloc!='appassets.androidplatform.net' or not f.is_file() or src not in f.resolve().parents:
  print('Introuvable',url.path);route.abort();return
 headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'"}
 route.fulfill(path=f,headers=headers,content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-unsafe-swiftshader'])
 for width,height in [(390,748),(320,584),(760,360)]:
  if len(sys.argv)>1 and str(width) not in sys.argv[1:]: continue
  pg=b.new_page(viewport=dict(width=width,height=height),device_scale_factor=1.5,is_mobile=True,has_touch=True,locale='fr-FR')
  pg.route('**/*',intercept)
  def until(js,timeout=30000):
   for cycle in range(timeout//140):
    if pg.evaluate(js): return
    pg.wait_for_timeout(140)
   raise TimeoutError(js)
  errors=[]
  pg.on('pageerror',lambda e: (errors.append(str(e)),print(e)))
  pg.on('console',lambda msg:print(msg.type,msg.text[:120]) if msg.type in ('warning','error') else None)
  pg.add_init_script('window.events=[];window.Angers={message:s=>events.push(JSON.parse(s))}')
  pg.goto('https://appassets.androidplatform.net/index.html')
  until('window.events.some(e=>e[0]=="ready")')
  until("""(()=>{const c=document.getElementById('canvas')
    if(!document.getElementById('status').hidden)return false
    const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let n=0
    for(let i=0;i<px.length;i+=40)if(px[i]<115&&px[i+1]<140&&px[i+2]>px[i]+19)n++
    return n>c.width*c.height*.002
  })()""",timeout=60000)
  pg.wait_for_timeout(550)
  print(width,pg.evaluate('events.slice(-2)'),errors,flush=True)
  assert pg.locator('#canvas').bounding_box()['height']==height
  assert pg.locator('#panel').is_hidden()
  pg.screenshot(path=out/f'accueil-{width}.png')
  # Rotation réelle avec deux contacts, puis contrôles accessibles et retour nord.
  import math
  pg.evaluate("carte('settings',[true,false,{trams:true}]);carte('north')")
  until('Math.abs(events.filter(e=>e[0]=="center").at(-1)[1][5])<.001')
  pg.wait_for_timeout(300)
  for pitch in (True,False):
   pg.evaluate("p=>carte('tilt',p)",pitch)
   until('events.filter(e=>e[0]=="center").at(-1)[1][2]==='+str(pitch).lower())
   cdp=pg.context.new_cdp_session(pg)
   x0,y0=width/2,height/2
   before=pg.evaluate('events.filter(e=>e[0]=="center").at(-1)[1]')
   for i in range(10):
    ang=math.radians(7*i)
    dxy=(60*math.cos(ang),60*math.sin(ang))
    pts=[{'x':x0+n*dxy[0],'y':y0+n*dxy[1],'id':j+1} for j,n in enumerate([-1,1])]
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart' if not i else 'touchMove','touchPoints':pts})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   cdp.detach()
   pg.wait_for_timeout(700)
   after=pg.evaluate('events.filter(e=>e[0]=="center").at(-1)[1]')
   angle=math.degrees(after[5]);error=math.hypot((after[0]-before[0])*75250,(after[1]-before[1])*111195)
   print('rotation',width,pitch,round(angle,2),'pivot',round(error,3),'m',flush=True)
   assert abs(angle-63)<2 and error<3 and abs(after[4]/before[4]-1)<.025,(before,after)
   pg.evaluate("carte('turn',-Math.PI/6)")
   until('Math.abs(events.filter(e=>e[0]=="center").at(-1)[1][5]-33*Math.PI/180)<.035')
   pg.evaluate("carte('north')")
   until('Math.abs(events.filter(e=>e[0]=="center").at(-1)[1][5])<.001')

  until('events.some(e=>e[0]=="center" && !e[1][2])')
  route=json.loads((out/'itineraire.json').read_text()) if (out/'itineraire.json').exists() else [[-.56,47.469],[-.559,47.4698],[-.5581,47.4701]]
  pg.evaluate("r=>{carte('route',r);carte('goal',r[r.length-1]);carte('gps',[r[0],8,60,0,false,false])}",route)
  pg.wait_for_timeout(900)
  pg.screenshot(path=out/f'route-{width}.png')
  assert pg.evaluate("document.getElementById('mobile-track').getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(a=>a)")
  pg.touchscreen.tap(26,round(height*.51))
  until('events.some(e=>["pin","tap"].includes(e[0]))')
  pg.evaluate("carte('classic',true)")
  assert pg.locator('#panel').is_visible()
  pg.evaluate("carte('back');carte('walk','ralliement')")
  until('document.getElementById("walk").open')
  if width==390:
   until('document.getElementById("eye").width>340 && !document.getElementById("w-where").hidden',timeout=90000)
   pg.wait_for_timeout(1200)
   pg.screenshot(path=out/'promenade.png')
  pg.evaluate("carte('back')")
  assert pg.locator('#walk').is_hidden()
  pg.close()
  assert not errors,errors
  print('OK',width)
 b.close()
