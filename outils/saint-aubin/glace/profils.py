"""Reconstitue les neuf profils de décrochement du MNS. Python, numpy, Pillow, pyproj.
Fournir le répertoire des GeoTIFF IGN en argument. URL des prises dans la notice."""
from pathlib import Path
import sys
import json
from PIL import Image
from pyproj import Transformer
import numpy as np

# Emprise IGN, origine (est, sud), sol et toit utile NGF, nombre de niveaux lus ou estimés.
tours = [
    (21320591, 2658, -1993, 46.3, 63.5, 6), (21320591, 2681, -1989, 46.4, 60.6, 5),
    (21066817, 2716, -1991, 46.5, 63.4, 6), (21066817, 2722, -1953, 46.1, 60.7, 5),
    (44299079, 2629, -1945, 45.8, 68.3, 8), (44299079, 2610, -1909, 44.6, 59.9, 5),
    (21320685, 2685, -1848, 44.5, 55.9, 4), (21320685, 2667, -1820, 44.7, 64.1, 7),
    (21320686, 2628, -1825, 44.1, 58.6, 5)
]
transfo = Transformer.from_crs(3857, 2154, always_xy=True)
a, r = np.radians(47.47), 6378137
X, Y = r*np.radians(-.555), r*np.arcsinh(np.tan(a))
grilles = []
for nom in ('8168_5729', '8168_5730'):
    with Image.open(Path(sys.argv[1])/(nom+'.tif')) as im:
        grilles.append((*im.tag_v2[33922][3:5],np.array(im)))

for ident, x, y, sol, sommet, n in tours:
    # Mesure radiale tous les 22,5 degrés, médiane sur 5 rayons proches.
    direction = (np.arange(16)[:, None, None]+np.linspace(-.20,.20,5)[None,:,None])*np.pi/8
    distance = np.arange(.25, 16, .25)
    e, s = x+distance*np.cos(direction), y+distance*np.sin(direction)
    u, v = transfo.transform(X+e/np.cos(a),Y-s/np.cos(a))
    z = np.zeros_like(u)
    for x0,y0,g in grilles:
        i,j = np.floor(u-x0).astype(int), np.floor(y0-v).astype(int)
        ok = (i>=0)&(i<g.shape[1])&(j>=0)&(j<g.shape[0])
        z[ok] = g[j[ok],i[ok]]
    profils = []
    for etage in range(n):
        visible = z > sol+(sommet-sol)*(etage+.51)/n
        bord = np.argmax(~visible,axis=2)
        rayon = np.median(np.where(visible.all(axis=2),15.75,bord*.25),axis=1)
        # Rejeter les lacunes au centre et les arbres, borner à la taille du bloc.
        profils.append(np.rint(np.clip(rayon,4.2,15.2)*10).astype(int).tolist())
    print(json.dumps([ident,x,y,round(sommet-sol,1),profils],separators=(',',':'))+',')
