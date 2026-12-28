"""Parcours tactiles des nouvelles pages et contrôle visuel des deux maquettes."""
from statistics import median
from time import sleep
from PIL import Image
from rapports_android import APP,OUTPUT,app_screen,tap,adb,bounds,capture,snapshot,wait,find,plain


def model_bounds(tree, scene):
    """Isoler le canevas Compose du niveau demandé, sans ses boutons ni le WebView."""
    expected = plain("Maquette de " + scene)
    for node in tree.iter("node"):
        if node.get("package") != APP:
            continue
        title = plain(node.get("content-desc", ""))
        if title == expected or title.startswith(expected + " "):
            return bounds(node)
    return None


def check_model(path, box):
    """Lire les pixels de la capture finale, sans se fier à l'état du moteur 3D."""
    with Image.open(path) as image:
        if not box or len(box) != 4:
            raise RuntimeError(f"{path.name} — zone de maquette absente")
        x, y, right, bottom = box
        w, h = right - x, bottom - y
        if x < 0 or y < 0 or right > image.width or bottom > image.height or min(w, h) < 48:
            raise RuntimeError(f"{path.name} — zone de maquette invalide {box}")
        # Ignorer 5 % de marge. Échantillonner à coût constant, quelle que soit la densité.
        cols, rows = 128, 96
        xs = [x + int(w * (.05 + .9 * (i + .5) / cols)) for i in range(cols)]
        ys = [y + int(h * (.05 + .9 * (i + .5) / rows)) for i in range(rows)]
        pixels = image.load()
        colors = [pixels[i, j][:3] for j in ys for i in xs]

    def different(a, b):
        return any(abs(u - v) > 18 for u, v in zip(a, b))

    background = tuple(map(median, zip(*colors)))
    content = sum(different(c, background) for c in colors) / len(colors)
    horizontal = sum(different(c, colors[k - 1]) for k, c in enumerate(colors)
                     if k % cols) / ((cols - 1) * rows)
    vertical = sum(different(c, colors[k - cols]) for k, c in enumerate(colors)
                   if k >= cols) / ((rows - 1) * cols)
    report = (f"{path.name} — zone {w} × {h}, contenu {content:.2%}, "
              f"contrastes horizontaux {horizontal:.2%}, verticaux {vertical:.2%}")
    print(report, flush=True)
    # Un point, un indicateur de chargement ou un simple dégradé ne suffisent pas.
    if content < .03 or min(horizontal, vertical) < .003:
        raise RuntimeError("Maquette vide ou sans relief identifiable · " + report)


def capture_model(label, scene, name):
    # Sur l'émulateur la sémantique du canevas peut précéder la première image.
    # Chaque nouvel essai réécrit le couple PNG/XML dont le test publie le nom.
    for attempt, delay in enumerate((0, 3, 7)):
        if delay:
            sleep(delay)
        tree = wait(scene, lambda t: model_bounds(t, scene) is not None
                    and find(t, {APP}, label) is not None)
        capture(name, tree)
        try:
            check_model(OUTPUT / ("rapports-" + name + ".png"), model_bounds(tree, scene))
            return find(tree, {APP}, label)
        except RuntimeError:
            if attempt == 2:
                raise

def back():
    adb('shell','input','keyevent','KEYCODE_BACK')
    sleep(.55)

def main():
    from rivieres_android import scroll
    tap(app_screen('Explorer'))
    tap(app_screen('Demander à Anjou'))
    app_screen('Recherche locale · hors ligne','anjou')
    back()
    tap(scroll('Visites 3D'))
    app_screen('Piste olympique')
    sleep(2)
    tap(capture_model('Seconde piste', 'IceParc, Piste olympique', 'lac-piste'))
    tap(app_screen('Beaux-Arts'))
    tap(app_screen('1ᵉʳ étage'))
    sleep(1)
    capture_model('RDC', 'Beaux-Arts, 1ᵉʳ étage', 'lac-musee')
    back()
    tap(scroll('Au fil du temps'))
    tap(app_screen('Comparer'))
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
