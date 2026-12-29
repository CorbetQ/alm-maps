"""Parcours de l'album autonome, ordinateur et téléphone sans connexion."""
import sys, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
z=Path(sys.argv[1])
with sync_playwright() as test:
    browser=test.chromium.launch(executable_path=shutil.which("chromium"))
    for w,h in [(1270,946),(375,820),(320,680)]:
        page=browser.new_page(viewport=dict(width=w,height=h),offline=True)
        erreurs=[]
        page.on('pageerror',lambda e:erreurs.append(str(e)))
        page.set_content((z/'Communes.html').read_text())
        assert page.locator('#liste option').count()==29
        for i in range(29):
            page.select_option('#liste',index=i)
            page.wait_for_function('''()=>['avant','apres','photo'].every(k=>document.getElementById(k).naturalWidth>0)''')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,i)
            assert page.locator('#url').get_attribute('href').startswith('https://')
        page.select_option('#liste',value='49020')
        page.click('#compare')
        page.focus('#part')
        page.keyboard.press('ArrowRight')
        assert page.locator('#limite').evaluate("e=>e.style.left")=='51%'
        page.click('#photo')
        assert page.locator('#zoom').is_visible()
        page.keyboard.press('Escape')
        page.click('#double')
        assert page.locator('#avantBloc').is_visible()
        page.click('#prev')
        page.click('#next')
        assert page.locator('#liste').input_value()=='49020'
        assert not erreurs,erreurs
        page.evaluate('window.scrollTo(0,0)')
        page.screenshot(path=z/f'Communes-{w}.jpg',quality=93,full_page=True)
        page.close()
        print(w, 'px · 29 vues et sources, commandes et zoom vérifiés')
    browser.close()
