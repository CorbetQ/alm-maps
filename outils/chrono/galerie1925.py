"""Album autonome. Deux séries produites par atlas_historique.py, avec les mêmes vues."""

import base64, csv, io, json, sys
from pathlib import Path
from PIL import Image, ImageChops

racine = Path(__file__).resolve().parents[2]
z = Path(sys.argv[1])
docs = racine / "versions/controles/Epoques"
cadres = json.loads((racine / "tests/cadrages_archives1925.json").read_text())
(z / "cameras.json").write_text(
    json.dumps([[k, xy, an, zoom, angle] for k, c, nom, xy, an, zoom, angle, _ in cadres])
)
if "--cameras" in sys.argv:
    sys.exit(0)


def lire(serie):
    return {t["capture"]: t for t in json.loads((z / serie / "controle.json").read_text())}


def taux(nom):
    with (docs / nom).open() as f:
        return {r["code"]: r for r in csv.DictReader(f, delimiter=";")}


avant = lire("avant")
apres = lire("apres")
base = taux("CouverturePhotos1925-v4.csv")
communes = taux("CouverturePhotos1925.csv")


def note(k, c):
    if k.startswith("champs-"):
        return "Deux prises de vue d’août 1923 montrent des parcelles ouvertes. Seuls les volumes sans date ont été retirés. Une construction entre 1923 et 1925 reste possible."
    if k in ("Hotel", "Bourg"):
        return "La façade de la Boule d’Or est inspirée d’une carte de 1912. Son emplacement à Bauné reste hypothétique."
    if k == "Dagueniere":
        return "L’église manquait en 3D. Le cliché IGN n° 3 du 23 juin 1926 permet d’en retrouver l’axe et la silhouette. Les ouvertures sont interprétées."
    if k == "Briancon":
        return "Le château absent en 4.0.0 retrouve ses deux ailes en équerre et ses pavillons. Le plan aérien de 1949 sert de repère postérieur."
    if c == "49214":
        return "Le logis et les communs de la Thibaudière sont documentés par deux photographies de 1900 à 1920 conservées dans la base Mémoire. Les hauteurs restent estimées."
    if c == "49200":
        return "Les images du logis et de la chapelle datent de 1900 à 1920. La toiture automatique qui fermait la ruine du donjon a été retirée."
    if c == "49294":
        return "Les deux cartes postales attribuées au bourg sont discordantes. L’église conservée sert de modèle, avec une incertitude sur son état en 1925."
    if c == "49329":
        return "La carte postale envoyée le 12 octobre 1912 montre la mairie et la porte de l’église. La couleur des matériaux est une interprétation."
    if c == "49271":
        return "Une carte postale envoyée en 1909 sert de référence pour le clocher et le portail. Les dimensions sont estimées à partir de l’édifice actuel."
    if c == "49130":
        return "Les arches du pont et les souches de cheminées sont restituées à l’aide de documents postérieurs, dont des vues de 1965."
    if c == "49055":
        return "La carte du port montre une flèche élancée et des clochetons. La carte postale n’est pas datée, la coiffe reste une hypothèse."
    if c == "49048":
        return "Le Palais au nord de l’église est repris d’après les notices communale et patrimoniale. Les photos aériennes de 1949 renseignent les implantations."
    if c == "49135":
        return "À Montriou, la chapelle remplace un bâtiment d’habitation générique. Une photographie de 1960 documente la façade est."
    if c in ("49298", "49306"):
        return "Les toits, le clocher et les percements sont repris sur l’emprise conservée à l’aide des cartes postales et des photographies disponibles."
    if c in ("49377", "49129", "49339"):
        return "La silhouette de l’église est reprise d’après les vues anciennes et des photographies postérieures. L’image de juin 1949 aide à contrôler le plan."
    return "La maquette suit l’emprise du bâtiment conservé. Le toit, la tour et les façades sont interprétés à partir des documents locaux. L’état de 1925 reste partiellement incertain."


def webp(im):
    out = io.BytesIO()
    im.save(out, "WEBP", quality=94, method=4)
    return "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode()


album = []
for k, c, nom, xy, an, zoom, angle, _ in cadres:
    v = avant[k]
    w = apres[k]
    for t in (v, w):
        assert (
            [t["lon"], t["lat"]] == xy
            and t["an"] == an == 1925
            and zoom == t["zoom"]
            and angle == t["angle"]
        )
        assert t["volume"] and t["vues"][0]["manquantes"] == 0
    assert v["vues"][0]["vue"] == w["vues"][0]["vue"]
    x, y = [Image.open(z / s / (k + ".png")).convert("RGB") for s in ("avant", "apres")]
    assert x.size == y.size and ImageChops.difference(x, y).getbbox()
    ville = communes[c]["commune"]
    album.append(
        dict(
            nom=nom,
            option=f"{ville} · {nom}",
            commune=ville + "  /  1925",
            texte=note(k, c),
            photos={"Avant": webp(x), "Après": webp(y)},
        )
    )
table = '<details><summary>Couverture aérienne des 29 communes</summary><p>Part des surfaces communales couvertes par les vues IGN recalées de 1923 et 1926, selon les limites actuelles. Les autres archives ne sont pas incluses.</p><table style="width:100%;text-align:right"><thead><tr><th scope="col" style="text-align:left">Commune</th><th scope="col">4.0.0</th><th scope="col">Après</th></tr></thead><tbody>'
for code, r in sorted(communes.items(), key=lambda t: t[1]["commune"]):
    a, b = [ligne["part_pourcent"].replace(".", ",") for ligne in (base[code], r)]
    table += f'<tr><th scope="row" style="text-align:left;font-weight:400">{r["commune"]}</th><td>{a} %</td><td><b>{b} %</b></td></tr>'
table += "</tbody></table></details>"
html = (
    (Path(__file__).with_name("galerie.html.in"))
    .read_text()
    .replace("Les époques en 3D", "1925 · Avant et après")
    .replace("Rendus du moteur 3D", f"1925 · {len(album)} comparaisons")
    .replace("Inverser les deux dates", "Inverser les vues")
    .replace(
        "Ces captures comparent le même point de vue. Pour vous déplacer librement, ouvrez le mode <b>Au fil du temps</b> dans l’application Android.",
        "Les deux vues montrent 1925. <b>Avant</b> correspond à la version 4.0.0 et <b>Après</b> à l’édition de test.",
    )
    .replace("<footer>", "<footer>" + table + "<br>")
    .replace(
        ' · <a href="https://github.com/CorbetQ/alm-maps/tree/developpement/voyage-dans-le-temps/versions/controles/Epoques">Sources et méthode</a>',
        " · Base Mémoire, ministère de la Culture · Documents locaux",
    )
    .replace("__RENDU__", json.dumps(album, ensure_ascii=False).replace("</", "<\\/"))
)
(z / "Avant-apres-1925.html").write_text(html)
print(len(album), "paires contrôlées")
