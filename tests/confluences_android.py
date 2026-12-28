"""Contrôle du cycle solaire forcé et du panneau de suivi sur l’APK installée."""
from io import BytesIO
from time import sleep
from PIL import Image, ImageStat
from rapports_android import APP, OUTPUT, REMOTE, adb, app_screen, capture, find, tap, wait, snapshot, plain


def back():
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    sleep(.55)


def light(name):
    tap(app_screen("Couches et commandes"))
    tap(app_screen(name))
    back()
    app_screen("Promenade")
    sleep(6)
    raw = adb("exec-out", "screencap", "-p")
    (OUTPUT / f"confluences-{name}.png").write_bytes(raw)
    im = Image.open(BytesIO(raw)).convert("L")
    w, h = im.size
    area = im.crop((w//8, h//3, 3*w//4, 3*h//5))
    return ImageStat.Stat(area).mean[0]


def check():
    day, night = light("Jour"), light("Nuit")
    print("Luminosité Android en plein jour et de nuit", round(day, 1), round(night, 1))
    assert day > night + 12, "La lumière de la carte n’a pas changé"
    tap(app_screen("Couches et commandes"))
    tap(app_screen("Auto"))
    tap(app_screen("Suivre une rame"))
    # Vérifier la liste après la première réponse, que le flux Irigo soit
    # disponible ou que l’atlas utilise les horaires simulés.
    def summary(tree, name):
        return next((line for n in tree.iter("node") for attr in ("text", "content-desc")
                     for line in n.get(attr, "").splitlines()
                     if plain(line).startswith(plain(name)+" ") and "rame" in line.lower()
                     or plain(line).startswith(plain(name)+" aucun releve")), None)

    tree = wait("Suivi des tramways", lambda t: summary(t, "Toutes les lignes")
                and find(t, {APP}, "B") is not None and find(t, {APP}, "C") is not None)
    capture("suivi-toutes", tree)
    tap(find(tree, {APP}, "B"))
    tree = wait("Filtre B", lambda t: summary(t, "Ligne B"))
    print("Filtre contrôlé", summary(tree, "Ligne B"))
    capture("suivi-B", tree)
    back()
    app_screen("Affichage")
    back()
    # Le raccourci de la carte ouvre la flotte directement, sans passer
    # par le planificateur. Le filtre B doit survivre à la fermeture.
    tap(app_screen("Irigo"))
    direct = wait("Irigo depuis la carte", lambda t: summary(t, "Ligne B")
                  and find(t, {APP}, "Calculer un trajet Irigo") is not None
                  and find(t, {APP}, "Toutes") is not None)
    capture("irigo-direct", direct)
    tap(find(direct, {APP}, "Toutes"))
    wait("Retour à la flotte complète", lambda t: summary(t, "Toutes les lignes"))
    back()
    app_screen("Réglages")


if __name__ == "__main__":
    try:
        check()
    except Exception:
        try:
            capture("echec-confluences", snapshot())
        except Exception as exc:
            print("Capture de diagnostic indisponible", type(exc).__name__)
        raise
    finally:
        adb("shell", "rm", "-f", REMOTE)
