"""Rapporter les altitudes au sol LiDAR interpolé sur un pas de 40 cm."""
from reseau import *
from scipy.ndimage import distance_transform_edt
def normalise(path):
    out=path.with_suffix('.horssol')
    if out.exists():return
    cloud=np.load(path)
    if not len(cloud):return
    i,j=np.floor((cloud[:,:2]-cloud[:,:2].min(0))/.4).astype('i').T
    grid=np.full((i.max()+1,j.max()+1),np.inf,'f')
    mask=cloud[:,3]==2
    np.minimum.at(grid,(i[mask],j[mask]),cloud[mask,2])
    if not mask.any():return
    indices=distance_transform_edt(np.isinf(grid),return_distances=False,return_indices=True)
    mask=~mask
    i,j=i[mask],j[mask]
    ii,jj=indices[:,i,j]
    q=cloud[mask]
    q[:,2]-=grid[ii,jj]
    select=((ii-i)**2+(jj-j)**2<32**2)&(q[:,2]>.5)&(q[:,2]<14)
    with out.open('wb') as f:np.save(f,q[select])
    print(path.stem,len(cloud),select.sum())
if __name__=='__main__':
    import sys,time
    while True:
        for path in sorted(cache.glob('04??_????.npy')):
            if path.with_suffix('.json').exists():normalise(path)
        if len(list(cache.glob('*.horssol')))>=25 or '--veille' not in sys.argv:break
        time.sleep(3)
