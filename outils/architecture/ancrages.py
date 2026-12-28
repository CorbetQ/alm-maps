"""Recoupe les visées de façade avec les empreintes des tuiles IGN.
Exécution après emprises.mjs avec Python 3, Shapely 2 et SciPy.
python outils/architecture/ancrages.py chemin/vers/tuiles.gz
"""
from collections import defaultdict
from pathlib import Path
import gzip
import json
import math
import sys
from shapely import STRtree, Point, Polygon, LineString
from scipy.spatial import cKDTree
from catalogue import catalogue

DOSSIER = Path(__file__).resolve().parent
R = 6378137 * math.cos(math.radians(47.47))
# Contrôle visuel après examen des panoramas, du gabarit et de la stabilité.
# Une nouvelle correspondance nécessite une nouvelle revue.
RETENUS = {
    6: 44294479, 19: 44649112, 21: 17961311, 22: 12258639, 23: 44299915,
    24: 44290366, 26: 44267312, 30: 44264140, 31: 44407697, 32: 21066878,
    34: 12258723, 35: 3742469, 36: 44274546, 38: 44645697, 47: 44298227,
    48: 10963873, 49: 21320693, 50: 10952151,
}


def xy(photo):
    def nord(deg):
        return math.asinh(math.tan(math.radians(deg)))
    return (R * math.radians(photo["lon"] + .555),
            R * (nord(47.47) - nord(photo["lat"])))


def objets(fichier, prises):
    voisinage = cKDTree([xy(p) for p in prises])
    with gzip.open(fichier) as fichier_ign:
        for ligne in fichier_ign:
            _, lignes = json.loads(ligne)
            if not lignes:
                continue
            # 110 m de portée, marge de 2 m et rayon du polygone autour du premier point.
            distances, _ = voisinage.query([r[4][0][0] for r in lignes])
            for distance, (ident, props, _, _, anneaux) in zip(distances, lignes):
                if props["h"] < 2.1:
                    continue
                contour = anneaux[0]
                if distance > 112 + max(math.dist(contour[0], q) for q in contour):
                    continue
                poly = Polygon(contour)
                if poly.is_valid:
                    yield ident, poly


def sonde(index, identifiants, polygones, x, y, angle):
    t = math.radians(angle)
    segment = LineString([(x, y), (x + 110 * math.sin(t), y - 110 * math.cos(t))])
    origine = Point(x, y)
    touches = []
    for j in index.query(segment, predicate="intersects"):
        distance = origine.distance(polygones[j].intersection(segment))
        if distance > 1:
            touches.append((distance, identifiants[j]))
    return min(touches, default=(0, None))


def calcule(fichier):
    styles = catalogue()
    ids, polys = zip(*objets(fichier, [p for s in styles for p in s["photos"]]))
    index = STRtree(polys)
    candidats = defaultdict(list)
    for s in styles:
        for numero, p in enumerate(s["photos"], 1):
            x, y = xy(p)
            cap = (p["azimut"] + (p["cadrage"][0] - 50) * 3.6) % 360
            distance, cible = sonde(index, ids, polys, x, y, cap)
            if cible is None:
                continue
            stable = sum(
                sonde(index, ids, polys, x + dx, y + dy, cap + da)[1] == cible
                for dx, dy in [(0, 0), (2, 0), (-2, 0), (0, 2), (0, -2)]
                for da in (-8, -4, 0, 4, 8)
            )
            if stable >= 15:
                candidats[s["id"], cible].append({
                    "vue": numero, "cap": round(cap, 2), "distance": round(distance, 1),
                    "stabilite": stable,
                })
    retenus = []
    for (style, ident), vues in sorted(candidats.items()):
        if len(vues) < 2 or RETENUS.get(style) != ident:
            continue
        prises = [xy(styles[style - 1]["photos"][v["vue"] - 1]) for v in vues]
        if max(math.dist(a, b) for a in prises for b in prises) >= 8:
            retenus.append({"id": ident, "style": style, "vues": vues})
    assert len(retenus) == len(RETENUS), "Ancrages à vérifier après évolution des données"
    return retenus


if __name__ == "__main__":
    resultats = calcule(sys.argv[1])
    (DOSSIER / "ancrages.json").write_text(json.dumps(resultats, indent=2) + "\n")
    print(len(resultats), "ancrages et", sum(len(r["vues"]) for r in resultats), "visées")
