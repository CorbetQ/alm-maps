"""Vérifie le comparateur autonome avec Chromium sur deux formats d'écran."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).resolve()
url = "https://galerie.invalid/comparaison.html"
with sync_playwright() as pw:
    navigateur = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for largeur, palette in [(360, 'dark'), (1180, 'light')]:
        page = navigateur.new_page(viewport=dict(width=largeur, height=860), color_scheme=palette)
        erreurs = []
        page.on("pageerror", lambda e: erreurs.append(str(e)))
        page.route("**/*", lambda r: r.fulfill(path=html) if r.request.url == url else r.abort())
        page.goto(url)
        assert page.locator('#lieu option').count() == 31
        assert page.locator('#a').input_value() == "1900" and page.locator('#b').input_value() == "0"
        page.screenshot(path=html.with_name('galerie-'+palette+'.png'), full_page=True)
        page.locator('#curseur').press('ArrowRight')
        assert page.locator('#curseur').input_value() == '51'
        page.select_option('#a', '1965')
        page.select_option('#b', '1950')
        page.click('#inverse')
        assert page.locator('#avant').inner_text() == '1950'
        assert page.locator('#apres').inner_text() == '1965'
        # Parcourir les images incorporées, y compris les caractères accentués.
        nb = page.evaluate("""async () => {
          let count=0
          for (let i=0; i<31; i++) {
            lieu.value=String(i)
            lieu.dispatchEvent(new Event('change'))
            if (document.documentElement.scrollWidth>innerWidth) throw new Error(el('titre').textContent)
            for(const opt of a.options) {
              a.value=opt.value
              a.dispatchEvent(new Event('change'))
              await Promise.all([el('gauche').decode(),el('droite').decode()])
              if(a.value===b.value || !el('gauche').naturalWidth) throw new Error(el('titre').textContent)
              count++
            }
          }
          return count
        }""")
        assert nb == 217 and not erreurs, (nb, erreurs)
        print(largeur, palette, nb, 'vues lisibles')
        page.close()
    navigateur.close()
