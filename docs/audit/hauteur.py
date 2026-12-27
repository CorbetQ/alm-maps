"""Simule une WebView de hauteur CSS nulle malgré une surface native mesurée."""
import os
from visites import handle,origin,sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--disable-gpu','--disable-webgl'])
    page=b.new_page(viewport=dict(width=393,height=712),device_scale_factor=2.75,has_touch=True,is_mobile=True,locale='fr-FR')
    page.route('**/*',handle)
    errs=[]
    page.on('pageerror',lambda e: errs.append(str(e)))
    page.add_init_script('''
        Object.defineProperty(window,"innerHeight",{get:()=>0})
        window.nativePx=1959
        window.events=[]
        window.Angers={viewportHeight:()=>window.nativePx,message:s=>events.push(JSON.parse(s))}
    ''')
    page.goto(origin+'/index.html')
    def until(expr):
        for step in range(250):
            if page.evaluate(expr):return
            page.wait_for_timeout(160)
        raise TimeoutError(expr)
    until('events.some(e=>e[0]=="ready")')
    for w,h,px in [(393,712,1959),(393,448,1232),(767,320,880),(393,712,1959)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate('px=>{window.nativePx=px;atlasViewport()}',px)
        until(f'document.querySelector("#canvas").height==={h*2}')
        size=page.evaluate('''() => {
            const c=document.querySelector("#canvas")
            return [innerHeight,c.clientWidth,c.clientHeight,c.width,c.height]
        }''')
        print(b.version,px,'px',size)
        assert size==[0,w,h,w*2,h*2]
    page.evaluate("carte('classic',true)")
    until('document.querySelector("#panel").getBoundingClientRect().width>0')
    page.evaluate("carte('back');carte('walk','ralliement')")
    until('document.getElementById("walk").open && document.getElementById("eye").width>340 && !document.getElementById("w-where").hidden')
    assert page.evaluate('document.getElementById("walk").getBoundingClientRect().height')>=710
    page.evaluate("carte('back')")
    until('!document.getElementById("walk").open')
    assert not errs,errs
    print('Vue classique, promenade et retour en carte réussis.')
    b.close()
