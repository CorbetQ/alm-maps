"""Associer les photographies 360° aux pans BD TOPO depuis les positions Panoramax."""
import csv,json,gzip,sys
from collections import defaultdict, Counter
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import shapely as sh

src,tuile,out=map(Path,sys.argv[1:4])
lic=sys.argv[4] if len(sys.argv)>4 else 'etalab-2.0'
out.mkdir(exist_ok=True,parents=True)
seq={p.stem:json.load(open(p)) for p in (src/'sequences').glob('*.json')}
photos=[]
for row in csv.reader(open(src/'all.csv'),delimiter=';'):
    id,x,y,day,az,typ,uid,_,sid=row
    info=seq.get(sid,{})
    if typ!='equirectangular' or info.get('license')!=lic or not az: continue
    nom=info['providers'][0]['name']
    if '@' not in nom and (lic=='CC-BY-SA-4.0' or nom in ('mw014','geovelo','al-ign')):
        photos.append([id,float(x),float(y),day,float(az),nom])
(out/'angles.json').write_text(json.dumps(photos))
codes={int(r[0]):r[1] for r in list(csv.reader(gzip.open('docs/saint-aubin/controle/inventaire.csv.gz','rt'),delimiter=';'))[1:]}
cam=np.array([p[1:3] for p in photos])
index=cKDTree(cam)
polys=[]
for line in gzip.open(tuile,'rt'):
    for num,p,_,_,rings in json.loads(line)[1]:
        polys.append(sh.Polygon(rings[0]))
tree=sh.STRtree(polys)
print('Index',len(polys),len(cam),flush=True)
rows=[]
for line in gzip.open(tuile,'rt'):
    edges=[]
    for num,p,_,_,rings in json.loads(line)[1]:
        if p['h']<2.6: continue
        r=rings[0]
        signe=1 if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(r,r[1:]+r[:1]))>0 else -1
        for k,((x,y),(X,Y)) in enumerate(zip(r,r[1:]+r[:1])):
            if (X-x)**2+(Y-y)**2>=10.24:
                edges.append((x,y,X,Y,signe,num,k,p['h']))
    if not edges: continue
    e=np.array(edges)
    m=(e[:,:2]+e[:,2:4])/2
    indices=index.query_ball_point(m,26)
    ok=np.array([len(t)>=2 for t in indices])
    if not ok.any(): continue
    i=np.repeat(np.where(ok)[0],list(map(len,indices[ok])))
    j=np.concatenate(indices[ok]).astype(int)
    d=cam[j]-m[i]
    l=np.linalg.norm(d,axis=1)
    w=e[i,2:4]-e[i,:2]
    face=(d[:,0]*w[:,1]-d[:,1]*w[:,0])*e[i,4]/np.maximum(.01,l)/np.linalg.norm(w,axis=1)
    cond=(l>=5.2)&(face>.72)
    i,j,l,face=i[cond],j[cond],l[cond],face[cond]
    if not len(i): continue
    a,b=e[i,:2],e[i,2:4]
    orig=cam[j]
    valid=np.ones(len(i),bool)
    for t in [.5,.2,.8]:
        ends=a+t*(b-a)
        ids=np.where(valid)[0]
        if not len(ids): break
        segments=sh.linestrings(np.stack((orig[ids],ends[ids]*.98+orig[ids]*.02),axis=1))
        hit=tree.query(segments,predicate='intersects')[0]
        valid[ids[hit]]=False
    poss=defaultdict(list)
    for n in np.where(valid)[0]:
        poss[i[n]].append((l[n]/face[n]**2,int(j[n])))
    for ix,candidates in poss.items():
        if len(candidates)<2:continue
        x,y,X,Y,s,num,k,h=edges[ix]
        lst=sorted(candidates)
        selected=[]
        for _,pic in lst:
            if all(np.linalg.norm(cam[pic]-cam[o])>=2.6 for o in selected):selected.append(pic)
            if len(selected)==5: break
        if len(selected)>=2:
            rows.append([codes[num],num,k,x,y,X,Y,h,selected])
print('Potentiel',len(rows),len(set(r[1] for r in rows)),Counter(r[0] for r in rows),flush=True)
(out/'pans.json').write_text(json.dumps(rows,separators=(',',':')))
