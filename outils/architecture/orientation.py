"""Recherche le côté rue de chaque enveloppe. Les entrées OSM priment."""
from collections import defaultdict, Counter
import sys, gzip, json, math
from pathlib import Path
from shapely import STRtree, points, linestrings
import numpy as np
folder=Path(sys.argv[1])
root=Path(__file__).resolve().parents[2]/'app/src/main/assets/atlas/data/sols'
blocks={int(k):int(v,16) for k,v in json.loads((folder/'limites.json').read_text()).items()}
roads=[]
markers=defaultdict(list)
seen=set()
for key in json.loads((root/'index.json').read_text())['cells']:
    for r in json.load(gzip.open(root/(key+'.bin'))):
        if r['uid'] in seen:continue
        seen.add(r['uid'])
        if r.get('type')=='front':
            markers[r['b']].append((*r['xy'][0], bool(r.get('label'))))
        if (r.get('type') or r['kind'])=='road' and not r.get('tunnel') and not r.get('bridge'):
            roads.extend(zip(r['xy'],r['xy'][1:]))
print(len(roads),len(markers),flush=True)
road=np.asarray(roads).reshape(-1,2,2)
tree=STRtree(linestrings(road))
result={}
stats=Counter()
for line in gzip.open(folder/'tuiles.gz'):
    key,rows=json.loads(line)
    candidates=[]
    for i,p,d,c,rings in rows:
        mask=blocks.get(i,0)
        k=-1
        for ring in rings:
            for a,b in zip(ring,ring[1:]+ring[:1]):
                k+=1
                u,v=b[0]-a[0],b[1]-a[1]
                length=math.hypot(u,v)
                if length<1.38 or (mask>>k)&1:continue
                u/=length;v/=length
                x,y=a[0]+u*length/2,a[1]+v*length/2
                candidates.append((x,y,u,v,length,i,k))
    best={}
    if not candidates:continue
    pt=np.array([(x+v*1.6,y-u*1.6) for x,y,u,v,*_ in candidates])
    nearest=tree.nearest(points(pt))
    for (x,y,u,v,ll,i,k),j in zip(candidates,nearest.tolist()):
        (x1,y1),(x2,y2)=roads[j]
        dx=x2-x1;dy=y2-y1
        t=max(0,min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy or 1)))
        rx=x1+dx*t-x;ry=y1+dy*t-y
        depth=rx*v-ry*u
        score=math.hypot(rx,ry)+abs(rx*u+ry*v)*1.3+(36 if depth<.6 else 0)+max(0,5.5-ll)*3
        src=0 if depth<.6 or score>44 else 1
        for xx,yy,shop in markers.get(i,()):
            off=max(0,abs((xx-x)*u+(yy-y)*v)-ll*.5)
            dist=math.hypot(off,(xx-x)*v-(yy-y)*u)
            if dist<2 and dist-10-10*shop<score:
                score=dist-10-10*shop;src=2+int(shop)
        best[i]=min(best.get(i,(1e9,)),(score,k,src,ll))
    for i,(_,k,src,ll) in best.items():
        stats[src]+=1
        result[i]=[k,src,round(ll,2)]
print(stats,flush=True)
(folder/'entrees.json').write_text(json.dumps(result,separators=(',',':')))
