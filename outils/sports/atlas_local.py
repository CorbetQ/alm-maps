"""Compter les surfaces de la version de référence avant application des nouveaux styles."""
from contexte import *
import gzip
def atlas():
    p=cache/'atlas.json'
    if p.exists():return json.loads(p.read_text())
    d={}
    folder=A/'data/sols'
    for m in sorted(folder.glob('*_*.bin')):
        for o in json.load(gzip.open(m)):
            if o.get('type')in ('pitch','swimming_pool'):
                d[o['id']]=o
    p.write_text(json.dumps(d,ensure_ascii=False))
    return d
if __name__=='__main__':
    d=atlas()
    print(len(d),Counter(o.get('sport')or o['type']for o in d.values()).most_common(26))
