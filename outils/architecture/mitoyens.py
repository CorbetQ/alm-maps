"""Recherche vectorielle du dégagement de chaque pan, dans toutes les tuiles à la fois."""
import gzip, json, math, sys
from pathlib import Path
import numpy as np
from shapely import Polygon, STRtree, points
def rows():
    for line in gzip.open(sys.argv[1]):
        yield from json.loads(line)[1]
def area(r):
    return sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(r,r[1:]+r[:1]))
def polygons(rings):
    group = []
    for r in rings:
        if area(r)>0 and group:
            yield Polygon(group[0],group[1:])
            group=[]
        group.append(r)
    yield Polygon(group[0],group[1:])
shapes,ids=[],[]
for i,p,d,c,rings in rows():
    for poly in polygons(rings):
        shapes.append(poly)
        ids.append(i)
tree=STRtree(shapes)
owners=np.array(ids)
blocks={}
hits=0
# Les trois sondes regardent vers l'extérieur de l'anneau (Y vers le sud).
# Pour les saillies profondes, la portée du test monte jusqu'à 1,08 m.
for line in gzip.open(sys.argv[1]):
    key,features=json.loads(line)
    x=[];y=[];tests=[]
    for i,p,d,c,rings in features:
        k=0
        for r in rings:
            for a,b in zip(r,r[1:]+r[:1]):
                u,v=b[0]-a[0],b[1]-a[1]
                length=math.hypot(u,v)
                if length>=1.38:
                    for part in (.14,.5,.86):
                        for gap in (.28,1.08):
                            x.append(a[0]+u*part+v*gap/length)
                            y.append(a[1]+v*part-u*gap/length)
                            tests.append((i,k))
                k+=1
    e,f=tree.query(points(x,y),predicate='within')
    for j in e:
        i,k=tests[j]
        blocks[i]=blocks.get(i,0)|(1<<k)
        hits+=1
print(len(shapes),'polygones,',len(blocks),'objets limitrophes,',sum(m.bit_count() for m in blocks.values()),'pans à protéger')
Path(sys.argv[2]).write_text(json.dumps({i:hex(v) for i,v in blocks.items()}))
