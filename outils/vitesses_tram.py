"""Reconstitue les plafonds renseignés sur les voies OSM de l’atlas d’Angers.

Usage : python3 outils/vitesses_tram.py extrait.osm.pbf > /tmp/vitesses.js
Comparer le résultat avec la version embarquée avant de changer de millésime.
"""
import json
import math
from pathlib import Path
import sys
import osmium

R = 6378137 * math.cos(math.radians(47.47))
SRC = Path(__file__).resolve().parents[1] / 'app/src/main/assets/atlas/tram'


def local(n):
    x = math.radians(n.lon + .555) * R
    y = -R * (math.asinh(math.tan(math.radians(n.lat))) - math.asinh(math.tan(math.radians(47.47))))
    return round(x, 3), round(y, 3)


def extract(source):
    network = json.loads((SRC / 'circulations.json').read_text())
    points = {tuple(p) for route in network['paths'] for p in route}
    ways = osmium.FileProcessor(source).with_locations().with_filter(
        osmium.filter.TagFilter(('railway', 'tram')))
    for w in ways:
        if not w.is_way() or not w.tags.get('maxspeed', '').isdigit():
            continue
        if not all(n.location.valid() for n in w.nodes):
            continue
        coords = [local(n) for n in w.nodes]
        if not any(n in points for n in coords):
            continue
        if not 0 < int(w.tags['maxspeed']) <= 130:
            raise ValueError(f'Vitesse à vérifier sur la voie {w.id}')
        yield [w.id, int(w.tags['maxspeed']), coords]


if __name__ == '__main__':
    rows = list(extract(sys.argv[1]))
    if not rows:
        raise SystemExit('Aucune voie de l’atlas reconnue')
    print('// © contributeurs OpenStreetMap, ODbL 1.0. Maine-et-Loire, extrait Geofabrik 25/12/2026.')
    print('// Chemins railway=tram avec maxspeed : [identifiant, km/h, sommets projetés de l’atlas].')
    print('export const voiesLimitees=[')
    for row in rows:
        print('  ' + json.dumps(row, separators=(',', ':')) + ',')
    print(']')
