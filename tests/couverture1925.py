"""Contrôle des sources, des images hors ligne et des points de visite de 1925."""
import csv
import json
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[1]
a=root/'app/src/main/assets'
c=a/'chrono'
d=root/'versions/controles/Epoques'
def lire(f):
    return json.loads(f.read_text())
def codes(f):
    return {r[0] for r in list(csv.reader(f.read_text().splitlines(),delimiter=';'))[1:]}
communes={v['code']for v in lire(a/'atlas/data/territoire.json')['cities']}
assert len(communes)==29 and codes(d/'CouverturePhotos1925.csv')==codes(d/'Couverture1925.csv')==communes
fiches=lire(c/'bourgs1925/index.json')
temoins=lire(d/'Temoins1925.json')
for t in temoins:t.pop('image')
assert fiches==temoins and len(fiches)==29
assert {v['code']for v in fiches}==communes
assert sum('1949' in v['date'] for v in fiches)==17
for v in fiches:
    with Image.open(c/'bourgs1925'/(v['code']+'.webp')) as im:
        im.load()
        assert im.width>=240 and im.height>=240 and v['url'].startswith('https://')
vues=lire(c/'pva1925.json')
assert len(vues)==len({t['id'] for t in vues})==364
assert all(t['anneau'][0]==t['anneau'][-1] and t['date'][:4]in ('1923','1926')for t in vues)
selection=lire(d/'Selection1925.json')
assert set(selection.values())<={t['id'] for t in vues}
calage=lire(d/'Calage1925.json')
assert len(selection)==176 and len(calage)==120
for k,n,e,m in calage:
    assert k in selection and n>=10 and 0<=e<=15 and len(m)==6
assert sum(n for k,n,e,m in calage)==2835
photographies=list((c/'vols1925').glob('*.webp'))
assert len(photographies)==395 and {int(f.name[:2]) for f in photographies}=={11,13,15}
for f in photographies:
    with Image.open(f) as im:
        im.load()
        assert im.size==(256,256)
sols=a/'atlas/terres'
for x,y in lire(sols/'index.json'):
    with Image.open(sols/'1925'/f'{x}-{y}.png') as im:
        im.load()
        assert im.size==(256,256) and im.mode=='P'
visites=[v for v in lire(c/'visites-temps.json') if v[3]==1925]
assert len(visites)==83
assert {v[7] for v in visites if len(v)>7}==communes
assert len([v for v in visites if v[1].startswith('Gare · ')])==34
assert len([v for v in visites if v[1].startswith('Train · ')])==14
assert len([v for v in visites if v[1].startswith('Tramway · ')])==5
print('1925 · 29 communes, 83 points de visite et 395 tuiles documentaires vérifiés')
