"""Vérification indépendante du format et des repères, sans Android."""
import argparse, csv, gzip, json, struct, hashlib
from pathlib import Path
from collections import Counter

root=Path(__file__).resolve().parents[1]
assets=root/'app/src/main/assets'
parser=argparse.ArgumentParser()
parser.add_argument('--ban',type=Path,help='CSV départemental BAN compressé du 25 décembre 2026')
parser.add_argument('--territoire',type=Path,help='Territoire public généré par les parcours')
o=parser.parse_args()
src=assets/'lieux.bin'
def decode(f,fmt):
    data=f.read(struct.calcsize('>'+fmt))
    return struct.unpack('>'+fmt,data)
def index(f):
    assert f.read(4)==b'ALC3'
    size,n,first,streets,count=decode(f,'5i')
    strings=[f.read(*decode(f,'H')).decode('utf-8') for _ in range(size)]
    records={}
    for _ in range(n):
        k,lat,lon,*idx=decode(f,'17i')
        assert strings[k] not in records and 47.25<lat/1e7<47.75 and -.95<lon/1e7<-.15
        row=[strings[i] for i in idx]
        name,category,address,hours,price,info,web,phone,photo,visit,source,*keys=row
        assert name and category and source
        if photo:assert (assets/'atlas'/photo).is_file()
        if visit:assert visit=='visite-'+strings[k][2:]
        records[strings[k]]=row
    points={}
    for ident in list(records)[first:first+streets]:
        assert ident.startswith('s:')
        for _ in range(decode(f,'i')[0]):
            number,suffix,y,x,town=decode(f,'5i')
            assert 47.25<y/1e7<47.75 and -.95<x/1e7<-.15 and strings[town]
            key=ident[2:]+'_'+str(number).zfill(5)+('_'+strings[suffix] if suffix else '')
            assert key not in points
            points[key]=(x,y)
    assert count==len(points) and f.read(1)==b''
    return records,points

with src.open('rb') as f: rows,addresses=index(f)
cities=json.loads((o.territoire or (assets/'atlas/data/territoire.json')).read_text())['cities']
codes={c['code'] for c in cities}
assert len(codes)==29
assert {i[2:] for i in rows if i.startswith('c:')}==codes
if o.territoire:
    assert len(rows)>2000 and len(addresses)>1000
    assert any(p[1]=='Restaurants' for p in rows.values())
    assert any(p[1]=='Commerces' for p in rows.values())
    assert any(p[1]=='Parcs' for p in rows.values())
else:
    visits=json.loads((assets/'atlas/data/visites.json').read_text())
    assert {i[2:] for i in rows if i.startswith('v:')}=={v['id'] for v in visits}
with (root/'outils/lieux-acces.csv').open() as f: matches=list(csv.DictReader(f))
assert len(matches)==len({r['acceslibre'] for r in matches})==len({r['osm'] for r in matches})
for row in matches:
    p=rows['o:'+row['osm']]
    assert 'Acceslibre signale' in p[5] and 'Acceslibre' in p[10] and float(row['ecart_m'])<=40
    assert p[1] not in ('Adresses','Transports')
print('SHA-256',hashlib.sha256(src.read_bytes()).hexdigest())
print('Fiches',len(rows),'dont',sum(p[1]!='Adresses' for p in rows.values()),'hors Adresses')
print('Répartition',Counter(p[1] for p in rows.values()))
print('Horaires, tarif ou indication, liens, téléphones, illustrations ou photos, visites',*(sum(bool(p[i]) for p in rows.values()) for i in (3,4,6,7,8,9)))
print('Acceslibre',len(matches),'rapprochements et',sum('Acceslibre' in p[10] and k.startswith('v:') for k,p in rows.items()),'fiches Atlas')
print('Photos',sum(p[8].startswith('images/') for p in rows.values()))
print('Identifiants de voie numérotée',sum(k.startswith('s:') for k in rows),'repères numérotés',len(addresses))
print('Types de mention tarifaire',Counter('indication de gratuité OSM' if p[4].startswith('Gratuit selon') else 'payant OSM' if p[4].startswith('Payant') else 'prix ou accès' for p in rows.values() if p[4]))
if o.ban:
    remaining=addresses.copy()
    with gzip.open(o.ban,'rt',encoding='utf-8-sig') as f:
        for record in csv.DictReader(f,delimiter=';'):
            if record['code_insee'] in codes:
                assert remaining.pop(record['id'])==tuple(round(float(record[k])*1e7) for k in ('lon','lat'))
    assert not remaining
    print('BAN vérifiée intégralement, identifiants et positions concordants.')
print('OK')
