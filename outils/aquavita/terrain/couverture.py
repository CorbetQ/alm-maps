"""Généraliser les classes de végétation IGN à partir des 219 matrices de 4 m.
Chaque cellule garde les voisins des autres tuiles le temps du filtrage."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

atlas=Path(__file__).resolve().parents[3]/'app/src/main/assets/atlas'
out=atlas/'vegetation'
out.mkdir(exist_ok=True)
data={}
for f in sorted((atlas/'data/herbe').glob('*.webp')):
    i,j=map(int,f.stem.split('-'))
    data[i,j]=np.asarray(Image.open(f).convert('RGBA'))[1:-1,1:-1,3].copy()
assert len(data)==219
# Les indices sont à l'est et au sud de l'origine Lambert. Un halo de
# 12 pixels permet d'ignorer le mode de bord du filtre gaussien.
b=12
for (i,j),tile in data.items():
    zone=np.pad(tile,b,mode='edge')
    for dx in [-1,0,1]:
        for dy in [-1,0,1]:
            a=data.get((i+dx,j+dy))
            if a is None:continue
            u=b+500*dx;v=b+500*dy
            zone[max(v,0):v+500,max(u,0):u+500]=a[max(-v,0):min(500,len(zone)-v),max(-u,0):min(500,len(zone)-u)]
    # Refermer les trous isolés et lisser les limites, sans déplacer de routes.
    plantes=zone>0
    masque=ndi.binary_closing(plantes,structure=ndi.generate_binary_structure(2,1))
    taux=ndi.gaussian_filter(masque.astype(np.float32),1.32,truncate=3)
    densite=ndi.gaussian_filter((zone>168).astype(np.float32),1.25,truncate=3)
    y=slice(b-1,501+b)
    taux=taux[y,y];densite=densite[y,y]
    # Palette bornée, pour une lecture stable en déplacement sur téléphone.
    resultat=np.empty(taux.shape+(4,),np.uint8)
    resultat[:,:,:3]=np.where((densite>.53)[:,:,None],[145,188,115],[171,207,136])
    a=np.clip((taux-.23)/.48,0,1)*np.where(densite>.53,192,156)
    resultat[:,:,3]=np.rint(a/16)*16
    Image.fromarray(resultat).save(out/f'{i}-{j}.webp',lossless=True,method=2)
print(len(data),sum(f.stat().st_size for f in out.glob('*.webp')))
