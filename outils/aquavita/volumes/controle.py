"""Comparer les volumes déduits aux cellules du MNS. Ce diagnostic est interne au calage."""
import csv, gzip, sys
from pathlib import Path
import numpy as np
from generer import batiments,docs
from lecture_volumes import lire_volume

def echantillonner(row,initial=False):
    i,c,p,rings,px,_,_,_,_,obs=row
    sol,verts,faces=lire_volume(i)
    xyz=np.array(verts);xyz[:,1]*=-1
    # Inversion de la transformation locale des contours vers la grille IGN.
    # Approximation affine à l'échelle de chaque bâtiment.
    matrice=np.linalg.lstsq(np.c_[px,np.ones(len(px))],np.vstack(rings),rcond=None)[0]
    x,y=(np.c_[obs[:,:2],np.ones(len(obs))]@matrice).T
    pred=np.full(len(obs),np.nan)
    for a,b,c in faces:
        u,v,w=xyz[b]-xyz[a]
        d,e,f=xyz[c]-xyz[a]
        det=u*e-v*d
        xx=x-xyz[a,0];yy=y-xyz[a,1]
        l=(xx*e-yy*d)/det
        m=(yy*u-xx*v)/det
        ok=(l>=-1e-6)&(m>=-1e-6)&(l+m<=1.000001)
        pred[ok]=xyz[a,2]+w*l[ok]+f*m[ok]
    ok=np.isfinite(pred)
    z=obs[ok,2].astype(float)
    avant=np.abs(z-sol-p['h'])
    apres=np.abs(z-pred[ok])
    # Filtre identique au contrôle antérieur pour isoler les valeurs
    # compatibles avec une toiture, sans utiliser le nouveau maillage.
    g=row[6]
    h=p['h']
    vals=obs[ok,2]
    retenus=(g>0)&(vals>g+max(1.,min(3.,.31*h)))&(vals<g+h+8)
    if initial:return z-sol,pred[ok]-sol,retenus
    return np.array([1,len(obs),len(z),np.sum(avant),np.sum(apres),np.sum(retenus),np.sum(avant[retenus]),np.sum(apres[retenus])])
if __name__=='__main__':
    with gzip.open(docs/'volumes.csv.gz','rt') as source:
        modes={int(r['id_bdtopo']):r['mode'] for r in csv.DictReader(source,delimiter=';')}
    totaux={}
    vides=0
    for row in batiments(Path(sys.argv[1])):
        mode=modes[row[0]]
        vides+=not len(row[-1])
        values=echantillonner(row)
        if mode=='paliers MNS':
            print(row[0],int(values[2]),np.round(values[3:5]/values[2],3))
        for group in ('tous',mode,'calés' if mode!='typologie' else 'déduits'):
            totaux[group]=totaux.get(group,np.zeros(8))+values
    for k,v in sorted(totaux.items()):
        print(k,*map(int,v[:3]),*np.round(v[3:5]/v[2],3),'dont compatibles',int(v[5]),*np.round(v[6:]/max(1,v[5]),3))
    print('sans point',vides)
