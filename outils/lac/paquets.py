"""Construit l'index des fichiers de détail de l'atlas (avec tampon de 230 m)."""
from math import radians,cos,asinh,tan,pi
from pathlib import Path
import json,hashlib
from shapely import Polygon,box,union_all
assets=Path('app/src/main/assets')
cities=json.load(open(assets/'atlas/data/territoire.json'))['cities']
r=6378137*cos(radians(47.47))
cx=r*radians(-.555)
cy=-r*asinh(tan(radians(47.47)))
def proj(x,y):return r*radians(x)-cx,-r*asinh(tan(radians(y)))-cy
regions=[union_all([Polygon([proj(*p) for p in ring]).buffer(0) for ring in c['border'] if len(ring)>2]).buffer(230) for c in cities]
def tile(z,x,y):
    width=2*pi*r/(2**z)
    left=x*width-pi*r-cx
    top=y*width-pi*r-cy
    return box(left,top,left+width,top+width)
rows=[]
for line in Path('versions/atlas-1.1.0.sha256').read_text().splitlines():
    sha,name=line.split('  ',1)
    if not name.startswith('atlas/data/') or not name.endswith(('.webp','.bin')):continue
    group=name.split('/')[2]
    file=assets/name
    if '/mns/z/' in name:continue
    if group=='sols':
        x,y=map(int,file.stem.split('_'));bounds=box(x*1650,y*1650,(x+1)*1650,(y+1)*1650)
    elif group=='ortho':bounds=tile(*map(int,file.stem.split('_')))
    elif group=='mns':bounds=tile(14,int(file.parent.name),int(file.stem))
    else:continue
    assert hashlib.sha256(file.read_bytes()).hexdigest()==sha
    ids=[i for i,p in enumerate(regions) if p.intersects(bounds)]
    if not ids:ids=[min(range(len(regions)),key=lambda i:regions[i].distance(bounds))]
    rows.append([name[len('atlas/'):],sha,file.stat().st_size,ids])
index=dict(names=[c['name'] for c in cities],tiles=rows)
assert len(cities)==29 and all(any(i in row[3] for row in rows) for i in range(29))
(assets/'packs.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')))
print(len(rows),sum(row[2] for row in rows),'octets',sum(len(row[3])>1 for row in rows),'tuiles communes',rows[0])
