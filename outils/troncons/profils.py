"""Reprojeter LiDAR et orthophoto en direction et distance transversale à la ligne."""
from reseau import *
from scipy.spatial import cKDTree
def voisin(k):
    lo,la=lam(*sample(segments[k]).T)
    return {f'{int((x+i)//1000):04d}_{int((y+j)//1000+1):04d}' for x,y in zip(lo,la) for i in (-25,25) for j in (-25,25)}
def profils(k):
    line=segments[k]
    pts=sample(line,.15)
    tree=cKDTree(pts)
    qs=[]
    for stem in sorted(voisin(k)):
        path=cache/(stem+'.horssol')
        cl=np.load(path,mmap_mode='r')
        x,y,a,b=line.bounds
        keep=(cl[:,0]>x-25)&(cl[:,0]<a+25)&(cl[:,1]>y-25)&(cl[:,1]<b+25)
        q=cl[keep]
        d,i=tree.query(q[:,:2],distance_upper_bound=24)
        q=q[d<24];i=i[d<24]
        vec=pts[np.minimum(i+8,len(pts)-1)]-pts[np.maximum(i-8,0)]
        vec=vec/np.linalg.norm(vec,axis=1)[:,None]
        delta=q[:,:2]-pts[i]
        lateral=delta[:,1]*vec[:,0]-delta[:,0]*vec[:,1]
        absc=line.length*i/(len(pts)-1)+np.sum(vec*delta,axis=1)
        qs.append(np.column_stack((q,absc,lateral)).astype('f'))
    with (cache/(k+'.profil')).open('wb') as f:np.save(f,np.concatenate(qs))
    print(k,sum(len(q)for q in qs))
if __name__=='__main__':
    import sys,time
    while True:
        available={p.stem for p in cache.glob('*.horssol') }
        left=[k for k in segments if not (cache/(k+'.profil')).exists()]
        for k in left:
            if not voisin(k)-available:profils(k)
        if not left or '--veille' not in sys.argv:break
        time.sleep(8)
