"""Depuis l'onglet Explorer, visiter la nouvelle maquette sur l'APK installée."""
from time import sleep
from rapports_android import app_screen, tap, OUTPUT
from PIL import Image, ImageChops, ImageStat

def main():
    app_screen("Promenade", "rives")
    tap(app_screen("Explorer"))
    tap(app_screen("Architecture en 3D", "explorer"))
    tap(app_screen("Voir le bâtiment en 3D", "architecture"))
    app_screen("Promenade")
    sleep(9)
    app_screen("Plein écran", "iceparc")

    def centre(name):
        im = Image.open(OUTPUT / ("rapports-" + name + ".png")).convert("RGB")
        w, h = im.size
        return im.crop((w//8, h//5, 3*w//4, h//2))

    before, after = centre("rives"), centre("iceparc")
    difference = sum(ImageStat.Stat(ImageChops.difference(before, after)).mean)/3
    assert difference > 5 and len(after.getcolors(after.width*after.height))>250
    print("Visite de l’IceParc, différence moyenne des pixels", round(difference, 1))

if __name__ == "__main__":
    main()
