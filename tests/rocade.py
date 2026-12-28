"""Contrôler le périmètre et les références sans télécharger les orthophotos."""
import csv, gzip, json, re
from pathlib import Path
src=Path(__file__).resolve().parents[1]
folder=src/'docs/rocade'
def read(file):
    with (gzip.open if file.endswith('.gz') else open)(folder/file,'rt',encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f,delimiter=';'))
def total(rows,k):
    return sum(int(v[k]) for v in rows)
axes=read('axes.csv.gz')
assert len(axes)==len({r['uid'] for r in axes})==33383
assert len({r['commune_milieu'] for r in axes})==29
assert all(r['points_axe']==r['couverts'] and int(r['couverts'])>0 for r in axes)
assert total(axes,'couverts')==2175415 and total(axes,'echantillons_3_traces')==6526245
assert len(read('dalles.csv'))==217
peinture=read('peinture.csv.gz')
assert len(peinture)==50357 and len(read('ortho-detail.csv'))==998
cache=[int(r['uid']) for r in peinture if r['masque_par']]
s=(src/'app/src/main/assets/atlas/traits-releves.js').read_text()
assert len(cache)==3 and sorted(cache)==json.loads(re.search(r'Set\((\[.*\])\)',s).group(1))
assert len(read('ouvrages.csv'))==1762
photos=read('photos/communes.csv')
assert len(photos)==29 and total(photos,'positions')==194300
assert total(photos,'axes_proches_15m')==14363
assert len(read('photos/lecture.csv'))==291
assert len(read('cadrages.csv'))==44
assert (folder/'comparer.html').read_text().count('data:image/jpeg;base64,')==124
print("Réseau et références photographiques vérifiés.")
