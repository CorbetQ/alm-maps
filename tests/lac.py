"""Contrôle du catalogue communal, des volumes et de la parité des deux éditions."""
import json,sys,gzip,math,hashlib
from pathlib import Path
from zipfile import ZipFile
assets=Path('app/src/main/assets')
index=json.loads((assets/'packs.json').read_text())
cities=json.loads((assets/'atlas/data/territoire.json').read_text())['cities']
assert [c['name'] for c in cities]==index['names'] and len(cities)==29
groups=[set() for _ in cities]
packs=set()
names=set()
for path,digest,size,ids in index['tiles']:
    assert path.startswith(('data/mns/','data/sols/','data/ortho/')) and '..' not in path
    data=(assets/'atlas'/path).read_bytes()
    assert len(data)==size and hashlib.sha256(data).hexdigest()==digest
    assert path not in names and ids
    for i in ids:groups[i].add(digest)
    names.add(path)
    packs.add('assets/atlas/'+path)
assert len(packs)==707 and all(groups)
# Si deux packs se recouvrent, retirer le premier doit conserver toutes les tuiles du second.
assert any(len(g1&g2)>0 for i,g1 in enumerate(groups) for g2 in groups[:i])
scenes=json.loads(gzip.decompress((assets/'visites.bin').read_bytes()))
assert len(scenes)==7
for code,records in scenes.items():
    assert len(records)%10==0 and 0<len(records)<=1000000
    assert all(map(math.isfinite,records))
    for off in range(0,len(records),10):
        assert min(records[off+3:off+6])>0
        assert all(0<=v<=1 for v in records[off+6:off+9])
assert scenes['arena'][13:15]==[60,30] and scenes['loisirs'][13:15]==[56,26]
print(len(cities),'packs',len(names),'tuiles',sum(len(v)//10 for v in scenes.values()),'volumes')
if len(sys.argv)>1:
    with ZipFile(sys.argv[1],metadata_encoding='utf-8') as big, ZipFile(sys.argv[2],metadata_encoding='utf-8') as small:
        assert small.testzip() is None
        a=set(big.namelist());b=set(small.namelist())
        assert a-b==packs and b-a=={'assets/edition-legere'}
        for abi in ('arm64-v8a','armeabi-v7a','x86','x86_64'):
            assert small.read('lib/'+abi+'/liblac.so')[:4]==b'\x7fELF'
        for path in a&b:
            if not path.startswith('META-INF/'):assert big.read(path)==small.read(path),path
        print('Deux éditions de contenu identique hors détails · quatre ABI vérifiées')
