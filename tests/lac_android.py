"""Parcours tactiles des nouvelles pages, sans imposer la disponibilité des flux."""
from time import sleep
from rivieres_android import scroll
from rapports_android import APP,app_screen,tap,adb,capture,snapshot,wait,find

def back():
    adb('shell','input','keyevent','KEYCODE_BACK')
    sleep(.55)

def main():
    tap(app_screen('Explorer'))
    tap(app_screen('Demander à Anjou'))
    app_screen('Recherche locale · hors ligne','anjou')
    back()
    tap(scroll('Visites 3D'))
    app_screen('Piste olympique')
    sleep(2)
    tap(app_screen('Seconde piste','lac-piste'))
    tap(app_screen('Beaux-Arts'))
    tap(app_screen('1ᵉʳ étage'))
    sleep(1)
    app_screen('RDC','lac-musee')
    back()
    tap(scroll('Au fil du temps'))
    app_screen('Vue récente')
    sleep(3)
    app_screen('Vue récente','lac-ign')
    back()
    tap(scroll('Agenda et travaux'))
    app_screen('Repères sur la carte','lac-agenda')
    back()
    back()
    tap(app_screen('Réglages'))
    tap(scroll('Cartes hors ligne'))
    app_screen('Angers','lac-packs')
    back()
    back()
    app_screen('Promenade')

if __name__=='__main__':
    try: main()
    except Exception:
        try: capture('echec-lac',snapshot())
        finally: raise
