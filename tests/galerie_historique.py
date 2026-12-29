"""Vérifie le comparateur autonome avec Chromium sur deux formats d'écran."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).resolve()
# Servir uniquement le document autonome de test.
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import threading
class Galerie(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path!='/comparaison.html':
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-type','text/html; charset=utf-8')
        self.end_headers()
        with html.open('rb') as f:
            shutil.copyfileobj(f,self.wfile)
    def log_message(self,*args):
        pass
serveur=ThreadingHTTPServer(('127.0.0.1',0),Galerie)
threading.Thread(target=serveur.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{serveur.server_port}/comparaison.html'
sites = len(sys.argv)>2 and sys.argv[2].isdecimal()
total = int(sys.argv[2]) if sites else 31 + 8*("--parcours" in sys.argv) + 29*("--bourgs" in sys.argv)
with sync_playwright() as pw:
    navigateur = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for largeur, palette in [(360, 'dark'), (1180, 'light')]:
        page = navigateur.new_page(viewport=dict(width=largeur, height=860), color_scheme=palette)
        erreurs = []
        page.on("pageerror", lambda e: erreurs.append(str(e)))
        page.route("**/*", lambda r: r.continue_() if r.request.url == url else r.abort())
        page.goto(url)
        assert page.locator('#lieu option').count() == total
        debut,fin=('Avant','Après') if sites else ('1925','0')
        assert page.locator('#a').input_value() == debut and page.locator('#b').input_value() == fin
        page.screenshot(path=html.with_name(html.stem+'-'+palette+'.png'), full_page=True)
        page.locator('#curseur').press('ArrowRight')
        assert page.locator('#curseur').input_value() == '51'
        if not sites:
            debut,fin='1965','1950'
            page.select_option('#a',debut)
            page.select_option('#b',fin)
        page.click('#inverse')
        assert page.locator('#avant').inner_text() == fin
        assert page.locator('#apres').inner_text() == debut
        # Parcourir les images incorporées, y compris les caractères accentués.
        nb = page.evaluate("""async () => {
          let count=0
          for (let i=0; i<lieux.length; i++) {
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
        assert nb == (total*2 if sites else total*8) and not erreurs, (nb, erreurs)
        print(largeur, palette, nb, 'vues lisibles')
        page.close()
    navigateur.close()
serveur.shutdown()
serveur.server_close()
