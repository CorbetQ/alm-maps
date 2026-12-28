"""Contrôle hors réseau des preuves de la version Grand-Maine."""
import csv,gzip
from pathlib import Path
p=Path(__file__).resolve().parents[3]/'docs/rocade/photos'
def rows(f):
    with (gzip.open if f.suffix=='.gz' else open)(f,'rt',encoding='utf-8-sig')as stream:
        yield from csv.DictReader(stream,delimiter=';')
seen=set()
seq={r['sequence']:r['licence']for r in rows(p/'sequences.csv')}
assert len(seq)==945
for f in sorted(p.glob('49*.csv.gz')):
    for r in rows(f):
        assert r['licence_sequence']==seq[r['sequence']] and r['auteur']
        seen.add(r['photo'])
assert len(seen)==194300
lectures=list(rows(p/'lecture.csv'))
assert len(lectures)==len({r['visionneuse']for r in lectures})==291
assert len({r['commune_camera']for r in lectures})==27
assert all(r['visionneuse']in seen and r['observation']for r in lectures)
for f,flag,n,k in [('axes','photo_15m',33383,14363),('carrefours','photo_20m',27738,9980)]:
    total=near=0
    for r in rows(p/(f+'.csv.gz')):
        assert r['photo_la_plus_proche']in seen
        total+=1
        near+=int(r[flag])
    assert (total,near)==(n,k)
print('Index, attributions, observations et rapprochements cohérents.')
