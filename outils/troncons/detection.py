"""Indices spatiaux isolés de la végétation, à confirmer sur les planches de contrôle."""
from reseau import *
from scipy.spatial import cKDTree
from scipy.ndimage import maximum_filter1d
def load():
    src=cache/'obj.json'
    if not src.exists():src.write_text(json.dumps(list(objects().values())))
    return json.loads(src.read_text())
base=load()
inventory=[o for o in base if o['kind']!='wire']
wires=[s.LineString(o['xy'])for o in base if o['kind']=='wire']
wiretree=s.STRtree(wires)
terrain=s.STRtree([s.Point(o['xy'][0])for o in inventory])
def axes(p):
    pt=s.Point(p);a=[]
    for i in wiretree.query(pt,predicate='dwithin',distance=9):
        line=wires[i];k=line.project(pt)
        if k<.03 or k>line.length-.03:continue
        foot=np.array(line.interpolate(k).coords[0])
        if any(math.dist(foot,b[1])<.9 for b in a):continue
        a.append((math.dist(foot,p),foot))
    return sorted(a,key=lambda z:z[0])
def dirloc(line,t):
    b=np.array(line.interpolate(np.clip(t+1.,0,line.length)).coords[0])
    a=np.array(line.interpolate(np.clip(t-1.,0,line.length)).coords[0])
    return (b-a)/math.dist(a,b)
def position(line,t,u):
    v=dirloc(line,t)
    a=np.array(line.interpolate(np.clip(t,0,line.length)).coords[0])
    return a+u*np.array([-v[1],v[0]])
def candidats(k):
    line=segments[k]
    q=np.load(cache/(k+'.profil')).astype(float)
    arr=q[(q[:,4]>=0)&(q[:,4]<=line.length)]
    tr=cKDTree(q[:,:2])
    # Détecter les sommets isolés des mâts et les têtes lumineuses.
    # Filtre vectorisé pour éviter de considérer les toitures / canopées.
    high=arr[(arr[:,2]>3.75)&(arr[:,2]<11)&(np.abs(arr[:,5])<19.2)]
    n=tr.query_ball_point(high[:,:2],1.18,return_length=True)
    high=high[n<=43]
    high=high[(high[:,3]!=6)]
    top=cKDTree(high[:,:2])
    count=top.query_ball_point(high[:,:2],.42,return_length=True)
    seen=set();heads=[]
    for i in np.argsort(-count):
        if i in seen:continue
        a=high[i];z=a[2]
        ids=top.query_ball_point(a[:2],.4)
        l=high[ids]
        l=l[l[:,2]>l[:,2].max()-.38]
        if z<l[:,2].max()-.35:continue
        pt=l[:,:2].mean(0);z=l[:,2].max()
        seen.update(top.query_ball_point(pt,.67))
        local=q[tr.query_ball_point(pt,1.3)]
        if (local[:,2]>z+.4).any():continue
        near=np.linalg.norm(local[:,:2]-pt,axis=1)
        low=(local[:,2]>.85)&(local[:,2]<z-1.05)
        if np.sum((near>.36)&low)>12:continue
        # Peu de points voisins à la même altitude, hors du disque de tête.
        crown=(near>.58)&(local[:,2]>z-.54)
        if np.sum(crown)>8:continue
        if len(l)<2 and not 7.72<z<8.76:continue
        t=l[:,4].mean();h=l[:,5].mean()
        ids=terrain.query(s.Point(pt),predicate='dwithin',distance=2.8)
        lamps=[(math.dist(pt,inventory[i]['xy'][0]),inventory[i]['uid']) for i in ids if inventory[i]['kind']=='lamp']
        posts=[(math.dist(pt,inventory[i]['xy'][0]),inventory[i]['uid']) for i in ids if inventory[i]['kind']=='support']
        post=min(posts,default=(None,None))
        lamp=min(lamps,default=(None,None))
        v=dirloc(line,t)
        # Traces d'une console à 6–7,3 m, perpendiculaire au tracé.
        prox=q[tr.query_ball_point(pt,8.5)]
        u=(prox[:,:2]-pt)@v
        cross=(prox[:,2]>6.05)&(prox[:,2]<7.4)&(np.abs(u)<.68)
        cross=np.unique(np.rint((prox[cross,5]-h)*2.5))*.4
        reach=0 if len(cross)<2 else np.ptp(cross)
        mid=low&(near<.34)
        bases=local[mid,:]
        levels=len(np.unique(np.floor(bases[:,2])))
        heads.append(dict(x=pt[0],y=pt[1],z=z,h=h,t=t,n=len(l),v=levels,obstacles=int(crown.sum()),lamp=lamp,post=post,score=len(cross),span=reach))
    # Les consoles sont plus visibles que le sommet de certains mâts.
    # Chercher les alignements transversaux quasiment perpendiculaires aux voies.
    p=arr[(arr[:,2]>6.13)&(arr[:,2]<7.28)&(np.abs(arr[:,5])<7)]
    if not len(p):return heads,[]
    d=np.rint(p[:,4]*4).astype(int);u=np.rint(p[:,5]*2.5).astype(int)+18
    raster=np.zeros((math.ceil(line.length*4)+1,37),bool)
    raster[d,u]=True
    score=maximum_filter1d(raster,5,axis=0).sum(1)
    seen=set();arms=[]
    for i in np.argsort(-score):
        if score[i]<5:break
        if i in seen:continue
        seen.update(range(i-16,i+17))
        l=p[np.abs(d-i)<3]
        if np.ptp(l[:,5])<2.1 or len(l)>65:continue
        t=float(np.median(l[:,4]))
        if any(abs(h['t']-t)<1 and abs(h['h'])<7 and h['z']>7.72 for h in heads):continue
        v=dirloc(line,t)
        pt=position(line,t,-1.62)
        geom=axes(pt)
        if len(geom)<2:continue
        foot=(geom[0][1]+geom[1][1])*.5
        D=math.dist(geom[0][1],geom[1][1])
        if not 2.85<D<6.2:continue
        c=(l[:,:2]-foot)@np.array([-v[1],v[0]])
        prox=q[tr.query_ball_point(foot,1.25)]
        if np.sum((prox[:,2]<5.7)&(prox[:,2]>1))>14:continue
        if len(terrain.query(s.Point(foot),predicate='dwithin',distance=4.8)):continue
        arms.append(dict(x=foot[0],y=foot[1],z=8.1,t=t,n=len(l),w=D,left=c.min(),right=c.max(),score=int(score[i])))
    return sorted(heads,key=lambda a:a['t']),sorted(arms,key=lambda a:a['t'])
if __name__=='__main__':
    import sys
    for k in sys.argv[1:] or segments:
        if not (cache/(k+'.profil')).exists():continue
        h,a=candidats(k)
        (cache/(k+'.scan')).write_text(json.dumps([h,a]))
        print(k,len(h),len(a))
