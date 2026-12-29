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
assert len(selection)==len(set(selection.values()))==315 and len(calage)==292
for k,n,e,m in calage:
    assert k in selection and n>=10 and 0<=e<=15 and len(m)==6
assert sum(n for k,n,e,m in calage)==13174
directs={k for k,n,e,m in calage}
indirects=set(lire(d/'Indirect1925.json'))
assert indirects<directs and len(directs-indirects)==229
assert all(n>=40 for k,n,e,m in calage if k in indirects)
def taux(path):
    return {r['code']:float(r['part_pourcent']) for r in csv.DictReader(path.read_text().splitlines(), delimiter=';')}
avant=taux(d/'CouverturePhotos1925-v4.csv')
apres=taux(d/'CouverturePhotos1925.csv')
assert set(avant)==set(apres)==communes
assert all(avant[k]<=apres[k]<=100 for k in communes)
assert sum(avant[k]<apres[k]for k in communes)==16
assert {k:f"{v:.2f}".replace('.',',')for k,v in apres.items()}==lire(c/'couverture1925.json')
import struct
rangs=set()
with (c/'sources1925.bin').open('rb') as index:
    x0,y0,w,h=struct.unpack('>4i',index.read(16))
    assert 0<w<65536 and 0<h<65536
    for _ in range(h):
        n=struct.unpack('>H',index.read(2))[0]
        bord=-1
        for i,(x,r) in enumerate(struct.iter_unpack('>2H',index.read(n*4))):
            assert bord<x<w and (i or not x) and r<=len(vues)
            bord=x
            if r:rangs.add(vues[r-1]['id'])
        assert bord>=0
    assert not index.read()
assert len(rangs)==249 and rangs.issubset({selection[k]for k in directs})
photographies=list((c/'vols1925').glob('*.webp'))
assert len(photographies)==401 and {int(f.name[:2]) for f in photographies}=={11,13,15}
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
assert len(visites)==111
assert {v[7] for v in visites if len(v)>7}==communes
assert len([v for v in visites if v[1].startswith('Gare · ')])==34
assert len([v for v in visites if v[1].startswith('Train · ')])==14
assert len([v for v in visites if v[1].startswith('Tramway · ')])==5
print('1925 · 29 communes, 111 points de visite et 401 tuiles documentaires vérifiés')
