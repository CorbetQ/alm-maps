"""Contrôle du plan autonome et des 71 comparaisons, sur téléphone et ordinateur."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

d=Path(sys.argv[1]).resolve()
years=[1900,1925,1950,1965,1980,2000,2010]
charge='sel=>[...document.querySelectorAll(sel)].every(v=>v.complete&&v.naturalWidth===560&&v.naturalHeight===520)'


def verifier(page,an,taille=6):
    page.wait_for_function(charge,arg='.tile img')
    assert page.locator('.tile').count()==taille
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert str(an) in page.locator('#titre').inner_text()
    for i in range(taille):
        page.locator('.tile').nth(i).click()
        page.wait_for_function(charge,arg='dialog img')
        assert str(an) in page.locator('dialog h2').inner_text()
        assert page.evaluate('detail.scrollWidth<=detail.clientWidth')
        if i==0:
            page.locator('#locate').click()
            assert page.evaluate('repere!==null')
            page.locator('#reset').click()
        else:
            page.locator('#close').click()


with sync_playwright() as pw:
    navigateur=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for w,h in [(1270,896),(375,820)]:
        page=navigateur.new_page(viewport=dict(width=w,height=h),offline=True)
        erreurs=[]
        page.on('pageerror',lambda e:erreurs.append(str(e)))
        page.on('request',lambda r:erreurs.append(r.url[:140]) if r.url.startswith('http') else None)
        page.set_content((d/'Reseaux.html').read_text())
        page.set_default_timeout(6000)
        page.wait_for_selector('#dates button')
        assert page.locator('#dates button').count()==7
        assert page.evaluate('an===1925&&Object.keys(data.photos).length===71')
        for an in years:
            page.locator('#dates button',has_text=str(an)).click()
            page.wait_for_function(charge,arg='.tile img')
            if w>600: page.screenshot(path=d/f'Carte-{an}.jpg',quality=94,full_page=True)
            elif an==1925: page.screenshot(path=d/'Reseaux-mobile.png',full_page=True)
            verifier(page,an)
            if an==1900:
                page.click('#tour')
                for i in range(2):
                    page.wait_for_function(charge,arg='dialog img')
                    if w>600:
                        page.locator('#detail').screenshot(path=d/f'Ralliement-{i}.png')
                    page.click('#angle')
                page.click('#close')
                page.click('#sujets')
                verifier(page,an,15)
                page.click('#sujets')
            page.click('[data-mode=tram]')
            assert page.locator('#lines').is_disabled()==(1950<=an<=2000)
            if w>600 and an in (1900,1925,2010):
                page.screenshot(path=d/f'Tramway-{an}.jpg',quality=95,full_page=True)
            if an==1925:
                verifier(page,an)
                assert page.locator('#lines option').count()==6
                page.select_option('#lines','V')
                assert '1925' in page.locator('#info').inner_text()
            page.click('[data-mode=train]')
            if an==1925:
                verifier(page,an)
                for ident in ['loire','beaupreau','cande','gare-laud','gare-maitre']:
                    page.select_option('#lines',ident)
                    assert page.locator('#info a').get_attribute('href').startswith('https://')
                # Une gare reste accessible par la carte comme par la liste.
                page.select_option('#lines','')
                x,y=page.evaluate("projet(visibles().find(l=>l.id==='gare-maitre').centre)")
                page.locator('canvas').click(position={'x':x,'y':y})
                assert page.locator('#lines').input_value()=='gare-maitre'
                if w>600: page.screenshot(path=d/'Gares-1925.jpg',quality=93,full_page=True)
            page.select_option('#lines','std')
            assert page.locator('#info a').get_attribute('href').startswith('https://')
            page.click('#plus');page.click('#moins');page.click('#reset')
            page.click('#old');page.click('#old')
            page.click('[data-mode=tous]')
        assert not erreurs,erreurs
        print(w,'OK',flush=True)
        page.close()
    navigateur.close()
