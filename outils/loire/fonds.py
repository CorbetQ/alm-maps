"""Fond cartographique, distance aux rives et fréquence d'observation de l'eau.
python outils/loire/fonds.py occurrence_10W_50Nv1_4_2021.tif
https://storage.googleapis.com/global-surface-water/downloads2021/occurrence/occurrence_10W_50Nv1_4_2021.tif
"""
import sys, json, subprocess, hashlib
from pathlib import Path
from collections import defaultdict
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
import rasterio
from rasterio.windows import Window

source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest()=='b00eca5edd75e06de4f2c62d4cb5548669723575c97e290aac1a7e8457e65126'
out = Path('app/src/main/assets/atlas/lits')
out.mkdir(exist_ok=True)
data = defaultdict(list)
for row in subprocess.check_output(['node','outils/loire/rives.mjs']).splitlines():
    x,y,rings = json.loads(row)
    data[x,y].append(rings)
step = 288
pad = 104
margin = 6
x0,y0 = np.min(list(data),axis=0)
x1,y1 = np.max(list(data),axis=0)
mask=Image.new('L',((x1-x0+1)*step+pad*2,(y1-y0+1)*step+pad*2))
for (x,y),polys in data.items():
    img=Image.new('L',(step,step))
    ctx=ImageDraw.Draw(img)
    for poly in polys:
        for i,r in enumerate(poly):
            ctx.polygon([(round(a*step),round(b*step)) for a,b in r],fill=255 if i==0 else 0)
    mask.paste(img,((x-x0)*step+pad,(y-y0)*step+pad))
# Mesurer sur le masque réuni pour ne jamais dessiner des berges sur un bord de tuile.
mask=np.asarray(mask)
with rasterio.open(source) as src:
    ul=src.index(-1.3,48)
    rev=~src.transform
    freq=src.read(1,window=Window(ul[1],ul[0],6500,5300))
freq=np.where(freq<=100,freq,0).astype(np.float32)/100
palette=np.array([[179,220,203],[126,208,207],[82,184,207],[56,158,195],[48,139,186]])
tiles=[]
for z in [12,10]:
    factor=2**(14-z)
    side=step*4 if z==12 else 384
    for x,y in sorted(set((a//factor,b//factor)for a,b in data)):
        xx=(x*factor-x0)*step
        yy=(y*factor-y0)*step
        shift=step*factor/side
        u=(np.arange(-margin,side+margin)+.5)*shift
        lon=(x*factor+u/step)*360/16384-180
        lat=np.rad2deg(np.arctan(np.sinh(np.pi*(1-2*(y*factor+u/step)/16384))))
        ix=rev.a*lon+rev.c-ul[1]-.5
        iy=rev.e*lat+rev.f-ul[0]-.5
        assert ix[margin+1]>0 and iy[margin+1]>0 and ix[-margin-2]<freq.shape[1] and iy[-margin-2]<freq.shape[0]
        g=ndi.map_coordinates(freq,np.meshgrid(iy,ix,indexing='ij'),order=1,mode='nearest')
        if z==12:
            rows=np.clip(yy+np.arange(side+2*pad),0,mask.shape[0]-1)
            cols=np.clip(xx+np.arange(side+2*pad),0,mask.shape[1]-1)
            d=ndi.distance_transform_edt(mask[rows[:,None],cols])
            d=ndi.gaussian_filter(np.minimum(d,70),1.2)[pad-margin:margin-pad,pad-margin:margin-pad]
            # Dégradé illustratif. Aucune conversion de cette distance en profondeur.
            score=0.25+2.35*(1-np.exp(-d/4.5))+g*1.35
        else: score=1.1+g*1.9
        rgb=np.stack([np.interp(score,np.arange(5),c)for c in palette.T],-1)
        name=f'{z}-{x}-{y}'
        Image.fromarray(rgb.astype(np.uint8)).save(out/(name+'.webp'),quality=87,method=4)
        tiles.append(name)
print(len(tiles),'images pour',sum(map(len,data.values())),'polygones')
(out/'tuiles.js').write_text('export const fonds=new Set('+json.dumps(sorted(tiles))+')\n')
