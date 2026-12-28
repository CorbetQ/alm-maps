"""Contrôle du rapport livré, sans dépendance de géomatique."""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import gzip

root = Path(__file__).resolve().parents[1] / 'docs'


def lines(rel):
    path = root / rel
    opener = gzip.open if path.suffix == '.gz' else open
    with opener(path, 'rt', encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f, delimiter=';')


source = {r['uid']: r for r in lines('rocade/axes.csv.gz')}
towns = defaultdict(Counter)
seen = set()
errors = Counter()
for row in lines('maine/audit-axes.csv.gz'):
    uid = row['uid']
    assert uid not in seen
    seen.add(uid)
    assert source[uid]['osm'] == row['osm']
    assert source[uid]['commune_milieu'] == row['commune']
    dist = float(row['longueur_m'])
    assert abs(float(source[uid]['longueur_m']) - dist) < .011
    n = int(row['stations'])
    assert n >= dist and float(row['largeur_m']) > 0
    for side, field in enumerate(('hors_axe', 'hors_moins', 'hors_plus')):
        value = int(row[field])
        assert 0 <= value <= n
        if value:
            errors[uid, str(side)] += value
    totals = towns[row['commune']]
    totals['axes'] += 1
    totals['km'] += dist/1000
    totals['bretelles'] += int(row['bretelle'])
    totals['giratoires'] += int(row['giratoire'])
    totals[row['mode']] += 1
    for field in list(row)[11:]:
        totals[field] += int(row[field])
assert seen == source.keys() and len(seen) == 33383
assert len(towns) == 29
checked = set()
for row in lines('maine/audit-communes.csv'):
    name = row.pop('commune')
    assert name not in checked
    checked.add(name)
    for k, v in row.items():
        assert abs(float(v)-towns[name][k]) < (.001 if k == 'km' else 1e-6), (name, k)
assert checked == towns.keys()
entries = Counter()
for r in lines('maine/audit-ecarts.csv.gz'):
    assert r['uid'] in seen and r['voisinage']
    assert 0 < float(r['pas_m']) <= .981
    assert 47 < float(r['latitude']) < 48 and -1 < float(r['longitude']) < 0
    entries[r['uid'], r['trace']] += 1
assert entries == errors
print(len(seen), 'axes,', len(towns), 'communes,', 3*sum(r['stations'] for r in towns.values()), 'tests métriques')
reps = list(lines('maine/audit-reperes.csv'))
causes = Counter(r['motif'] for r in reps)
assert all(r['uid'] in seen and (not r['autre_uid'] or r['autre_uid'] in seen) for r in reps)
assert causes['bouts proches'] == sum(r['bouts_proches'] for r in towns.values())
assert causes['arête répétée'] == sum(r['segments_identiques'] for r in towns.values())
assert causes['hors profil'] + causes['à examiner'] == sum(r['alertes'] for r in towns.values())
assert all(r['controle'] and r['lien_osm'].endswith('/' + source[r['uid']]['osm']) for r in reps)
print('Contrôles de voisinage', Counter(r['controle'] for r in reps))
