"""Recrée le catalogue à partir des 50 prototypes et des relevés des panoramas.

python outils/architecture/catalogue.py
python outils/architecture/catalogue.py --verifier-photos
"""
import argparse
import base64
from collections import Counter
import datetime
import hashlib
import io
import json
from pathlib import Path
import re
import time
import urllib.request

ICI = Path(__file__).resolve().parent
DOCS = ICI.parents[1] / "docs" / "architecture"
NOMS = {"maison": "Maisons", "immeuble": "Immeubles et bureaux", "commerce": "Commerces"}
PHOTOS = re.compile(r"https://panoramax\.(ign|openstreetmap)\.fr/api/pictures/([a-f0-9-]{36})/sd\.jpg")


def catalogue():
    styles = json.loads((ICI / "styles.json").read_text())
    prises = json.loads((ICI / "cadrages.json").read_text())
    index = {entree["photo"]: entree for entree in prises}
    assert [s["id"] for s in styles] == list(range(1, 51))
    assert Counter(s["type"] for s in styles) == {"maison": 20, "immeuble": 18, "commerce": 12}
    parametres = ("type", "niveaux", "travees", "couverture", "pignon", "lucarnes",
                  "bandeaux", "volets", "balcons", "arcades")
    assert len({tuple(s[k] for k in parametres) for s in styles}) == 50
    assert len(prises) == len(index) == len({p["sha256"] for p in prises})
    assert all(re.fullmatch(r"[a-f0-9]{64}", p["sha256"]) for p in prises)
    vus = set()
    for s in styles:
        assert len(s["points"]) == len(s["refs"]) >= 3
        assert s["points"][0] == [s["lon"], s["lat"]]
        for k in ("mur", "toit", "cadre", "accent"):
            assert re.fullmatch(r"#[a-f0-9]{6}", s[k]), (s["id"], k)
        s["photos"] = []
        for url, (lon, lat) in zip(s["refs"], s["points"]):
            assert -.8 < lon < -.28 and 47.32 < lat < 47.65
            reference = PHOTOS.fullmatch(url)
            assert reference is not None, url
            service, identifiant = reference.groups()
            p = index[identifiant]
            assert identifiant not in vus
            vus.add(identifiant)
            attendu = "etalab-2.0" if service == "ign" else "CC-BY-SA-4.0"
            assert p["licence"] == attendu
            datetime.date.fromisoformat(p["date"])
            x, champ, inclinaison = p["cadrage"]
            assert 0 <= x < 100 and 35 <= champ <= 125 and -40 <= inclinaison <= 45
            s["photos"].append({**p, "url": url, "lon": lon, "lat": lat})
    assert vus == index.keys()
    return styles


def controle_photos(styles):
    """Télécharge une image SD à la fois, sans la conserver."""
    for s in styles:
        for p in s["photos"]:
            requete = urllib.request.Request(p["url"], headers={
                "User-Agent": "Angers Loire Carte (CorbetQ/alm-maps) - verification visuelle"
            })
            with urllib.request.urlopen(requete, timeout=30) as rep:
                assert rep.headers.get_content_type() == "image/jpeg"
                signature = hashlib.sha256(rep.read()).hexdigest()
                assert signature == p["sha256"], p["url"]
            time.sleep(.4)
        print(s["id"], s["nom"], len(s["photos"]), flush=True)


def ecrit_markdown(styles):
    photos = [p for s in styles for p in s["photos"]]
    lieux = Counter(p["commune"] for p in photos)
    sources = Counter(p["auteur"] for p in photos)
    bilan = DOCS / "bilan.json"
    controle = ""
    if bilan.exists():
        valides = json.loads(bilan.read_text()).get("ancrages")
        if valides is not None:
            controle = f" La [répartition dans l’atlas](bilan.json) en applique {len(valides)}. Les modèles particuliers déjà réservés et les empreintes sans façade exploitable conservent leur traitement."
    intro = f"""# Façades d’Anjou

[Comparateur des 50 styles](comparateur.html) · [Maquettes Blender](Angers-50-styles.blend) · [Paramètres](../../outils/architecture/styles.json) · [Cadrages et empreintes des clichés](../../outils/architecture/cadrages.json)

Les {len(photos)} photographies de rue retenues montrent des façades de {len(lieux)} communes. Chaque prototype associe au moins trois panoramas distincts. Plusieurs vues peuvent montrer un même édifice sous différents angles. Le comparateur s’ouvre dans un navigateur après téléchargement. L’activation des photos le connecte à Panoramax. Les liens numérotés ci-dessous ouvrent directement les panoramas originaux.

## Du panorama au bâtiment

[Visées retenues](../../outils/architecture/ancrages.json) · [Calcul des intersections](../../outils/architecture/ancrages.py)

Le rapprochement de 48 cadrages avec les emprises IGN donne 18 correspondances probables.{controle} Sur chaque panorama, le cap du centre de la façade sélectionnée combine l’azimut publié par Panoramax et le décalage horizontal du cadrage. Le calcul suit cette direction sur 110 m au maximum et cherche le premier contour extérieur dans le plan, à plus de 1 m de la caméra. Le seuil de hauteur de 2,1 m écarte les constructions très basses.

Chaque visée est répétée dans cinq directions, décalées de −8°, −4°, 0°, +4° et +8°. Chaque direction est testée au point publié et 2 m plus loin dans chacune des quatre directions cardinales. La stabilité indique combien de ces 25 essais rencontrent la même emprise. Le seuil est de 15 sur 25. Chaque correspondance exige au moins deux panoramas pour une même famille et une même emprise, avec au moins 8 m entre deux prises de vue. L’examen visuel complète ces critères. Une incohérence de gabarit et un bâtiment administratif de la levée, par exemple, ont été écartés.

Le champ `id` désigne la clé de l’emprise dans l’atlas, `style` le numéro de prototype et `vue` le rang du lien photo à partir de 1. Les distances sont en mètres et les caps en degrés depuis le nord, dans le sens horaire. Une forte stabilité peut coexister avec un décalage systématique du cap, une imprécision GPS ou une occultation. La correspondance reste une estimation de la forme architecturale. L’usage du bâtiment et les propriétés cadastrales ne se déduisent pas de ce calcul.

## Comment lire les maquettes

Les observations portent sur le rythme des travées, les lignes de toiture, les encadrements, les loggias, les balcons et les devantures. Les couleurs sont des choix graphiques inspirés des vues de rue. Le nombre de niveaux, le gabarit et les détails de chaque prototype représentent une famille architecturale. Ils peuvent différer de la façade photographiée. Les bâtiments masqués par le feuillage, les combles et les arrière-cours restent particulièrement incertains.

Les coordonnées désignent les positions de prise de vue avec une précision variable. La voie indiquée est celle d’une adresse proche dans la [Base Adresse Nationale](https://adresse.data.gouv.fr/), sous Licence ouverte 2.0. Elle sert de repère de quartier. Les références ne certifient ni l’adresse ni l’affectation du bâtiment visible. Les types des autres communes sont extrapolés.

| Commune de référence | Panoramas |
|---|---:|
"""
    lignes = [intro.rstrip(), *(f"| {k} | {n} |" for k, n in lieux.most_common())]
    lignes += ["", "## Crédits", ""]
    for auteur, total in sources.most_common():
        p = next(p for p in photos if p["auteur"] == auteur)
        if p["licence"] == "etalab-2.0":
            info = "Panoramax IGN, [Licence ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)"
        else:
            info = "Panoramax OSM France, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr)"
        lignes.append(f"- © {auteur}, {total} prises de vue, {info}.")
    lignes += ["", "Le comparateur projette localement un extrait du panorama choisi. Chaque vue conserve sa licence d’origine. La date de prise de vue et l’auteur apparaissent avec l’image. Les fichiers sources des photographies restent sur les serveurs des contributeurs.", ""]
    for code, titre in NOMS.items():
        lignes += [f"## {titre}", "", "| Prototype Blender | Indices observés | Secteur et vues originales |", "|---|---|---|"]
        for s in styles:
            if s["type"] != code:
                continue
            numero = f"{s['id']:02}"
            liens = " · ".join(f"[{j}]({p['url']} \"© {p['auteur']} · {p['date']} · {p['commune']}\")" for j, p in enumerate(s["photos"], 1))
            lignes.append(f"| [{numero} · {s['nom']}](vues/{numero}.png) | {s['detail']} | {s['secteur']}<br>{liens} |")
        lignes.append("")
    lignes += ["## Reproduction du contrôle", "",
               "Les trois nombres de chaque cadrage sont la position horizontale du centre en pourcentage du panorama, le champ horizontal en degrés et l’inclinaison vers le haut en degrés. Le comparateur recalcule la perspective à la demande. La position horizontale est relative au fichier image.", "",
               "Depuis la racine du dépôt avec Python 3 et Pillow, exécuter `python outils/architecture/catalogue.py`. L’option `--verifier-photos` relit les originaux SD sur Panoramax et vérifie leur empreinte SHA-256. Une évolution de l’image, du floutage ou de l’encodage peut changer cette empreinte.", ""]
    lignes += ["Pour recalculer les correspondances après l’export des emprises, installer Shapely 2 et SciPy puis exécuter `python outils/architecture/ancrages.py chemin/vers/tuiles.gz`. Le script compare le résultat à la liste examinée. Les éventuels nouveaux rapprochements nécessitent une nouvelle observation des façades.", ""]
    lignes += ["La commande `python outils/architecture/test_comparateur.py` vérifie les maquettes, les filtres et la navigation hors connexion avec Playwright et Chromium. L’option `--panoramax` teste aussi le chargement d’une vue de chaque plateforme.", ""]
    (DOCS / "styles.md").write_text("\n".join(lignes), encoding="utf-8")


def ecrit_html(styles):
    from PIL import Image
    donnees = []
    for s in styles:
        nom = f"{s['id']:02}.png"
        visuel = io.BytesIO()
        with Image.open(DOCS / "vues" / nom) as rendu:
            assert rendu.size == (640, 480)
            rendu.save(visuel, "WEBP", quality=94, method=5)
        info = {k: v for k, v in s.items() if k not in ("points", "refs", "photos")}
        info["photos"] = [{k: v for k, v in p.items() if k not in ("photo", "sha256", "azimut")} for p in s["photos"]]
        info["image"] = "data:image/webp;base64," + base64.b64encode(visuel.getvalue()).decode("ascii")
        donnees.append(info)
    charge = json.dumps(donnees, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    modele = (ICI / "comparateur.html.in").read_text(encoding="utf-8")
    assert modele.count("@@MODELES@@") == 1
    (DOCS / "comparateur.html").write_text(modele.replace("@@MODELES@@", charge), encoding="utf-8")


if __name__ == "__main__":
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--verifier-photos", action="store_true")
    options.add_argument("--inventaire", action="store_true", help="Produit la documentation sans le comparateur.")
    args = options.parse_args()
    styles = catalogue()
    if args.verifier_photos:
        controle_photos(styles)
    ecrit_markdown(styles)
    if not args.inventaire:
        ecrit_html(styles)
    print(f"{len(styles)} styles, {sum(len(s['photos']) for s in styles)} panoramas distincts.")
