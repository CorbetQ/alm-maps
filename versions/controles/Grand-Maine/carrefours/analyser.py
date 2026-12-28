"""Grand-Maine 2.5.0 — mesures radiales sur des orthophotographies IGN.
Les chemins d'entrée et la destination sont détaillés dans LISEZ-MOI.md.
Aucune connexion, aucune extraction ou copie de photo.
"""
from pathlib import Path
import csv, gzip, hashlib, io, math, sys
from collections import defaultdict, Counter

import numpy as np
from PIL import Image
from pyproj import Transformer

D, cache, out = map(Path, sys.argv[1:4])
catalogues = list(map(Path, sys.argv[4:]))
out.mkdir(parents=True, exist_ok=True)

def lire(chemin):
    with (gzip.open if chemin.suffix == '.gz' else open)(
            chemin, 'rt', encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f, delimiter=';'))

def ecrire(nom, champs, lignes):
    with (out / nom).open('w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f, delimiter=';', lineterminator='\n')
        w.writerow(champs)
        w.writerows(lignes)

def ouvrir(chemin, empreinte, largeur, hauteur):
    data = chemin.read_bytes()
    if hashlib.sha256(data).hexdigest() != empreinte:
        raise ValueError(f'Empreinte différente pour {chemin.name}')
    with Image.open(io.BytesIO(data)) as im:
        if im.size != (largeur, hauteur):
            raise ValueError(f'Format différent pour {chemin.name}')
        return np.asarray(im.convert('RGB'))

# Classes du contrôle longitudinal outils/rocade/aerien.py.
def classes(rgb):
    r, g, b = np.moveaxis(rgb.astype('i2'), -1, 0)
    z = (r + 2*g + b) // 4
    ecart = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    cl = np.select([z < 48, z >= 232, (g-r >= 8) & (g-b >= 8),
                    (ecart <= 20) & (z >= 72) & (z <= 212)],
                   [3, 4, 2, 1], default=5).astype('u1')
    return z, ecart, cl

textes = ['neutre', 'vert', 'sombre', 'clair', 'autre']
def pct(n, t):
    return round(100 * int(n) / int(t), 1) if t else ''

def mesures(pixels, disque, coeur):
    z, ecart, cl = classes(pixels)
    n = np.count_nonzero(disque)
    k = np.count_nonzero(coeur)
    hist = np.bincount(cl[disque], minlength=6)
    return [int(n), *[pct(s, n) for s in hist[1:]], int(k),
            pct(np.count_nonzero((cl == 3) & coeur), k),
            pct(np.count_nonzero((cl == 2) & coeur), k),
            round(float(np.std(z[disque])), 1) if n else ''], z, ecart

nodes = lire(D/'photos/carrefours.csv.gz')
axes = {r['uid']:r for r in lire(D/'photos/axes.csv.gz')}
dalles = lire(D/'dalles.csv')
fiches = lire(D/'ortho-detail.csv') if catalogues else []
n = len(nodes)
assert n == len({r['noeud'] for r in nodes}) == 27738
x, y = np.array([(float(r['x']), float(r['y'])) for r in nodes]).T
R = 6378137
sc = math.cos(math.radians(47.47))
M = math.asinh(math.tan(math.radians(47.47)))
X, Y = Transformer.from_crs(3857, 2154, always_xy=True).transform(
    R*math.radians(-.555) + x/sc, R*M-y/sc)
# Les centres des pixels de chaque dalle sont en Lambert-93 à .5 m.
dy, dx = np.mgrid[-6:7, -6:7]
xx = np.floor(X).astype(int)[:, None] + dx.ravel()
yy = np.floor(Y).astype(int)[:, None] + dy.ravel()
d2 = (xx+.5-X[:, None])**2 + (yy+.5-Y[:, None])**2
ids = (xx//2000)*10000 + yy//2000
central = (X.astype(int)//2000)*10000 + (Y.astype(int)//2000)
index = defaultdict(list)
for i in range(n):
    for k in set(ids[i, d2[i] <= 36]):
        index[k].append(i)
pixels = np.zeros((*ids.shape, 3), dtype='u1')
valide = np.zeros(ids.shape, dtype=bool)
noms = {}
for r in dalles:
    nom = r['dalle']
    a, b, _ = map(int, Path(nom).stem.split('-'))
    k = a//2000*10000 + b//2000
    if not index[k]:
        continue
    im = ouvrir(cache/nom, r['sha256'], 2000, 2000)
    noms[k] = nom
    js = np.array(index[k])
    u, v = np.where((ids[js] == k) & (d2[js] <= 36))
    j = js[u]
    pixels[j, v] = im[1999-(yy[j, v]-b), xx[j, v]-a]
    valide[j, v] = True
print('Dalles utilisées', len(noms), 'nœuds, centres et pixels',
      n, sum(k in noms for k in central), int(valide.sum()), flush=True)

# Pour chaque centre, retenir l'image HD offrant la meilleure marge.
marge = np.full(n, -1.)
nombre = np.zeros(n, dtype=int)
choix = np.full(n, -1, dtype=int)
for j,r in enumerate(fiches):
    a,b,pas,largeur,hauteur = [float(r[c]) for c in ('x','y','pas_m','largeur_px','hauteur_px')]
    bord = np.minimum(np.minimum(x-a, y-b), np.minimum(a+largeur*pas-x, b+hauteur*pas-y))
    nombre += bord >= 0
    meilleur = (bord >= 0) & (bord > marge)
    choix[meilleur] = j
    marge[meilleur] = bord[meilleur]
print('Centres HD',int((nombre>0).sum()),'marge ≥ 6 m',int((marge>=6).sum()),
      'fiches',len(set(choix)-{-1}), flush=True)

# Fourchette de contraste local. Écarter les bords sans voisins observés.
def contraste(z, ecart, disque, vu):
    masque = disque & vu
    valides = masque.copy()
    signal = np.zeros(masque.shape, dtype=bool)
    for a,b in [(4,0),(0,4),(3,3),(3,-3)]:
        def decale(f, sens):
            return np.roll(f, (a*sens,b*sens), (0,1))
        valides &= decale(vu,1) & decale(vu,-1)
        signal |= z - np.maximum(decale(z,1),decale(z,-1)) >= 30
    return [int(valides.sum()), pct((signal & valides & (z >= 150) & (ecart <= 30)).sum(), valides.sum())]

hd = {}
dy, dx = np.mgrid[-45:46, -45:46]
for j,r in enumerate(fiches):
    lot = np.flatnonzero(choix == j)
    if not len(lot):
        continue
    nom = r['fiche']+'.jpg'
    path = next(b/nom for b in catalogues if (b/nom).is_file())
    largeur, hauteur = int(r['largeur_px']), int(r['hauteur_px'])
    im = ouvrir(path, r['sha256'], largeur, hauteur)
    pas = float(r['pas_m'])
    assert pas == .15
    a,b = float(r['x']),float(r['y'])
    for i in lot:
        u,v = (x[i]-a)/pas,(y[i]-b)/pas
        xx_hd, yy_hd = dx+math.floor(u), dy+math.floor(v)
        dist = pas**2*((xx_hd+.5-u)**2 + (yy_hd+.5-v)**2)
        vu = (xx_hd >= 0) & (yy_hd >= 0) & (xx_hd < largeur) & (yy_hd < hauteur)
        tab = im[yy_hd.clip(0, hauteur-1), xx_hd.clip(0, largeur-1)]
        m, z, ecart = mesures(tab, (dist<=36) & vu, (dist<=9) & vu)
        hd[i] = [r['fiche'], round(marge[i],2), int(marge[i]>=6), *m,
                 *contraste(z, ecart, dist<=36, vu)]
    if j%100 == 0:
        print('Fiche',j,'nœuds HD analysés',len(hd), flush=True)

stats = ['pixels_6m',*[t+'_6m_pct' for t in textes], 'pixels_3m',
         'sombre_3m_pct','vert_3m_pct','ecart_type_luma_6m']
champs_hd = ['fiche','marge_m','disque_complet',*stats,'pixels_contraste','contraste_local_pct']
cibles = ['noeud','commune','x','y','branches','axes_uid','voies','photo_20m']
resultats = []
for i,r in enumerate(nodes):
    actifs = [axes[k] for k in r['axes_uid'].split(',')]
    supports = ','.join(sorted({a['support'] for a in actifs}))
    bretelle = int(any(int(a['bretelle']) for a in actifs))
    ds = sorted(noms[k] for k in set(ids[i,valide[i]]))
    m,_,_ = mesures(pixels[i], valide[i], valide[i] & (d2[i] <= 9))
    complet = int(valide[i].sum() == (d2[i] <= 36).sum())
    detail = hd.get(i, ['']*len(champs_hd))
    ref = detail[3:3+len(stats)] if marge[i] >= 6 else m
    indices = []
    if not complet:indices.append('dalle_incomplète')
    if nombre[i] and marge[i]<6:indices.append('bord_HD')
    if any(a['support'] in ('bridge','tunnel','covered') for a in actifs):
        indices.append('niveau_à_vérifier')
    if ref[6]:
        if ref[7] >= 40:indices.append('cœur_sombre')
        if ref[8] >= 40:indices.append('cœur_vert')
    else:indices.append('cœur_non_couvert')
    resultats.append([*[r[c] for c in cibles],supports,bretelle,
        round(X[i],2),round(Y[i],2),noms.get(central[i],''),','.join(ds),
        complet,*m,int(nombre[i]),*detail,.15 if marge[i]>=6 else 1,
        ','.join(indices)])
champs = [*cibles, 'supports','bretelle','est_l93_m','nord_l93_m',
          'dalle_centrale','dalles_utilisées','disque_complet_1m',
          *[c+'_1m' for c in stats],'nombre_fiches_HD',
          *['hd_'+c for c in champs_hd],'pas_indicateurs_m','vigilance']
assert all(len(row)==len(champs) for row in resultats)
ecrire('carrefours-ign.csv', champs, resultats)
print('Export terminé',len(resultats),Counter(k for l in resultats for k in l[-1].split(',')),flush=True)
