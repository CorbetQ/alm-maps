"""Reproduire les volumes contrôlés du cadastre.

python outils/chrono/disparus.py [--verifier]
Python 3.11+, Shapely 2.1+, GEOS 3.10+, NumPy et Node.js 22.12+ pour le contrôle MVT.
La géométrie des toits est préparée une seule fois, hors de l'application.
"""
import argparse
import json
import math
from pathlib import Path
import shapely as sg
from shapely import affinity

DOSSIER = Path(__file__).parent
CIBLE = DOSSIER.parents[1] / 'app/src/main/assets/atlas/disparus-lots.js'
R = 6378137 * math.cos(math.radians(47.47))
NORD = math.asinh(math.tan(math.radians(47.47)))


def plan(x, y):
    return R * math.radians(x + .555), R * (NORD - math.asinh(math.tan(math.radians(y))))


def wgs(x, y):
    return [round(math.degrees(x/R) - .555, 8),
            round(math.degrees(math.atan(math.sinh(NORD-y/R))), 8)]


def volume(lot, pol):
    # Le repère local minimise l'emprise du rectangle englobant. Les débords et les
    # bâtiments en L conservent leur vrai polygone, y compris pour les collisions.
    rect = pol.minimum_rotated_rectangle
    axe = max(zip(rect.exterior.coords, list(rect.exterior.coords)[1:]), key=lambda a: math.dist(*a))
    (x, y), (u, v) = axe
    deg = round((math.degrees(math.atan2(v-y, u-x)) + 90) % 180 - 90, 4)
    X, Y = rect.centroid.coords[0]
    local = affinity.rotate(affinity.translate(pol, -X, -Y), -deg, origin=(0, 0))
    local = sg.orient_polygons(sg.set_precision(local, .01))
    n, genre, h = lot['nefs'], lot['type'], lot['h']
    a, b, c, d = local.bounds
    profondeur = (d-b)/n
    hauteur = min(3.9, profondeur * (.405 if genre in ['logis', 'annexe'] else .153))
    if genre in ['cuve', 'bassin', 'plat']:
        hauteur = 0
    if genre == 'serre':
        hauteur = .40*profondeur
    segments = 8 if genre == 'serre' else 2 if hauteur else 1
    coupes = [b+(d-b)*k/(n*segments) for k in range(n*segments+1)]

    def sommet(x, y):
        u = ((y-b)/profondeur) % 1
        z = math.sqrt(max(0, 1-(2*u-1)**2)) if genre == 'serre' else 1-abs(2*u-1)
        return [round(x*100), round(y*100), round((h+z*hauteur)*100)]

    murs = []
    # Insérer les pignons et les noues dans le périmètre, sans mur intérieur.
    for (x, y), (u, v) in zip(local.exterior.coords, list(local.exterior.coords)[1:]):
        murs.append(sommet(x, y))
        for t in (coupes if v>y else reversed(coupes)):
            if min(y, v)+.005 < t < max(y, v)-.005:
                murs.append(sommet(x+(u-x)*(t-y)/(v-y), t))
    triangles = []
    for i, (l, r) in enumerate(zip(coupes, coupes[1:])):
        bande = local.intersection(sg.box(a-1, l, c+1, r))
        for tri in sg.constrained_delaunay_triangles(bande).geoms:
            triangles.append([i]+[sommet(x, y) for x, y in list(tri.exterior.coords)[:3]])
    assert triangles
    return dict(id='disparu-'+lot['ref'], centre=wgs(X,Y), a=deg, debut=lot['debut'],
                fin=lot['dernier']+1, type=genre, h=h, masque=lot['masque'], murs=murs, toit=triangles)


def controle(lots, polygones):
    import appariement
    ids, existants = appariement.current()
    index = sg.STRtree(existants)
    for i, (lot, p) in enumerate(zip(lots, polygones)):
        assert p.is_valid and p.area > 10
        rejet = {int(ids[j]) for j in index.query(p) if p.intersection(existants[j]).area > .005}
        assert rejet == set(lot['masque']), (lot['ref'], rejet, lot['masque'])
        assert all(p.intersection(q).area < .01 for q in polygones[:i])
    print(len(lots), 'emprises sans chevauchement,', round(sum(q.area for q in polygones)), 'm²')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--verifier', action='store_true')
    args = parser.parse_args()
    lots = json.loads((DOSSIER/'disparus.json').read_text())
    polygones = [sg.Polygon([plan(*p) for p in lot['anneau']]) for lot in lots]
    if args.verifier:
        controle(lots, polygones)
    data = [volume(lot, pol) for lot, pol in zip(lots, polygones)]
    texte = '// Cadastre DGFiP / Etalab, octobre 2017, Licence Ouverte 2.0. Voir outils/chrono/disparus.py.\n'
    texte += 'export const lots=[\n'+',\n'.join(' '+json.dumps(s,separators=(',',':')) for s in data)+'\n]\n'
    if args.verifier:
        assert texte == CIBLE.read_text(), 'Relancer la génération'
    else:
        CIBLE.write_text(texte)


if __name__ == '__main__':
    main()
