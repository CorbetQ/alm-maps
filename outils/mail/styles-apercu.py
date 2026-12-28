"""Planche des 50 façades dessinées par le moteur, hors carte et hors connexion."""
import argparse
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('sortie', type=Path)
parser.add_argument('--chromium', help='Chemin de Chromium si installé par le système')
parser.add_argument('--atlas', type=Path, default=Path(__file__).resolve().parents[2] /
                    'app/src/main/assets/atlas')
args = parser.parse_args()
args.sortie.mkdir(parents=True, exist_ok=True)
root = args.atlas.resolve()


def module(route):
    url = route.request.url
    if url == 'http://localhost/':
        return route.fulfill(body='<body></body>', content_type='text/html')
    script = (root / url.removeprefix('http://localhost/')).resolve()
    if script.parent != root or script.suffix != '.js' or not script.is_file():
        return route.abort()
    route.fulfill(body=script.read_bytes(), content_type='text/javascript')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium, headless=True)
    page = browser.new_page()
    page.route('**/*', module)
    page.goto('http://localhost/')
    for debut in [1, 26]:
        png = page.evaluate("""async debut=>{
         const {styles}=await import('./styles-angers.js')
         const {peindre}=await import('./architecture.js')
         const c=document.createElement('canvas'),ctx=c.getContext('2d')
         c.width=1792;c.height=1236
         ctx.fillStyle='#153740';ctx.fillRect(0,0,c.width,c.height)
         ctx.fillStyle='#ffffff';ctx.font='bold 24px sans-serif'
         ctx.fillText('ANGERS LOIRE CARTE     /     FAÇADES     •     '+debut+' à '+(debut+24),24,44)
         ctx.fillStyle='#b4dcd1';ctx.textAlign='right';ctx.font='17px sans-serif'
         ctx.fillText('Quatre travées et deux niveaux pour comparer les détails à la même échelle',1768,42)
         ctx.textAlign='left'
         for(let i=0;i<25;i++){
          const s=styles[i+debut]
          ctx.save();ctx.translate(i%5*354+20,Math.floor(i/5)*232+66)
          peindre(ctx,336,184,s.mur,s,4,2,true,false,null,null)
          ctx.font='bold 16px sans-serif';ctx.fillStyle='#a5e8d0'
          ctx.fillText(String(s.id).padStart(2,'0'),0,208)
          ctx.fillStyle='#ffffff';ctx.font='15px sans-serif'
          ctx.fillText(s.nom,30,208,302)
          ctx.restore()
         }
         return c.toDataURL('image/png').split(',')[1]
        }""", debut)
        (args.sortie / f'styles-{debut:02}.png').write_bytes(base64.b64decode(png))
    browser.close()
