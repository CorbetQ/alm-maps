"""Contrôle complet des dalles livrées. Dépend uniquement de NumPy."""
import gzip, json, math, sys
from pathlib import Path
import numpy as np

def lire(dossier,nom,m):
    largeur,hauteur=m['width'],m['height']
    cw,ch,nx,ny=(m[k] for k in ('cw','ch','nx','ny'))
    assert cw==ch==512
    assert nx==math.ceil((largeur-1)/cw) and ny==math.ceil((hauteur-1)/ch)
    sortie=np.empty((hauteur,largeur),dtype=np.int16)
    n=0
    for j in range(ny):
        for i in range(nx):
            x=i*cw;y=j*ch
            cible=sortie[y:y+ch+1,x:x+cw+1]
            chemin=dossier/f'{nom}-{j*nx+i}.bin'
            raw=gzip.decompress(chemin.read_bytes())
            assert len(raw)==cible.size*2,chemin
            z=np.frombuffer(raw,'<i2').reshape(cible.shape).cumsum(axis=0,dtype=np.int32)
            assert z.min()>=100 and z.max()<=2000,chemin
            if i:
                assert np.array_equal(cible[:,0],z[:,0]),(chemin,'bord ouest')
                n+=len(z)
            if j:
                assert np.array_equal(cible[0],z[0]),(chemin,'bord nord')
                n+=len(z[0])
            cible[:]=z
    print(nom,nx*ny,'dalles',sortie.size,'points',n,'contrôles de bord',sortie.min()/10,sortie.max()/10,'m')
    return sortie

def echantillon(grille,m,x,y):
    u=(x-m['x'])/m['step'];v=(y-m['y'])/m['step']
    h,w=grille.shape
    assert (u>=0).all() and (u<=w-1).all() and (v>=0).all() and (v<=h-1).all()
    i=np.minimum(u.astype(int),w-2);j=np.minimum(v.astype(int),h-2)
    a=u-i;b=v-j
    return ((1-a)*(1-b)*grille[j,i]+a*(1-b)*grille[j,i+1]
            +(1-a)*b*grille[j+1,i]+a*b*grille[j+1,i+1])*.1

def limites(nom,fin,m,gros,parent):
    # Le pas de 5 m n'est pas multiple de 2 m. Vérifier également tous
    # les nœuds intermédiaires de la grille grossière sur les quatre côtés.
    maximum=continu=0.;n=inter=0
    x,y,step=m['x'],m['y'],m['step']
    for horizontal in (True,False):
        a,b=(x,y) if horizontal else (y,x)
        w,h=(m['width'],m['height']) if horizontal else (m['height'],m['width'])
        for constant in [b,b+(h-1)*step]:
            t=a+np.arange((w-1)*step+1)
            u,v=t,np.full_like(t,constant)
            if not horizontal:u,v=v,u
            diff=np.abs(echantillon(fin,m,u,v)-echantillon(gros,parent,u,v))
            maximum=max(maximum,float(diff[::step].max()))
            continu=max(continu,float(diff.max()))
            n+=w;inter+=len(t)
    print(nom,n,'nœuds, écart maximal',round(maximum,4),'m,',inter,'contrôles au mètre, au pire',round(continu,4),'m')
    assert maximum<=.05001,'bord supérieur à un demi-pas de quantification'
    return continu

def controle(dossier):
    grilles=json.loads((dossier/'grilles.json').read_text())
    attendues={'metro':(-18000,-19300,8041,7001,5),'angers':(-4950,-6480,4426,5166,2),'centre':(-1600,-1900,3001,3201,1)}
    assert set(grilles)==set(attendues)
    parent=gros=None
    attendus=set()
    for nom,parametres in attendues.items():
        m=grilles[nom]
        assert tuple(m[k] for k in ('x','y','width','height','step'))==parametres
        fin=lire(dossier,nom,m)
        attendus.update(f'{nom}-{i}.bin' for i in range(m['nx']*m['ny']))
        if gros is not None:
            continu=limites(nom,fin,m,gros,parent)
            assert math.isfinite(continu)
        parent=m;gros=fin
    assert {p.name for p in dossier.glob('*.bin')}==attendus
    print(len(attendus),'dalles vérifiées,',sum((dossier/n).stat().st_size for n in attendus),'octets gzip')

if __name__=='__main__':
    controle(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'app/src/main/assets/atlas/deniveles')
