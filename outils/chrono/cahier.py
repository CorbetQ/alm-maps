"""Cahier de contrôle des sept époques à partir des 232 vues des bourgs."""

from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as H
from reportlab.lib.utils import simpleSplit, ImageReader
from pathlib import Path
import argparse, json, csv, unicodedata

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("bourgs", type=Path)
parser.add_argument("cible", type=Path)
parser.add_argument("--polices", type=Path, default=Path("/usr/share/fonts/truetype/open-sans"))
args = parser.parse_args()
ROOT = Path(__file__).resolve().parents[2]
D = ROOT / "versions/controles/Epoques"
A = ROOT / "app/src/main/assets/chrono/bourgs1925"
for f, w in [("B", "Bold"), ("R", "Regular")]:
    fm.registerFont(TTFont(f, str(args.polices / f"OpenSans-{w}.ttf")))


def table(filename, sep=";"):
    return list(csv.DictReader((D / (filename + ".csv")).open(), delimiter=sep))


refs = sorted(
    json.load((D / "Temoins1925.json").open()),
    key=lambda r: unicodedata.normalize("NFD", r["nom"]).encode("ascii", "ignore"),
)
immeubles = {r["insee"]: r for r in table("Couverture")}
for r in table("Couverture1925"):
    for k, vl in r.items():
        if k in immeubles[r["insee"]]:
            assert immeubles[r["insee"]][k] == vl
        immeubles[r["insee"]][k] = vl
routes = {(r["insee"], int(r["visite"])): r for r in table("Routes", ",")}
photos = {r["code"]: r for r in table("CouverturePhotos1925")}
dates = [1900, 1925, 1950, 1965, 1980, 2000, 2010]
assert len(routes) == 203 and len(immeubles) == len(refs) == len(photos) == 29
base = "https://github.com/CorbetQ/alm-maps/tree/v4.0.0/versions/controles/Epoques"
p = Canvas(str(args.cible), pagesize=(655, 904), pageCompression=1)
p.setTitle("29 communes, sept époques  |  Angers Loire Carte 4.0.0")
p.setAuthor("Angers Loire Carte")
teal = "#006354"
ink = "#10303C"
gray = "#455C62"
red = "#8D361F"
paper = "#FBFAF5"
soft = "#E8F0E9"


def text(x, y, t, n=11, b=False, c=ink, w=565, right=False):
    p.setFillColor(H(c))
    font = "B" if b else "R"
    p.setFont(font, n)
    for s in simpleSplit(t, font, n, w):
        if right:
            p.drawRightString(x, 904 - y, s)
        else:
            p.drawString(x, 904 - y, s)
        y += n * 1.35
    return y


def line(y, x=36, w=583):
    p.setStrokeColor(H("#B1C6BF"))
    p.line(x, 904 - y, x + w, 904 - y)


def lien(x, y, w, l):
    p.linkURL(l, (x, 904 - y - 6, x + w, 904 - y + 13), relative=0)


def page(i):
    p.setFillColor(H(paper))
    p.rect(0, 0, 655, 904, fill=1, stroke=0)
    text(
        36,
        36,
        "ANGERS LOIRE CARTE      /      4.0.0      /      TAPISSERIE DE L’APOCALYPSE",
        9,
        1,
        teal,
    )
    text(619, 36, "29 COMMUNES", 9, 1, teal, right=True)
    line(50)
    line(856)
    text(36, 878, "© IGN · OSM et contributeurs · BDNB    /    Sources et méthode", 9, 1, teal)
    lien(36, 878, 298, base)
    if i:
        text(416, 878, "Retour au sommaire", 9, 1, teal)
        p.linkRect("Sommaire", "index", (410, 904 - 884, 530, 904 - 866), relative=0, thickness=0)
    text(619, 878, f"{i+1:02} / 30", 10, 1, ink, right=True)


def image(path, x, y, w, h):
    p.drawImage(ImageReader(str(path)), x, 904 - y - h, w, h, preserveAspectRatio=True)


def nb(t):
    return f"{int(t):,}".replace(",", " ")


def nom(t):
    return t["nom"].replace("'", "’").replace("Mûrs-Erigné", "Mûrs-Érigné")


page(0)
p.bookmarkPage("index")
p.addOutlineEntry("Sommaire", "index")
text(36, 98, "29 communes, sept époques", 31, 1)
text(
    36,
    131,
    "Une photographie datée et huit vues du même lieu par commune. Touchez un nom pour ouvrir la fiche. Dans l’application, retrouvez ces lieux dans Au fil du temps, sous Archives puis Les 29 communes.",
    12,
    0,
    gray,
)
for i, t in enumerate(refs):
    x = 36 + (i // 15) * 301
    y = 212 + (i % 15) * 28
    line(y - 17, x, 278)
    text(x, y, nom(t), 11, 1, teal)
    text(x + 275, y, f"{i+2:02}", 10, 1, red, right=True)
    p.linkRect(nom(t), t["code"], (x, 904 - y - 9, x + 280, 904 - y + 17), relative=0, thickness=0)
text(36, 647, "Comment lire les chiffres", 17, 1)
y = text(
    36,
    675,
    "Les tableaux portent sur toute la commune dans son périmètre actuel. Ils comptent les volumes de l’atlas conservés par le filtre de date et les tronçons routiers retenus. Les bâtiments historiques ajoutés séparément et les raccordements locaux sont exclus de ces totaux.",
    11,
)
y = text(
    36,
    y + 10,
    "La couverture de 1923 et 1926 indique la part du territoire communal couverte par les clichés recalés. Douze lieux disposent d’une photo de ces missions. Les dix-sept autres s’appuient ici sur juin 1949. Les années de visite et de prise de vue peuvent donc différer.",
    11,
)
text(
    36,
    y + 10,
    "La reconstitution conserve des incertitudes sur le relief, les volumes disparus et les matériaux. Les pourcentages de couverture ne mesurent pas la précision du modèle.",
    11,
    1,
    teal,
)
p.showPage()
for i, t in enumerate(refs, 1):
    k = t["code"]
    ph = photos[k]
    b = immeubles[k]
    page(i)
    p.bookmarkPage(k)
    p.addOutlineEntry(nom(t), k)
    text(36, 92, nom(t), 27, 1)
    text(36, 119, t["site"], 15, 1, teal)
    text(619, 117, "INSEE    " + k, 10, 1, gray, right=True)
    image(A / (k + ".webp"), 36, 141, 197, 197)
    text(253, 159, "IGN    /    " + t["date"].upper(), 11, 1, red)
    source = t["mission"] + ("  ·  cliché " + t["numero"] if t["numero"] else "")
    text(253, 180, source, 10, 0, gray)
    y = text(253, 206, t["legende"], 11, 0, ink, 355)
    if k == "49223":
        y = text(253, y + 3, "Le modèle omet l’église en 1900 faute de preuve.", 10, 1, red, 355)
    assert y < 303, (k, y)
    text(253, 312, "Couverture communale des clichés de 1923 et 1926", 10, 0, gray)
    text(253, 331, ph["part_pourcent"].replace(".", ",") + " %", 12, 1)
    text(619, 330, "Consulter la source IGN", 10, 1, teal, right=True)
    lien(467, 330, 152, t["url"])
    for j, an in enumerate(dates + [0]):
        x = 36 + 147 * j if j < 4 else 36 + 147 * (j - 4)
        y = 356 + (j // 4) * 158
        image(args.bourgs / f"{k}-{an}.jpg", x, y, 142, 132)
        text(x, y + 146, str(an) if an else "Aujourd’hui", 10, 1, teal)
    line(682)
    text(36, 708, "Sur l’ensemble de la commune", 15, 1)
    for j, an in enumerate(dates):
        x = 221 + j * 66
        text(x, 732, str(an), 10, 1, teal, right=True)
        r = routes[(k, an)]
        d = int(b[f"{an}_dates"])
        e = int(b[f"{an}_estimes"])
        for m, value in enumerate(
            [
                nb(d + e),
                nb(e),
                nb(r["axes_conserves"]),
                str(round(float(r["km_conserves"]), 1)).replace(".", ","),
            ]
        ):
            text(x, 754 + 20 * m, value, 10, m == 0, gray if m == 1 else ink, right=True)
    for j, title in enumerate(
        ["Volumes retenus", "dont dates estimées", "Tronçons retenus", "Longueur en km"]
    ):
        text(36, 754 + 20 * j, title, 10, j == 0, gray if j == 1 else ink)
    line(739)
    text(
        36,
        840,
        "La longueur correspond aux axes issus de l’atlas actuel. Les voies disparues restent partiellement documentées.",
        9,
        0,
        gray,
        586,
    )
    p.showPage()
p.save()
