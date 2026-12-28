"""Rejoue les décomptes de Maison d’Adam sans interroger les producteurs d’images."""
from collections import Counter
import csv
import json
from pathlib import Path
import re

docs = Path(__file__).resolve().parents[1] / 'docs'


def table(name):
    with (docs / 'troncons' / (name + '.csv')).open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


stops, poles, pictures, tiles = map(table, ['interstations', 'implantations', 'photos', 'lidar'])
assert len(stops) == len({s['parcours'] for s in stops}) == 59
assert Counter(s['parcours'][0] for s in stops) == {'A': 24, 'B': 17, 'C': 18}
assert len(poles) == len({r['uid'] for r in poles}) == 1169
assert len(tiles) == 25 and sum(int(r['points_bande']) for r in tiles) == 26702901
assert len({r['sha256'] for r in pictures}) == len(pictures) == 288
assert all(re.fullmatch('[a-f0-9]{64}', r['sha256']) and r['url'].startswith('https://')
           for r in tiles + pictures)
assert all(r['auteur'] and r['licence'] for r in pictures)
unique = {}
for row in stops:
    ref = row['segment']
    shared = {k: v for k, v in row.items() if k != 'parcours'}
    assert unique.setdefault(ref, shared) == shared
    here = [r for r in poles if r['segment'] == ref]
    sky = {r['fichier'] for r in pictures if r['segment'] == ref and r['type'] == 'IGN'}
    street = {r['fichier'] for r in pictures if r['segment'] == ref and r['type'] == 'Panoramax'}
    assert sky and street and len(sky) == int(row['ortho']) and len(street) == int(row['rue'])
    assert all(r['ortho_proche'] in sky and r['photo_proche'] in street for r in here)
    assert len(here) == int(row['mats']) + int(row['lampes'])
    for key, name in [('mats', 'mât'), ('lampes', 'lampe')]:
        assert sum(r['objet'] == name for r in here) == int(row[key])
    for key, name in [('pieds_recales', 'pied'), ('reglages_seuls', 'réglage'), ('formes_seules', 'forme')]:
        assert sum(r['action'] == name for r in here) == int(row[key])
assert len(unique) == 42 and set(unique) >= {r['segment'] for r in poles}
assert round(sum(float(r['longueur_m']) for r in unique.values()) / 1000, 2) == 21.41
assert Counter(r['action'] for r in poles) == {'ajout': 244, 'pied': 120, 'réglage': 128, 'forme': 677}
assert Counter(r['objet'] for r in poles if r['action'] == 'ajout') == {'mât': 111, 'lampe': 133}
for path in ['architecture', 'troncons']:
    html = (docs / path / 'comparateur.html').read_text(encoding='utf-8')
    assert '<html' in html and 'data:image/' in html and '</html>' in html

sites = json.loads((docs / 'reperes/sources.json').read_text(encoding='utf-8'))
assert len(sites) == 243 and all(s['orthos'] for s in sites)
assert sum(not s['photos'] for s in sites) == 43
assert sum(len(s['photos']) >= 3 for s in sites) == 171
assert len({v['sha256'] for s in sites for v in s['orthos']}) == 260
assert len({v['url'] for s in sites for v in s['photos'] if v['source'] == 'Panoramax'}) == 611
print(len(unique), 'tronçons,', len(poles), 'objets,', len(pictures), 'vues du tramway,', len(sites), 'fiches.')
