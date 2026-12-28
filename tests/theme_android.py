"""Contrôle du sélecteur d’apparence et des quatre onglets dans l’APK installée."""
from time import sleep
from PIL import Image, ImageStat
from rapports_android import adb, app_screen, tap, OUTPUT


def back():
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    sleep(.55)


def brightness(name):
    with Image.open(OUTPUT / ("rapports-" + name + ".png")) as im:
        w, h = im.size
        zone = im.crop((w*.04, h*.14, w*.96, h*.72)).convert('L')
        return ImageStat.Stat(zone).median[0]


def run():
    tap(app_screen("Réglages"))
    tap(app_screen("Sombre"))
    app_screen("Clair", "sombre-options")
    back()
    app_screen("Promenade")
    sleep(3)
    tap(app_screen("Explorer", "sombre-carte"))
    app_screen("Architecture en 3D", "sombre-explorer")
    tap(app_screen("Trajet"))
    app_screen("Inverser le trajet", "sombre-trajet")
    tap(app_screen("Favoris"))
    # Seule la barre donne accès à la carte depuis les favoris.
    tap(app_screen("Carte", "sombre-favoris"))
    tap(app_screen("Réglages"))
    assert brightness("sombre-options") < 110, "Le fond est resté clair"
    tap(app_screen("Clair"))
    app_screen("Sombre", "clair-options")
    assert brightness("clair-options") > 180, "Le fond est resté sombre"
    tap(app_screen("Système"))
    back()
    app_screen("Promenade", "systeme")
    print("Sombre, Clair et Système vérifiés sur Android.")


if __name__ == "__main__":
    run()
