"""Contrôle du plan autonome et export des six vues, sur téléphone et ordinateur."""
from pathlib import Path
import shutil,sys
from playwright.sync_api import sync_playwright
d=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    navigateur=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for w,h in [(1270,896),(375,820)]:
        page=navigateur.new_page(viewport=dict(width=w,height=h),offline=True)
        erreurs=[]
        page.on('pageerror',lambda e:erreurs.append(str(e)))
        page.set_content((d/'Reseaux.html').read_text())
        page.set_default_timeout(4500)
        page.wait_for_selector('#dates button')
        for an in [1900,1950,1965,1980,2000,2010]:
            page.locator('#dates button',has_text=str(an)).click()
            page.wait_for_function('Array.from(document.querySelectorAll(".tile img")).every(v=>v.complete&&v.naturalWidth===560)')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
            assert str(an) in page.locator('#titre').inner_text()
            if w>600: page.screenshot(path=d/f'Carte-{an}.jpg',quality=94,full_page=True)
            elif an==1900: page.screenshot(path=d/'Reseaux-mobile.png',full_page=True)
            for i in range(6):
                page.locator('.tile').nth(i).click()
                page.wait_for_function('[...document.querySelectorAll("dialog img")].every(v=>v.complete&&v.naturalWidth===560)')
                assert str(an) in page.locator('dialog h2').inner_text()
                page.locator('#close').click()
            if an==1900:
                page.click('#tour')
                for i in range(2):
                    page.wait_for_function('[...document.querySelectorAll("dialog img")].every(v=>v.complete&&v.naturalWidth===560)')
                    if w>600:
                        page.locator('#detail').screenshot(path=d/f'Ralliement-{i}.png')
                    page.click('#desc button')
                page.click('#close')
                page.click('#sujets')
                for i in range(15):
                    page.locator('.tile').nth(i).click()
                    page.wait_for_function('[...document.querySelectorAll("dialog img")].every(v=>v.complete&&v.naturalWidth===560)')
                    page.click('#close')
                page.click('#sujets')
            page.click('[data-mode=tram]')
            assert page.locator('#lines').is_disabled()==(1950<=an<=2000)
            if w>600 and an in (1900,2010): page.screenshot(path=d/f'Tramway-{an}.jpg',quality=95,full_page=True)
            page.click('[data-mode=train]')
            page.select_option('#lines','std')
            assert page.locator('#info a').get_attribute('href').startswith('https://')
            page.click('#plus');page.click('#moins');page.click('#reset')
            page.click('#old');page.click('#old')
            page.click('[data-mode=tous]')
        assert not erreurs,erreurs
        print(w,'OK')
        page.close()
    navigateur.close()
