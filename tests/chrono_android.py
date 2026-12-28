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
    photo('01-1950', 5)
    clic('1900')
    app_screen('Tram 1900')
    photo('02-1900', 3)
    clic('Tram 1900')
    photo('03-lignes')
    clic('Tout le réseau')
    photo('04-reseau', 2)
    app_screen('Archives · 9')
    clic('Tram 1900')
    clic('Place du Ralliement')
    photo('05-ralliement', 2)
    clic('Comparer')
    app_screen('Vue récente')
    photo('06-comparaison', 4)
    barre = 'Part de la vue de gauche'
    avant = api.bounds(app_screen(barre))
    x = (avant[0]+avant[2])//2
    glisser(x, 615, x+125, 615)
    apres = api.bounds(app_screen(barre))
    assert apres[0] > avant[0]+45, (avant, apres)
    clic('Inverser les époques')
    photo('07-inversion')
    clic('Vue récente')
    clic('2010')
    photo('08-2010', 3)
    clic('Passer en 3D')
    app_screen('Passer en 2D')
    photo('09-volumes', 5)
    glisser(230, 618, 115, 738)
    clic('Zoom avant')
    photo('10-promenade', 3)
    clic('Passer en 2D')
    clic('Vue simple')
    clic('Archives')
    app_screen('Archives municipales')
    photo('11-archives')
    clic('Fermer')
    clic('Chercher un lieu ou une commune')
    app_screen('Communes')
    photo('12-communes')
    clic('Fermer')
    clic('Recentrer sur la carte de départ')
    clic('2010')
    clic('1965')
    clic('Sources et mode d’emploi')
    photo('13-ign')
    clic('Fermer')
    photo('14-1965', 2)
    clic('1965')
    clic('2000')
    photo('15-2000', 2)
    for i, site in enumerate(['Halles de la République','Cirque-théâtre · place Molière',
                                'Ancienne gare Saint-Laud','Ancienne gare Saint-Serge']):
        clic('Archives')
        clic(site)
        app_screen('Passer en 2D')
        photo('maquette-'+str(i), 3)
    clic('Comparer')
    photo('16-gare', 2)
    clic('Vue simple')
    clic('Tram 1900')
    app_screen('Tramway de 1900')
    photo('17-lignes', .25)
    clic('I · Génie – place Ney')
    app_screen('Tram · I')
    photo('18-branche', 2)
    assert adb('shell', 'pidof', api.APP).strip()
    print("Navigation libre, tramway, comparaison et volumes vérifiés")


if __name__ == '__main__':
    try:
        controle()
    finally:
        photo('dernier-ecran', 0)
        log = adb('logcat', '-d', '-v', 'brief', 'AndroidRuntime:E', 'ActivityManager:E', 'libc:F', '*:S')
        (out/'journal.txt').write_bytes(log[-18000:])
        print(log[-1300:].decode(errors='replace'))
        assert b'FATAL EXCEPTION' not in log and b'ANR in '+api.APP.encode() not in log
