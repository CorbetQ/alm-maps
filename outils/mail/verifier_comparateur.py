"""Contrôle du fichier autonome dans Chromium hors connexion, mobile et bureau."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('page', type=Path)
parser.add_argument('--sortie', type=Path)
parser.add_argument('--partiel', action='store_true')
args=parser.parse_args()
assert args.page.stat().st_size<17_000_000
if args.sortie:
    args.sortie.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True) as browser:
        for w,h,name in [(390,844,'mobile'),(1366,850,'bureau'),(320,632,'compact')]:
            errors=[]
            p=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=w<600,
                locale='fr-FR',color_scheme='dark' if w==320 else 'light')
            p.set_default_timeout(60000)
            p.context.set_offline(True)
            p.on('pageerror',lambda e: errors.append(str(e)))
            # Le Chromium géré du banc de test désactive les URL file://.
            # Fournir le document en mémoire sans serveur et interdire tout réseau.
            url='http://127.0.0.1/comparateur.html'
            p.route(url,lambda r:r.fulfill(path=args.page,content_type='text/html'))
            p.on('request',lambda r: errors.append(r.url[:80]) if r.url!=url and r.url.startswith('http') else None)
            p.goto(url)
            assert not errors,errors
            p.locator('#status').wait_for(state='hidden')
            p.evaluate('document.fonts.ready')
            total=p.locator('#view option').count()
            assert not errors,errors
            assert total>1 and (args.partiel or total==31)
            def largeur():
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),name
            largeur()
            if args.sortie:
                p.screenshot(path=args.sortie/(name+'.png'))
            p.locator('#after').click()
            assert p.locator('#divider').get_attribute('aria-valuenow')=='0'
            p.locator('#before').click()
            assert p.locator('#divider').get_attribute('aria-valuenow')=='100'
            p.locator('#compare').click()
            p.locator('#divider').press('ArrowRight')
            assert p.locator('#divider').get_attribute('aria-valuenow')=='55'
            r=p.locator('#viewport').bounding_box()
            pt=[r['x']+r['width']*.7,r['y']+r['height']*.28]
            if w<600:
                p.touchscreen.tap(*pt)
            else:
                p.mouse.click(*pt)
            assert p.locator('#divider').get_attribute('aria-valuenow')=='70'
            p.locator('#plus').click()
            p.locator('#divider').press('Shift+ArrowLeft')
            assert p.evaluate("document.getElementById('new').style.transform.includes('-36px')")
            p.locator('#expand').click()
            largeur()
            p.keyboard.press('Escape')
            assert p.evaluate("!document.body.classList.contains('large')")
            p.locator('#back').click()
            assert p.locator('#view').input_value()==str(total-1)
            p.locator('#forward').click()
            assert p.locator('#view').input_value()=='0'
            for i in (range(total) if w==1366 else [0,min(15,total-1),total-1]):
                p.locator('#view').select_option(str(i))
                p.locator('#status').wait_for(state='hidden')
                assert p.evaluate('Array.from(document.images).every(i=>(i.naturalWidth===1053&&i.naturalHeight===650)||(i.naturalWidth===1054&&i.naturalHeight===622))')
                assert p.evaluate("document.querySelectorAll('#photos a').length>0 && [...document.querySelectorAll('#photos a')].every(a=>a.protocol==='https:')")
                assert 'NaN' not in p.locator('aside').inner_text()
                largeur()
            assert not errors,errors
            print(name,total,'cadrages, contrôles réussis',flush=True)
            p.close()
