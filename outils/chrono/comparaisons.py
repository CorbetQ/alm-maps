"""Galerie locale à partir des captures originales de deux révisions de l’atlas."""
from base64 import b64encode
from collections import Counter
import argparse
import csv
import json
from pathlib import Path
from io import BytesIO
import re
from PIL import Image, ImageChops

DOSSIER=Path(__file__).resolve().parent
RACINE=DOSSIER.parents[1]
DOC=RACINE/'versions/controles/Epoques'
TESTS=RACINE/'tests'
DATES=(1900,1950,1965,1980,2000,2010)

def lire(chemin):
    return json.loads(chemin.read_text(encoding='utf-8'))

def registre():
    notices={}
    for ligne in (DOC/'Disparus.md').read_text(encoding='utf-8').splitlines():
        champs=[x.strip() for x in ligne.strip('|').split('|')]
        if len(champs)!=6 or not re.fullmatch(r'[a-z][0-9]+-[0-9]+',champs[1]):continue
        point=re.search(r'x=([-0-9.]+)&y=([-0-9.]+)',champs[3])
        if point:
            notices[champs[1]]=([float(t) for t in point.groups()],champs[-1])
    return notices

def produire(base,cible,partiel=False,jpeg=None):
    villes={v['code']:v['name'] for v in lire(RACINE/'app/src/main/assets/atlas/data/territoire.json')['cities']}
    notices=registre()
    volumes=lire(DOSSIER/'disparus.json')
    sols={(d['insee'],int(d['visite'])):d for d in csv.DictReader(
        (DOC/'Plateformes.csv').read_text(encoding='utf-8-sig').splitlines(),delimiter=';')}
    periodes={code:an for code,_,an,_,_ in lire(TESTS/'disparus_vues.json')}
    images=[]
    index={}
    sites=[]
    controle={}
    memes=[]
    absents=[]
    def image(p):
        bloc=p.read_bytes()
        mime='png' if p.suffix=='.png' else 'jpeg'
        if jpeg and mime=='png':
            # Optimiser uniquement la copie intégrée, aux dimensions d’origine.
            buffer=BytesIO()
            with Image.open(p)as im:
                im.convert('RGB').save(buffer,'JPEG',quality=jpeg,optimize=True)
            mime='jpeg'
            bloc=buffer.getvalue()
        if bloc not in index:
            index[bloc]=len(images)
            images.append(f'data:image/{mime};base64,'+b64encode(bloc).decode('ascii'))
        return index[bloc]
    def paire(theme,id,an,point,ext='png'):
        chemins=[]
        for etat in ('avant','apres'):
            dossier=base/f'{etat}-{theme}'
            p=dossier/f'{id}.{ext}'
            if partiel and not p.is_file():
                absents.append(id)
                return None
            if dossier not in controle:
                ctl=dossier/'controle.json'
                controle[dossier]={x['capture']:x for x in lire(ctl)} if ctl.exists() else {}
            if not partiel:
                v=controle[dossier][id]
                assert v['an']==an and v['autre']==-1 and v['volume']
                assert abs(v['lon']-point[0])<1e-6 and abs(v['lat']-point[1])<1e-6
                if etat=='avant':camera=v['vues'][0]['vue']
                else:assert v['vues'][0]['vue']==camera,(id,camera,v['vues'][0]['vue'])
            chemins.append(p)
        with Image.open(chemins[0])as a,Image.open(chemins[1])as b:
            assert a.size==b.size and a.width*13==a.height*14,(id,a.size,b.size)
            egaux=ImageChops.difference(a.convert('RGB'),b.convert('RGB')).getbbox() is None
        gauche,droite=map(image,chemins)
        egaux=egaux or gauche==droite
        if egaux:memes.append(f'{theme}/{id}')
        return [gauche,droite,egaux]
    bat={}
    for nom,pt,an,_,_ in lire(base/'communes.json'):
        code=nom.split('-')[0]
        if code not in bat:
            lot=min((v for v in volumes if v['code']==code),
                    key=lambda v:sum((x-y)**2 for x,y in zip(notices[v['ref']][0],pt)))
            point,texte=notices[lot['ref']]
            assert max(abs(x-y)for x,y in zip(pt,point))<.00001
            type_lot={'bassin':'Bassin','cuve':'Cuve','barre':'Bâtiment allongé',
                      'logis':'Maison','annexe':'Annexe','serre':'Serre',
                      'nef':'Halle à plusieurs travées','plat':'Bâtiment à toit plat',
                      'zinc':'Bâtiment à couverture claire','rouille':'Bâtiment à couverture ocre'}
            bat[code]=dict(id='bati-'+code,g=0,c=villes[code],n=type_lot[lot['type']],
                           p=pt,d=periodes[code],a=lot['debut'],b=lot['dernier'],
                           h=lot['h'],t=texte,v={})
        rendu=paire('immeubles',nom,an,pt,'jpg')
        if rendu:bat[code]['v'][an]=rendu
    sites.extend(v for v in bat.values() if v['d'] in v['v'])
    for code,pt,an,_,_ in lire(TESTS/'cadrages_plateformes.json'):
        rendu=paire('plateformes',code,an,pt)
        if not rendu:continue
        ligne=sols[code,an]
        sites.append(dict(id='sol-'+code,g=1,c=villes[code],n='Terrain avant les constructions',
                          p=pt,d=an,ecart=ligne['ecart_max_m'],
                          t='Les anciens champs retrouvent une pente estimée à partir des terrains voisins. Les indices viennent des vues aériennes et des dates des constructions.',v={an:rendu}))
    for id,commune,nom,pt,_,_,an,_,texte in lire(DOC/'Routes.json'):
        rendu=paire('routes',id,an,pt)
        if rendu:sites.append(dict(id=id,g=2,c=commune,n=nom,p=pt,d=an,t=texte,v={an:rendu}))
    total=sum(len(v['v'])for v in sites)
    if not partiel:
        assert len(sites)==108 and total==253 and all(set(v['v'])==set(DATES)for v in bat.values())
        assert len(set(s['id']for s in sites))==len(sites)
    def serie(obj):
        return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    html=(DOSSIER/'comparaisons.html.in').read_text(encoding='utf-8')
    cible.write_text(html.replace('__SITES__',serie(sites)).replace('__IMAGES__',serie(images)),
                     encoding='utf-8')
    print(cible,total,'comparaisons',len(images),'fichiers distincts',cible.stat().st_size,'octets')
    print('Identiques',len(memes),Counter(n.split('/')[0] for n in memes))
    print(*memes,sep='\n')
    if partiel:print(len(absents),'incomplètes')

def verifier(fichier):
    """Chargement local des 253 paires et parcours des contrôles sans réseau externe."""
    from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
    import shutil
    from threading import Thread
    from playwright.sync_api import sync_playwright
    class Page(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path!='/':
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(fichier.stat().st_size))
            self.end_headers()
            with fichier.open('rb') as f:shutil.copyfileobj(f,self.wfile)
        def log_message(self,*args):pass
    with ThreadingHTTPServer(('127.0.0.1',0),Page)as serveur,sync_playwright()as pw:
        Thread(target=serveur.serve_forever,daemon=True).start()
        navigateur=pw.chromium.launch(executable_path=shutil.which('chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        try:
            for w,h in [(390,844),(1240,880)]:
                erreurs=[]
                page=navigateur.new_page(viewport=dict(width=w,height=h),is_mobile=w<500,has_touch=w<500)
                page.set_default_timeout(12000)
                page.on('pageerror',lambda e:erreurs.append(str(e)))
                page.goto(f'http://127.0.0.1:{serveur.server_port}/')
                page.context.set_offline(True)
                page.wait_for_function('document.getElementById("droite").naturalWidth>0')
                assert page.evaluate('vues.length')==253
                assert page.evaluate('sites.length')==108
                if w>500:
                    page.evaluate("""async()=>{
                      for(let i=0;i<images.length;i+=8){
                        await Promise.all(images.slice(i,i+8).map(async url=>{
                          const image=new Image()
                          image.src=url
                          await image.decode()
                          if(!image.naturalWidth)throw Error('Image vide')
                        }))
                      }
                    }""")
                page.click('#suivant')
                page.click('#liste')
                page.fill('#recherche','ecuille')
                page.click('#villes button')
                assert page.inner_text('#titre')=='Écuillé'
                page.click('#annees button')
                page.click('[data-g="1"]')
                page.click('[data-g="2"]')
                page.click('[data-part="0"]')
                assert page.input_value('#curseur')=='0'
                page.click('[data-part="100"]')
                assert page.input_value('#curseur')=='100'
                page.click('#theme')
                page.click('[data-part="50"]')
                page.focus('#curseur')
                page.keyboard.press('ArrowRight')
                assert page.input_value('#curseur')=='51'
                assert page.evaluate('document.body.scrollWidth')<=w
                assert not erreurs,erreurs
                print('Galerie locale vérifiée',w,h)
                page.close()
        finally:
            navigateur.close()
            serveur.shutdown()

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('dossier',type=Path)
    args.add_argument('--sortie',type=Path)
    args.add_argument('--partiel',action='store_true',help='Prévisualisation locale pendant les rendus.')
    args.add_argument('--jpeg',type=int,help='Qualité JPEG des copies des PNG intégrées à la galerie.')
    args.add_argument('--verifier',action='store_true',help='Tests locaux Playwright puis interaction hors ligne.')
    a=args.parse_args()
    if a.jpeg is not None and not 1<=a.jpeg<=100:args.error('Qualité attendue entre 1 et 100')
    if a.partiel and a.verifier:args.error('Vérification réservée à la galerie complète')
    cible=a.sortie or a.dossier/'Comparaisons.html'
    produire(a.dossier,cible,a.partiel,a.jpeg)
    if a.verifier:verifier(cible)
