"""Recrée l’index nocturne sans charger les tuiles de voirie au dézoom."""
from pathlib import Path
import gzip, json, math
root=Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas'
folder=root/'data/sols'
lights={}

def indexer(item):
    x,y=item['xy'][0]
    x+=math.cos(item['angle'])*item.get('arm',0)
    y+=math.sin(item['angle'])*item.get('arm',0)
    lights[item['uid']]=[round(x*10),round(y*10),round(item['h']*10),int(item.get('lampType')=='led')]

for cell in json.loads((folder/'index.json').read_text())['cells']:
    with gzip.open(folder/(cell+'.bin')) as stream:
        for item in json.load(stream):
            if item.get('kind')!='lamp':continue
            indexer(item)
ajouts=json.loads(Path(__file__).with_name('lampadaires.json').read_text())
for item in ajouts:
    assert item['uid'] not in lights and item['kind']=='lamp'
    indexer(item)
placements=json.loads((root/'tram-implantations.js').read_text().split('export const implantations=',1)[1])
for item in placements:
    if item['kind']=='lamp':indexer(item)
grid={}
for _,(x,y,h,t) in sorted(lights.items()):
    grid.setdefault(f'{x//3200}:{y//3200}',[]).extend([x,y,h,t])
print(len(lights),'points lumineux dans',len(grid),'cellules')
(root/'lampes.js').write_text('// © contributeurs OpenStreetMap et IGN. ODbL 1.0 et Licence Ouverte 2.0. Voir outils/index_lumieres.py.\nexport const lampes='+json.dumps(grid,separators=(',',':'))+'\n')
(root/'lampes-releves.js').write_text('// © IGN, Licence Ouverte 2.0. Voir outils/index_lumieres.py et docs/mobilier.md.\nexport const nouvellesLampes='+json.dumps(ajouts,ensure_ascii=False,separators=(',',':'))+'\n')
