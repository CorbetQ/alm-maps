"""Analyse hors ligne des 182 panoramas SD du catalogue d’Anjou."""
import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
catalogue = root / 'outils' / 'architecture'
styles = json.loads((catalogue / 'styles.json').read_text())
photos = {p['photo']: p for p in json.loads((catalogue / 'cadrages.json').read_text())}


def panorama(dossiers, photo):
    """Utilise exclusivement le panorama SD référencé par son empreinte."""
    nom = photo['photo'] + '.jpg'
    for dossier in dossiers:
        if (dossier / nom).exists():
            data = (dossier / nom).read_bytes()
            if hashlib.sha256(data).hexdigest() != photo['sha256']:
                raise ValueError(f'Empreinte différente pour {nom}')
            return np.asarray(Image.open(io.BytesIO(data)).convert('RGB'))
    raise FileNotFoundError(nom)


def perspective(image, cadrage):
    """Même visée que le comparateur. Les statistiques utilisent des pixels voisins."""
    centre, champ, inclinaison = cadrage
    h, w, _ = image.shape
    f = 160 / np.tan(np.deg2rad(champ / 2))
    t = np.deg2rad(inclinaison)
    y, x = np.ogrid[-119.5:120, -159.5:160]
    v = y * np.cos(t) - f * np.sin(t)
    z = y * np.sin(t) + f * np.cos(t)
    a = w * ((centre / 100 + np.arctan2(x, z) / (2 * np.pi)) % 1)
    b = h * (.5 + np.arctan2(v, np.hypot(x, z)) / np.pi)
    return image[b.astype(int).clip(0, h-1), a.astype(int) % w]


def vues(dossiers, style):
    for url in style['refs']:
        p = photos[url.split('/')[-2]]
        yield perspective(panorama(dossiers, p), p['cadrage'])


def indices(image, zone):
    # Coordonnées des rectangles sur les miniatures 156 × 116.
    l, t, r, b = zone
    im = image[round(t * 240 / 116):round(b * 240 / 116),
               round(l * 320 / 156):round(r * 320 / 156)].astype(np.float32)
    assert 0 <= l < r <= 156 and 0 <= t < b <= 116 and im.size > 500
    rouge, vert, bleu = np.moveaxis(im, 2, 0)
    y = .2126 * rouge + .7152 * vert + .0722 * bleu
    # Retirer une partie des derniers feuillages et du ciel bleu.
    keep = (vert <= (rouge + bleu) * .5 + 15) & ((bleu <= rouge + 34) | (y < 132))
    if keep.mean() < .4:
        raise ValueError(f'Cadrage trop masqué {zone}')
    q15, q60, q85 = np.percentile(y[keep], [15, 60, 85])
    chaud = np.median((rouge - bleu)[keep & (y >= q60) & (y <= q85)])
    return q15, q85, chaud


def mesurer(dossiers):
    zones = json.loads(Path(__file__).with_name('styles-zones.json').read_text())
    assert len(zones) == len(styles)
    resultats = []
    for style, cadre in zip(styles, zones, strict=True):
        assert len(cadre) == len(style['refs'])
        serie = [indices(im, rect) for im, rect in zip(vues(dossiers, style), cadre, strict=True)]
        resultats.append([round(float(x)) for x in np.median(serie, axis=0)])
    return resultats


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dossiers', nargs='+', type=Path)
    args = parser.parse_args()
    res = mesurer(args.dossiers)
    print('// Médianes des visées Panoramax par style • outils/mail/styles.py')
    print('// Luminance P15, P85 et différence rouge − bleu des tons clairs.')
    print('export const lectures=[null,')
    for s, valeurs in zip(styles, res, strict=True):
        print(f" {valeurs}, // {s['id']} • {s['nom']}")
    print(']')
