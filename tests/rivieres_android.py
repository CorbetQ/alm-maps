"""Ouverture des hauteurs, navigation dans les scénarios et sortie de simulation."""
from time import sleep
import re
from rapports_android import APP, adb, app_screen, bounds, capture, find, snapshot, tap, wait, plain

def scroll(label):
    w,h=map(int,re.findall(r'(\d+)x(\d+)',adb('shell','wm','size').decode())[-1])
    for _ in range(7):
        root=snapshot()
        target=find(root,{APP},label)
        if target is not None and bounds(target)[3]<.95*h:
            return target
        adb('shell','input','swipe',str(w//2),str(int(h*.76)),str(w//2),str(int(h*.39)),'380')
        sleep(.85)
    if target is not None:
        return target
    raise RuntimeError(label)

if __name__=="__main__":
    try:
        tap(app_screen('Couches et commandes'))
        tap(app_screen('Ouvrir les rivières et crues'))
        tap(app_screen('Stations','loire-crues'))
        app_screen('Hauteurs aux stations')
        def live(tree):
            labels=[plain(n.attrib.get('text','')) for n in tree.iter('node') if n.get('package')==APP]
            return any(re.search(r'[1-9]\d* stations? recentes? sur 10',s) for s in labels)
        if not live(snapshot()):
            tap(app_screen('Actualiser'))
        observed=wait('Au moins un relevé hydrométrique récent',live,75)
        capture('loire-stations',observed)
        print('Vigicrues Android', [n.get('text') for n in observed.iter('node') if 'sur 10' in n.get('text','')])

        tap(app_screen('Crues'))
        tap(scroll('Palier supérieur'))
        app_screen('Palier 2 sur 9','loire-seuils')
        tap(scroll('Voir la simulation'))
        sleep(4)
        app_screen('Quitter la simulation')
        sleep(2)
        tap(app_screen('Quitter la simulation','loire-simulation'))
        app_screen('Réglages')
    except Exception:
        capture('echec-loire',snapshot())
        raise
