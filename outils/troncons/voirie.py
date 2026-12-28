"""Exclure les chaussées polygonales et emprises de voie au placement."""
from reseau import *
def reseau():
    folder=A/'data/sols'
    data={}
    for path in folder.glob('*_*.bin'):
        i,j=(int(v)*1650 for v in path.stem.split('_'))
        area=s.box(i-52,j-52,i+1702,j+1702)
        if not any(t.intersects(area)for t in segments.values()):continue
        for o in json.load(gzip.open(path)):
            if o['kind']=='asphalte' and len(o['xy'])>=3:
                data[o['uid']]=s.Polygon(o['xy'],o.get('holes')).buffer(.09)
    (cache/'routes.wkb').write_bytes(s.MultiPolygon([p for part in data.values()for p in s.get_parts(part) if not p.is_empty]).wkb)
if __name__=='__main__':reseau()
