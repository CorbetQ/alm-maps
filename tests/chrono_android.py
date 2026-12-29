"""Parcours via ADB sur l'édition de test, écran 630 × 1220 à 240 dpi."""
import time
from pathlib import Path
import xml.etree.ElementTree as ET
import rapports_android as api
from rapports_android import adb, tap, app_screen, snapshot

api.APP = 'fr.angersloire.carte.temps'
out = Path('verification')
out.mkdir(exist_ok=True)


def clic(nom):
    print(nom, flush=True)
    tap(app_screen(nom))


def photo(nom, secondes=1):
    time.sleep(secondes)
    (out / (nom + '.png')).write_bytes(adb('exec-out', 'screencap', '-p'))
    if nom != "dernier-ecran":
        return
    try:
        ET.ElementTree(snapshot()).write(out / (nom + '.xml'), encoding='utf-8')
    except Exception as exc:
        print(exc)


def glisser(x, y, x1, y1):
    adb('shell', 'input', 'swipe', str(x), str(y), str(x1), str(y1), '850')
    time.sleep(.65)


def visiter(nom):
    clic('Archives')
    app_screen('Sites historiques en 3D')
    # La liste est plus haute que l'écran du Pixel 5. Garder la cible hors
    # de la zone coupée par le bas de la boîte de dialogue.
    for _ in range(10):
        bouton=api.find(snapshot(),{api.APP},nom)
        if bouton is not None:
            x,y,r,b=api.bounds(bouton)
            if b-y>=18 and b<1125:
                tap(bouton)
                app_screen('Passer en 2D')
                return
        glisser(360,934,360,567)
    raise AssertionError('Site absent de la liste '+nom)


def controle():
    adb('logcat', '-c')
    adb('shell', 'am', 'start', '-W', '-n', api.APP+'/fr.angersloire.carte.MainActivity', timeout=60)
    def accueil(tree):
        # Sur AOSP le lanceur peut tarder après le changement de densité.
        # Ne jamais acquitter un blocage de l’application sous test.
        titre = api.find(tree, {'android'}, "Quickstep isn't responding")
        if titre is not None:
            bouton = api.find(tree, {'android'}, 'Wait')
            if bouton is not None:
                print("Attente du lanceur Android", flush=True)
                tap(bouton)
            return False
        return api.find(tree, {api.APP}, 'Comparer') is not None
    api.wait("Carte temporelle", accueil, seconds=75)
    api.wait("Atlas prêt",lambda t: api.find(t,{api.APP},'IGN · OSM · BDNB') is not None,seconds=130)
    app_screen('Passer en 2D')
    photo('01-ralliement-3d', 6)
    clic('Tram 1925')
    app_screen('Tramway de 1925')
    clic('Place du Ralliement')
    clic('1900')
    clic('Comparer')
    app_screen('Vue récente')
    photo('02-comparaison', 10)
    barre = 'Part de la vue de gauche'
    avant = api.bounds(app_screen(barre))
    x = (avant[0]+avant[2])//2
    glisser(x, 615, x+125, 615)
    apres = api.bounds(app_screen(barre))
    assert apres[0] > avant[0]+45, (avant, apres)
    clic('Inverser les époques')
    photo('03-inversion',5)
    clic('Vue récente')
    clic('2010')
    photo('04-2010', 5)
    clic('Inverser les époques')
    clic('Vue simple')
    clic('Balade')
    photo('05-pieton', 14)
    glisser(445, 538, 150, 560)
    photo('06-pivoter',4)
    adb('shell','input','keyevent','4')
    app_screen('Comparer')
    clic('Tram 1900')
    photo('07-lignes')
    clic('Tout le réseau')
    photo('08-reseau', 6)
    clic('Tram 1900')
    clic('Place du Ralliement')
    clic('Passer en 2D')
    app_screen('Passer en 3D')
    clic('Passer en 3D')
    glisser(230, 618, 115, 738)
    clic('Zoom avant')
    photo('09-zoom', 4)
    clic('Recentrer sur la carte de départ')
    clic('1950')
    photo('10-1950', 4)
    clic('1965')
    photo('11-1965', 4)
    clic('2000')
    photo('12-2000', 4)
    clic('Chercher un lieu ou une commune')
    app_screen('Communes')
    photo('13-communes')
    clic('Fermer')
    clic('Sources et mode d’emploi')
    photo('14-sources')
    clic('Fermer')
    for i, site in enumerate(['Halles de la République','Cirque-théâtre · place Molière',
                                'Ancienne gare Saint-Laud','Ancienne gare Saint-Serge']):
        visiter(site)
        photo('maquette-'+str(i), 6)
        if i==2:
            clic('1950')
            photo('saint-laud-1950', 6)
            clic('1965')
            photo('saint-laud-1965', 6)
            clic('2000')
            photo('saint-laud-2000', 6)
    clic('Comparer')
    photo('16-gare', 6)
    clic('Vue simple')
    clic('Tram 1900')
    app_screen('Tramway de 1900')
    photo('17-lignes', .25)
    clic('I · Génie – place Ney')
    app_screen('1900 · I')
    photo('18-branche', 6)
    clic('Recentrer sur la carte de départ')
    clic('1900 · I')
    clic('Place du Ralliement')
    photo('19-retour', 5)
    for site,cle in [('Kiosque du Mail','mail'),('Abattoirs du Front de Maine','blitz'),
                     ('Aérodrome d’Angers-Avrillé','avion'),('Monthibert · puits 7','ardoise')]:
        visiter(site)
        photo('site-'+cle, 6)
    assert adb('shell', 'pidof', api.APP).strip()
    print("Navigation libre, tramway, comparaison et volumes vérifiés")


if __name__ == '__main__':
    try:
        controle()
    finally:
        photo('dernier-ecran', 0)
        log = adb('logcat', '-d', '-v', 'brief', 'AndroidRuntime:E', 'ActivityManager:E', 'AtlasTemps:W', 'libc:F', '*:S')
        (out/'journal.txt').write_bytes(log[-18000:])
        print(log[-1300:].decode(errors='replace'))
        assert b'AtlasTemps' not in log and b'FATAL EXCEPTION' not in log and b'ANR in '+api.APP.encode() not in log
