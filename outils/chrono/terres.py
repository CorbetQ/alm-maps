"""Classes indicatives de sol non bâti pour l'atlas d'époque.

Exécution manuelle depuis la racine. Dépendances Python 3, Pillow, NumPy,
SciPy et Shapely. Les originaux requis sont mis en cache hors du dépôt.
"""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import json
import math
from pathlib import Path
import re
import sys
import time

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter
from shapely.geometry import Polygon, box

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
import epoques_ign as ign

A = ign.ASSETS / 'atlas'
EPOQUES = [1900, 1950, 1965, 1980, 2000, 2010]
# Pentes boisées, prés, herbages, cultures, terres claires.
TEINTES = [(100, 153, 99), (134, 179, 105), (164, 196, 128),
           (189, 209, 146), (199, 212, 151), (215, 216, 159), (228, 217, 171)]


def uv(point):
    lon, lat = point
    return (lon+180)/360*8192, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)*4096


def emprise():
    villes = json.loads((A/'data/territoire.json').read_text())['cities']
    zones = [Polygon([uv(p) for p in ring]) for c in villes for ring in c['border'] if len(ring)>2]
    return {(x, y) for s in zones
            for x in range(math.floor(s.bounds[0]), math.ceil(s.bounds[2]))
            for y in range(math.floor(s.bounds[1]), math.ceil(s.bounds[3]))
            if s.intersects(box(x, y, x+1, y+1))}


def grille(an=None):
    # Même indicateur d'occupation de 90 m que la voirie et le bâti non daté.
    js = (A/'voirie-temps.js').read_text()
    spec = json.loads(re.search(r'const grille=(\[.*?\])', js)[1])
    paquet = base64.b64decode(js.split('const series=`')[1].split('`')[0])
    octets = np.frombuffer(paquet, dtype=np.uint8)
    brut = np.repeat(octets & 7, (octets >> 3)+1)
    if an == 1925:
        brut[json.loads(js.split("const secteurs25=")[1].splitlines()[0])] = 1
    return spec, brut.reshape(spec[3], spec[2])


def calculer(an, cache, zone):
    # Le millésime le plus proche de 1900 est 1949. Aucune inscription
    # cartographique ni aucun bâtiment issu de la photo n'est peint au sol.
    an_photo = max(1950, an)

    def lire(xy):
        x,y = xy
        dest = cache/f'{an_photo}-{x}-{y}.img'
        stock = ign.HISTORY/'fonds'/str(an_photo)/'13'/str(x)/(str(y)+'.img')
        if not dest.exists():
            if stock.exists():
                donnees = stock.read_bytes()
            else:
                time.sleep(.45)
                donnees = ign.download(ign.url(an_photo, 13, x, y))
            ign.validate(donnees, (an_photo, 13, x, y))
            dest.write_bytes(donnees)
        with Image.open(dest) as im:
            assert im.size == (256, 256)
            return x, y, np.array(im.convert('RGBA').convert('RGB'), dtype=np.float32)

    tx = min(x for x,y in zone)
    ty = min(y for x,y in zone)
    w = (max(x for x,y in zone)-tx+1)*256
    h = (max(y for x,y in zone)-ty+1)*256
    val = np.full((h,w), np.nan, np.float32)
    with ThreadPoolExecutor(5) as pool:
        for x,y,rgb in pool.map(lire, sorted(zone)):
            i, j = (x-tx)*256, (y-ty)*256
            r,g,b = np.moveaxis(rgb, -1, 0)
            # En couleur, le contraste de vert relatif à la terre nue corrige
            # la luminance. Le N&B ne permet que des classes tonales.
            clair = .30*r+.59*g+.11*b
            if an_photo >= 2000:
                clair -= np.clip(g-r, -24, 24)*1.8
            val[j:j+256,i:i+256] = clair
    if an == 1925:
        # Bandes d'août 1923 et juin 1926 calées par mosaique1925.py.
        # Hors couverture des négatifs, conserver la référence de juin 1949.
        with np.load(cache/'calage.npz') as ancien:
            assert int(ancien['x0'])==tx*4 and int(ancien['y0'])==ty*4
            photo=ancien['val']
            assert photo.shape==val.shape
            masque=(photo>20)&np.isfinite(val)
            val[masque]=photo[masque]
    valid = np.isfinite(val)
    seuils = np.percentile(val[valid], [8,20,37,57,74,89])
    if not np.all(np.diff(seuils)>0):
        raise ValueError(f'Contraste insuffisant en {an}')
    val[~valid] = seuils[2]
    tons = np.digitize(gaussian_filter(val, .82), seuils).astype('uint8')
    # Protéger les centres bâtis, atténuer la transition campagne/ville.
    (gx,gy,nx,ny,pas), dates = grille(an)
    e = 2*math.pi*6378137*math.cos(math.radians(47.47))/8192
    ox,oy = uv([-.555,47.47])
    xx = ((np.arange(w)+.5)/256+tx-ox)*e
    yy = ((np.arange(h)+.5)/256+ty-oy)*e
    i,j = np.floor(xx/pas).astype(int)-gx,np.floor(yy/pas).astype(int)-gy
    occ = dates[np.clip(j,0,ny-1)[:,None],np.clip(i,0,nx-1)]
    occ[(j<0)|(j>=ny),:] = 0
    occ[:,(i<0)|(i>=nx)] = 0
    urbain = (occ>0)&(occ<=(1 if an==1925 else EPOQUES.index(an)+1))
    bati = gaussian_filter(maximum_filter(urbain, size=6).astype('float32'), 2.75)
    opacite = np.clip(np.rint(6*(1-bati)), 0, 6).astype('uint8')
    # Réduire les bords aux limites du carroyage de l'atlas.
    opacite[~valid] = 0
    palette = [v for a in range(7) for rgb in TEINTES for v in rgb]
    alpha = bytes(round(31*a) for a in range(7) for rgb in TEINTES)
    indexes = np.where(opacite==0,0,opacite*7+tons).astype('uint8')
    dest = A/'terres'/str(an)
    dest.mkdir(parents=True, exist_ok=True)
    for x,y in sorted(zone):
        i,j = (x-tx)*256,(y-ty)*256
        image = Image.frombytes('P', (256,256), indexes[j:j+256,i:i+256].tobytes())
        image.putpalette(palette)
        image.save(dest/f'{x}-{y}.png', transparency=alpha, optimize=True)
    print(an, len(zone), np.rint(seuils).tolist(), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('--annees', type=int, nargs='+', default=EPOQUES)
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    zone = emprise()
    for an in args.annees:
        calculer(an, args.cache, zone)
    (A/'terres/index.json').write_text(json.dumps(sorted(zone),separators=(',',':'))+'\n')
