"""Croisement de deux inventaires. Les distances planimétriques ne prouvent pas la visibilité."""
from voir import *
from collections import defaultdict,Counter
import pickle
pub=root/'docs/rocade/photos'
def routes():
    # Cache optionnel local au lieu de relire les mêmes 322 fichiers.
    if len(sys.argv)>3:
        store=pickle.load(open(sys.argv[3],'rb'))
    else:
        store={}
        for f in sorted((data/'sols').glob('*.bin')):
            for r in json.load(gzip.open(f)):
                if r.get('motor'):store.setdefault(r['uid'],r)
    return sorted([r for r in store.values()if r.get('motor')],key=lambda r:r['uid'])
def by_city(polys,pts):
    idx=np.full(len(pts),-1,dtype=np.int16)
    x,y=sh.get_coordinates(pts).T
    sh.prepare(polys)
    for k,g in enumerate(polys):
        a,b,c,d=g.bounds
        keep=np.where((x>=a)&(x<=c)&(y>=b)&(y<=d)&(idx<0))[0]
        idx[keep[sh.intersects_xy(g,x[keep],y[keep])]]=k
    return idx
def nodes(rows):
    # Agrégation des branches sortantes distinctes. Les indices historiques
    # de sommets des carrefours précèdent la densification, on ne les réutilise pas.
    from collections import Counter
    key=lambda p:(int(round(p[0]*100)),int(round(p[1]*100)))
    count=Counter(key(p)for r in rows for p in r['xy'])
    out=defaultdict(list)
    for i,r in enumerate(rows):
        line=r['xy']
        for k,v in enumerate(line):
            xy=key(v)
            if count[xy]<2:continue
            if k>0:out[xy].append((i,key(line[k-1])))
            if k<len(line)-1:out[xy].append((i,key(line[k+1])))
    result=[]
    for xy,branches in out.items():
        degree=len({b for _,b in branches if b!=xy})
        ids=sorted({i for i,_ in branches})
        if degree>=3 and len(ids)>1:result.append((xy[0]/100,xy[1]/100,ids,degree))
    return sorted(result)
def analyse():
    rows=routes();assert len(rows)==33383
    a=load();xy=np.array([(float(r[1]),float(r[2]))for r in a])
    polygons,_=limits();polys=np.array(polygons)
    geo=by_city(polys,sh.points(xy))
    ok=np.where(geo>=0)[0];a=[a[j]for j in ok];xy=xy[ok];geo=geo[ok]
    print('positions',len(a),np.bincount(geo,minlength=29),flush=True)
    tree=cKDTree(xy)
    cross=nodes(rows);xc=np.array([[x,y]for x,y,*_ in cross])
    cc=by_city(polys,sh.points(xc))
    dc,nc=tree.query(xc)
    print('noeuds',len(cross),'près',sum(dc<=20),flush=True)
    # Couverture de chaque axe par intervalles égaux de 5 m au maximum.
    line=sh.linestrings(np.vstack([r['xy']for r in rows]),indices=np.repeat(np.arange(len(rows)),[len(r['xy'])for r in rows]))
    length=sh.length(line)
    count=np.maximum(1,np.ceil(length/5).astype(int))
    rid=np.repeat(np.arange(len(rows)),count)
    offsets=(np.arange(len(rid))+.5-np.repeat(np.cumsum(count)-count,count))/count[rid]
    pts=sh.get_coordinates(sh.line_interpolate_point(line[rid],offsets,normalized=True))
    d,n=tree.query(pts)
    cover=np.bincount(rid,weights=d<=15,minlength=len(rows));strict=np.bincount(rid,weights=d<=5,minlength=len(rows))
    bymid={int(r['uid']):r['commune_milieu'] for r in csv.DictReader(gzip.open(pub.parent/'axes.csv.gz','rt',encoding='utf-8-sig'),delimiter=';')}
    rc=np.array([{c['name']:i for i,c in enumerate(cities)}.get(bymid[r['uid']],-1) for r in rows])
    assert min(rc)>=0
    print('couverture',sum(cover>0),sum(strict>0),sum(length*cover/count),sum(length),sum(cover),sum(count),flush=True)
    np.savez(work/'couverture.npz',xy=xy,geo=geo,xc=xc,cc=cc,dc=dc,nc=nc,rc=rc,length=length,count=count,cover=cover,strict=strict)
    pickle.dump((a,rows,cross),open(work/'axes.pickle','wb'),protocol=5)
    print('sélection prête',flush=True)
    # Plus proche axe en distance euclidienne exacte, sans assimiler
    # la hauteur d'un tablier à celle du chemin qui passe au-dessous.
    p=sh.points(xy)
    ids=sh.STRtree(line).nearest(p);dist=sh.distance(line[ids],p)
    best=np.full(len(rows),-1)
    for j in np.argsort(-dist):best[ids[j]]=j
    number=np.bincount(ids[dist<=15],minlength=len(rows))
    # Pour chaque axe y compris sans affectation, première photo la plus proche.
    near=sh.STRtree(p).nearest(line);distance=sh.distance(line,p[near])
    print('associations',sum(dist<=15),sum(number>0),sum(distance<=15),flush=True)
    np.savez(work/'associations.npz',ids=ids,dist=dist,best=best,number=number,near=near,distance=distance)
def read():
    return pickle.load(open(work/'axes.pickle','rb')),dict(np.load(work/'couverture.npz'))
if __name__=='__main__':analyse()
