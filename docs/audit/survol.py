"""Contrôle du chargement en vue inclinée des 29 centres de commune."""
from visites import handle,origin,sync_playwright,atlas
from pathlib import Path
import json,csv,sys
out=Path('verification/communes')
out.mkdir(exist_ok=True,parents=True)
cities=json.loads((atlas/'data/territoire.json').read_text())['cities']
if len(sys.argv)>1:cities=cities[int(sys.argv[1])::int(sys.argv[2])]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--disable-gpu','--disable-webgl'])
    page=b.new_page(viewport=dict(width=548,height=396),device_scale_factor=1.5,has_touch=True,is_mobile=True,locale='fr-FR')
    page.route('**/*',handle)
    errs=[]
    page.on('pageerror',lambda e: errs.append(str(e)))
    page.on('requestfailed',lambda r: errs.append(r.url) if r.failure!='net::ERR_ABORTED' else None)
    page.add_init_script('window.events=[];window.Angers={message:s=>events.push(JSON.parse(s))}')
    page.goto(origin+'/index.html')
    def until(expr):
        for step in range(220):
            if page.evaluate(expr):return
            page.wait_for_timeout(160)
        raise TimeoutError(expr)
    until('events.some(e=>e[0]=="ready")')
    page.evaluate("carte('settings',[true,false,{trams:false}])")
    for city in cities:
        latlon=city['center']
        page.evaluate("v=>{window.events=[];carte('view',v)}",[latlon,1.42,.34,.81,True])
        until('events.some(e=>e[0]=="center" && e[1][2]) && document.querySelector("#status").hidden')
        page.wait_for_timeout(550)
        until('document.querySelector("#status").hidden')
        end=page.evaluate('events.filter(e=>e[0]=="center").at(-1)[1]')
        colors=page.evaluate('''() => {
            const c=document.querySelector("#canvas"),d=document.createElement("canvas")
            d.width=150;d.height=100
            const g=d.getContext('2d')
            g.drawImage(c,0,0,150,100)
            return new Set(new Uint32Array(g.getImageData(0,0,150,100).data.buffer)).size
        }''')
        page.screenshot(path=out/(city['code']+'.jpg'),quality=88)
        item=dict(code=city['code'],commune=city['name'],affichee=end[3],inclinee=end[2],echelle=end[4],couleurs=colors,erreurs=len(errs),ecart=max(abs(end[i]-latlon[i]) for i in [0,1]))
        print(item)
        (out/(city['code']+'.json')).write_text(json.dumps(item,ensure_ascii=False))
        if errs:print(errs[:5])
        errs.clear()
    b.close()
for city in cities:
    item=json.loads((out/(city['code']+'.json')).read_text())
    assert item['erreurs']==0 and item['couleurs']>100 and item['inclinee'] and item['ecart']<.00001,item
