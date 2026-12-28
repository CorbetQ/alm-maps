"""Rectification de la bande de 42 m à partir des extraits de BD ORTHO."""
from reseau import *
from PIL import Image
def lire(k):
    return json.loads((cache/(k+'.json')).read_text())
def carte(k):
    line=segments[k]
    pts=sample(line,1/6)
    d=np.arange(len(pts))
    v=pts[np.minimum(d+7,len(d)-1)]-pts[np.maximum(d-7,0)]
    v/=np.linalg.norm(v,axis=1)[:,None]
    x,y=(pts[:,None,:]+np.arange(-126,126)[None,:,None]/6*np.stack([-v[:,1],v[:,0]],1)[:,None,:]).T
    out=np.zeros((*x.shape,3),np.uint8)
    d0=np.full(len(pts),np.inf)
    for pic in lire(k):
        if pic['type']!='IGN':continue
        d=np.hypot(pts[:,0]-pic['x'],pts[:,1]-pic['y'])
        mask=(d<d0)&(d<87)
        if not mask.any():continue
        d0[mask]=d[mask]
        p=np.asarray(Image.open(cache/pic['name']))
        i=np.floor(768+(x[:,mask]-pic['x'])/pic['step']).astype(int)
        j=np.floor(768+(y[:,mask]-pic['y'])/pic['step']).astype(int)
        assert i.min()>=0 and i.max()<1536 and j.min()>=0 and j.max()<1536
        out[:,mask]=p[j,i]
    assert np.max(d0)<84
    Image.fromarray(out).save(cache/(k+'.png'))
    print(k,out.shape[1])
if __name__=='__main__':
    import sys
    for k in sys.argv[1:] or segments:
        if not (cache/(k+'.png')).exists():carte(k)
