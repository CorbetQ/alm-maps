"""Construit les emprises embarquées à partir du WFS officiel VIGInond.
Python 3.11+, NumPy, Shapely 2.1+ et GEOS 3.12+. Voir docs/loire/crues.md.
"""
import argparse
import csv
import gzip
import json
import math
from pathlib import Path
import urllib.parse
import urllib.request

import numpy as np
import shapely as sh


SERVEUR = 'https://data.geopf.fr/wfs'
COUCHES = {
    'zip': [7989, 7969, 7970, 7971, 7972, 7976, 7973, 7974, 7975],
    'zich': [5719, 5720, 5721, 6005, 6006, 6007, 6008, 6009, 6396, 6397, 6398, 6399, 6400, 6401]
}
GROUPES = {'M410191050': 'maine', 'L800001020': 'loireAmont', 'M530001010': 'loireAval'}
R = 6378137 * math.cos(math.radians(47.47))
Y0 = np.arcsinh(np.tan(np.radians(47.47)))


def projeter(xy):
    x = R * np.radians(xy[:, 0] + .555)
    y = R * (Y0 - np.arcsinh(np.tan(np.radians(xy[:, 1]))))
    return np.column_stack([x, y])


def lire(cache, couche, code):
    path = cache / (('z' if couche == 'zich' else '') + str(code) + '.json')
    query = urllib.parse.urlencode(dict(service='wfs', version='2.0.0', request='GetFeature',
        typename='VIGINOND-DIFFUSION:' + couche, outputFormat='application/json', cql_filter='idzip=' + str(code)))
    if not path.exists():
        with urllib.request.urlopen(SERVEUR + '?' + query, timeout=160) as rep:
            data = rep.read()
        json.loads(data)
        path.write_bytes(data)
    features = json.loads(path.read_bytes())
    if not features['features'] or features['numberMatched'] != len(features['features']):
        raise ValueError(f'Flux WFS incomplet pour {code}')
    return features['features']


def texte(d):
    return json.dumps(d, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()


def polygones(geom):
    if geom.is_empty:
        return
    if geom.geom_type == 'Polygon':
        yield geom
    elif geom.geom_type in ('MultiPolygon', 'GeometryCollection'):
        for part in geom.geoms:
            yield from polygones(part)


def encoder(cache, sortie, cadre, couche, code, tolerance):
    sources = lire(cache, couche, code)
    objets = []
    repere = None
    for f in sources:
        p = f['properties']
        if not (p['idzip'] == code and p['diffusion'] and p['hauteurunite'] == 'mm'):
            raise ValueError(f'Diffusion ou unités invalides, {code}')
        refs = [[p['cdstationhydro' + i], p['hauteurstation' + i]]
                for i in ('', '1', '2') if p.get('cdstationhydro' + i)]
        if len(refs) != 2 or (repere and repere != refs):
            raise ValueError(f'Stations incohérentes, {code}')
        repere = refs
        if couche == 'zich' and p['cdtypezone'] != 1:
            continue
        g = sh.from_geojson(texte(f['geometry']))
        if not g.is_valid:
            g = sh.make_valid(g)
        # Intersecter le territoire en WGS84 avant de projeter les sommets.
        g = sh.transform(g.intersection(cadre), projeter)
        pieces = list(polygones(g))
        if not pieces:
            continue
        objets.append(sh.MultiPolygon(pieces))
    if not objets:
        raise ValueError(f'Emprise absente pour {code}')
    brut = sh.union_all(objets)
    # Dissoudre les classes adjacentes avant de généraliser la seule emprise.
    # Les hauteurs des classes de chaque cellule ne sont pas redistribuées.
    lisse = sh.set_precision(brut.simplify(tolerance, preserve_topology=True), .1)
    if not lisse.is_valid or lisse.is_empty:
        raise ValueError(f'Emprise invalide pour {code}')
    pieces = []
    for poly in sorted(polygones(lisse), key=lambda s: -s.area):
        rings = [np.asarray(r.coords).round(1).ravel().tolist() for r in [poly.exterior, *poly.interiors]]
        pieces.append(dict(bounds=tuple(round(n, 1) for n in poly.bounds), rings=rings))
    entree = dict(id=code, stations=refs, bounds=tuple(round(n, 1) for n in lisse.bounds), type=couche, group=GROUPES[refs[0][0]])
    data = gzip.compress(texte(pieces), compresslevel=8, mtime=0)
    (sortie / f'{code}.bin').write_bytes(data)
    resultat = [
        code, couche, *refs[0], *refs[1], max(f['properties']['dtmodification'] for f in sources),
        len(pieces), sh.get_num_coordinates(lisse), round(brut.area), round(lisse.area), len(data)
    ]
    print(*resultat, flush=True)
    return entree, resultat


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--assets', type=Path, default=Path('app/src/main/assets/atlas/data'))
    parser.add_argument('--sortie', type=Path)
    parser.add_argument('--tolerance', type=float, default=1.6)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    sortie = args.sortie or args.assets.parent / 'crues'
    sortie.mkdir(parents=True, exist_ok=True)
    cadre = sh.make_valid(sh.Polygon(json.loads((args.assets / 'territoire.json').read_text())['border'][0]))
    index, lignes = [], []
    for couche, codes in COUCHES.items():
        for code in codes:
            entree, resultat = encoder(args.cache, sortie, cadre, couche, code, args.tolerance)
            index.append(entree)
            lignes.append(resultat)
    (sortie / 'index.json').write_bytes(texte(index) + b'\n')
    with (args.cache / 'emprises.csv').open('w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f, delimiter=';', lineterminator='\n')
        w.writerow(['idzip', 'couche', 'station', 'seuil_mm', 'station_2', 'seuil_2_mm', 'modification',
                    'polygones', 'sommets', 'emprise_m2', 'modele_m2', 'octets'])
        w.writerows(lignes)


if __name__ == '__main__':
    main()
