"""Contrôle du moteur de production sur les huit dates et les 29 centres.

Lancer avec Python 3, Playwright et Chromium. Le serveur lit uniquement les
assets locaux. Les captures n'ont pas de contrôles Compose, testés sur AVD.
"""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'app/src/main/assets'
TERRITOIRE = json.loads((ASSETS / 'atlas/data/territoire.json').read_text())
ANNEES = [1900, 1925, 1950, 1965, 1980, 2000, 2010, 0]
HALLES = [-.55553, 47.47260]
GARE = [-.556748, 47.464512]
RALLIEMENT = [-.551815, 47.471181]


class Assets(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def controles(browser, url, sortie, communes, serie, sites, parcours=False, bourgs=False):
    viewport = {'width': 420, 'height': 390} if serie else {'width': 560, 'height': 520}
    page = browser.new_page(viewport=viewport, device_scale_factor=1)
    erreurs, mesures = [], []
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.on('response', lambda r: erreurs.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.add_init_script('window.Voyage={message:s=>(window.evenements??=[]).push(s)}')

    def observer(route):
        # Exposer les deux instances au test sans changer le rendu ni la caméra.
        source = route.fetch().text()
        repere = 'carte.chronologie=true'
        assert source.count(repere) == 1
        route.fulfill(body=source.replace(repere, 'window["atlas"+id]=carte;'+repere),
                      content_type='application/javascript')

    page.route('**/epoques.js', observer)

    def ouvrir():
        page.goto(url, timeout=90000)
        page.wait_for_function('!!window.vision', timeout=45000)

    def vue(nom, centre, an=1900, zoom=18.3, autre=-1, part=.5, angle=-.24):
        commande = dict(lat=centre[1], lon=centre[0], zoom=zoom, angle=angle,
                        volume=True, an=an, autre=autre, part=part, tram=True,
                        anime=True, rue=False)
        page.evaluate('v=>vision(v)', commande)
        page.wait_for_function('''()=>[atlasgauche,window.atlasdroite].every(m=>
            !m||m.el.hidden||(!m.hasWarned&&m.model.key&&m.model.key===m.model.viewKey()
            &&m.rendered3D&&!m.model.job&&!m.moving&&!m.model.loading&&!m.streets.pending&&!m.roads.pending))&&messageTemps.hidden''', timeout=120000)
        etats = page.evaluate('''()=>[atlasgauche,window.atlasdroite].filter(m=>m&&!m.el.hidden)
          .map(m=>({an:m.annee,vue:[m.X,m.Y,m.s,m.angle,m.pitch],objets:m.objs.length,
            triangles:m.model.detailStats?.triangles||0, manquantes:m.missing.size,
            ilots:m.objs.filter(f=>f.p.ilot).length,sols:m.streets.absent.length,
            routes:!!m.roads.loaded,decoupe:m.el.style.clipPath}))''')
        assert [m['an'] for m in etats] == ([an] if autre < 0 else [an, autre]), etats
        assert all(m['vue'] == etats[0]['vue'] and not m['manquantes'] for m in etats), etats
        assert all(m['routes'] and not m['sols'] for m in etats), etats
        if centre == HALLES:
            for m in etats:
                assert bool(m['ilots']) == (1900 <= m['an'] <= 1965), etats
        if autre>=0:
            assert f'{round(part*100)}%' in etats[1]['decoupe'], etats
        assert not erreurs, erreurs
        mesures.append(dict(capture=nom, **commande, vues=etats))
        if serie or parcours:
            page.screenshot(path=sortie/(nom+'.jpg'), quality=92, timeout=60000)
        else:
            page.screenshot(path=sortie/(nom+'.png'), timeout=60000)
        print(nom, [(m['an'], m['objets'], m['triangles']) for m in etats], flush=True)
        return etats[0]

    if parcours:
        for ident,_,_,point,zoom,angle,gauche,droite,_ in json.loads(
                Path(__file__).with_name('parcours_terrain.json').read_text()):
            ouvrir()
            for an in ANNEES:
                vue(f'{ident}-{an}',point,an=an,zoom=zoom,angle=angle)
            vue(f'{ident}-compare',point,an=gauche,autre=droite,zoom=zoom,angle=angle)
            vue(f'{ident}-inverse',point,an=droite,autre=gauche,zoom=zoom,angle=angle)
            if ident in ('est','ouest','haute','vallon','ligny'):
                # Le centre de cadrage peut être sur un trottoir préservé.
                # Comparer dans l'ancienne trémie, au même point des deux vues.
                sonde={'haute':[111,-826],'ligny':[-315,-201]}.get(ident)
                altitudes=page.evaluate('''p=>[atlasgauche,atlasdroite].map(m=>m.model.get(...(p||[m.X,m.Y])))''',sonde)
                ecart=(altitudes[1]-altitudes[0])*(-1 if ident=='vallon' else 1)
                assert ecart>1,(ident,altitudes)
                print(ident, 'altitudes après inversion', altitudes,flush=True)
        (sortie/'controle.json').write_text(json.dumps(mesures, indent=2)+'\n')
        page.close()
        return
    if sites:
        ouvrir()
        for nom,centre,an,zoom,angle,*autre in json.loads(sites.read_text()):
            vue(nom,centre,an=an,zoom=zoom,angle=angle,autre=autre[0] if autre else -1)
        (sortie/'controle.json').write_text(json.dumps(mesures, indent=2)+'\n')
        page.close()
        return
    if serie:
        villes = TERRITOIRE['cities']
        cadres={v['code']:(v['center'],16.95,-.24) for v in villes}
        if bourgs:
            sites_bourgs=json.loads(Path(__file__).with_name('sites_1925.json').read_text())
            cadres={code:(centre,zoom,angle) for code,centre,_,zoom,angle in sites_bourgs}
        assert len(villes)==len(cadres)==29
        for i, ville in enumerate(villes):
            fichier = sortie/(ville['code']+'.json')
            if fichier.exists():
                continue
            if i % 4 == 0 or not mesures:
                ouvrir()
            centre,zoom,angle=cadres[ville['code']]
            for an in ANNEES:
                vue(f"{ville['code']}-{an}", centre, an=an, zoom=zoom, angle=angle)
            fichier.write_text(json.dumps(mesures[-len(ANNEES):], indent=2)+'\n')
        page.close()
        return

    ouvrir()
    vue('ancien-avrille', TERRITOIRE['cities'][1]['center'], zoom=17)
    vue('avrille-1950', TERRITOIRE['cities'][1]['center'], zoom=17, an=1950)
    vue('avrille-actuel', TERRITOIRE['cities'][1]['center'], zoom=17, an=0)
    for an in ANNEES:
        etat = vue('halles-'+str(an or 'actuel'), HALLES, an=an, zoom=18.4)
        if an in [1900, 1925, 1950, 1965]:
            assert etat['triangles'] > 0, etat
    vue('partage', HALLES, zoom=18.4, autre=0)
    vue('inverse', HALLES, zoom=18.4, an=0, autre=1900, part=.31)
    vue('quais', [-.55531, 47.47411], zoom=17.55)
    vue('saint-serge', [-.550684, 47.477040], zoom=17.8)
    for an in ANNEES:
        gare = vue('saint-laud-'+str(an), GARE, an=an, zoom=17.7)
        if 1900 <= an <= 2000:
            assert gare['triangles']>0
    vue('ralliement', RALLIEMENT, angle=1.5)
    vue('partage-1925', RALLIEMENT, an=1900, autre=1925, zoom=18.6, angle=.82)
    vue('retour-1925', RALLIEMENT, an=1925, autre=1900, zoom=18.6, angle=.82)
    for service in ('I','IV','V','T','É','*'):
        page.evaluate('v=>vision(v)',dict(lat=RALLIEMENT[1], lon=RALLIEMENT[0],
                      an=1925, autre=-1, zoom=18.3, angle=1.5, volume=True,
                      part=.5, rue=False, tram=True, lignes={'1925':service}, anime=False))
        page.wait_for_function('''s=>atlasgauche.layers.millesime==='1925_'+s+'_false'
            &&atlasgauche.model.key===atlasgauche.model.viewKey()&&!atlasgauche.model.job''',
            arg=service,timeout=90000)
    for an in (1900,1925):
        page.evaluate('evenements.length=0')
        page.evaluate('v=>vision(v)', dict(lat=RALLIEMENT[1], lon=RALLIEMENT[0],
                       an=an, autre=-1, zoom=18.3, angle=1.5, volume=True,
                       part=.5, rue=True, tram=True, anime=True))
        page.wait_for_function('walk.open && eye.width>300 && !document.getElementById("w-message").textContent',
                               timeout=90000)
        page.wait_for_timeout(1700)
        page.screenshot(path=sortie/('balade.png' if an==1900 else 'balade-1925.png'), timeout=60000)
        page.locator('#w-back').click(timeout=60000)
        page.wait_for_function('evenements.some(s=>s.startsWith("retour "))')
        assert not erreurs, erreurs
    if communes:
        villes = TERRITOIRE['cities']
        assert len(villes) == 29
        for i, ville in enumerate(villes):
            if i % 6 == 0:
                ouvrir()
            vue(ville['code'], ville['center'], zoom=17)
    (sortie/'controle.json').write_text(json.dumps(mesures, indent=2)+'\n')
    page.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('sortie', type=Path)
    parser.add_argument('--communes', action='store_true')
    parser.add_argument('--serie', action='store_true',
                        help="Capturer chaque centre aux huit dates, dans un dossier vide pour un contrôle complet")
    parser.add_argument('--parcours',action='store_true',help="Vérifier et photographier les visites à chaque date")
    parser.add_argument('--sites', type=Path, help="Fichier de cadrages pour comparer les versions")
    parser.add_argument('--bourgs', action='store_true',help="Capturer les 29 repères aux huit dates")
    args = parser.parse_args()
    if args.bourgs and (args.sites or args.parcours or args.communes):
        parser.error("Les repères nécessitent une sortie indépendante.")
    args.sortie.mkdir(exist_ok=True, parents=True)
    with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Assets, directory=ASSETS)) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/atlas/epoques.html'
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=shutil.which('chromium'),
                                  args=['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'])
            controles(b, url, args.sortie, args.communes, args.serie or args.bourgs, args.sites, args.parcours, args.bourgs)
            b.close()
        server.shutdown()


if __name__ == '__main__':
    main()
