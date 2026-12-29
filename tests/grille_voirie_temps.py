"""Reproduit l'index d'urbanisation utilisé par le filtre de voirie historique.

Par défaut la commande vérifie l'index. --ecrire actualise uniquement les deux
constantes calculées d'après le fichier chrono/bati.bin. Python 3 standard.
"""
from pathlib import Path
from math import asinh, cos, floor, radians, tan
from collections import defaultdict
from bisect import bisect_left
from itertools import groupby
import argparse
import base64
import re
import struct
import textwrap

ATLAS = Path(__file__).resolve().parents[1] / "app/src/main/assets/atlas"
YEAR = [1900, 1950, 1965, 1980, 2000, 2010]
R = 6378137 * cos(radians(47.47))
Y0 = asinh(tan(radians(47.47)))
STEP = 90


def prepare():
    data = (ATLAS.parent / "chrono/bati.bin").read_bytes()
    signature, count = struct.unpack_from("<4sI", data)
    if signature != b'ALM1':
        raise ValueError("Format des dates non reconnu")
    dates = defaultdict(list)
    offset = 8
    for _ in range(count):
        _, year, _, nr = struct.unpack_from('<4H', data, offset)
        offset += 8
        for j in range(nr):
            nv, = struct.unpack_from('<H', data, offset)
            offset += 2
            if j == 0 and year:
                points = struct.unpack_from('<'+'ii'*nv, data, offset)
                lon, lat = [(min(q)+max(q))/2e7 for q in (points[0::2], points[1::2])]
                x = R * radians(lon + .555)
                y = R * (Y0 - asinh(tan(radians(lat))))
                dates[floor(x/STEP), floor(y/STEP)].append(year)
            offset += 8 * nv
    if offset != len(data):
        raise ValueError("Décodage des années incomplet")
    x, y = zip(*dates)
    x0, y0 = min(x), min(y)
    w, h = max(x)+1-x0, max(y)+1-y0
    values = bytearray(w*h)
    occupation = []
    for (x, y), years in dates.items():
        # Au moins un huitième des empreintes datables dans une maille.
        date = sorted(years)[(len(years)-1)//8]
        if 1900 < date <= 1925:
            occupation.append((y-y0)*w+x-x0)
        values[(y-y0)*w+x-x0] = 1 + bisect_left(YEAR, date)
    packed = bytearray()
    for val, group in groupby(values):
        n = len(list(group))
        while n:
            step = min(32, n)
            packed.append((step-1)*8 + val)
            n -= step
    txt = textwrap.fill(base64.b64encode(packed).decode(), 108)
    delta = ','.join(map(str, sorted(occupation)))
    return f'const secteurs25=[{delta}]\nconst grille=[{x0},{y0},{w},{h},{STEP}]\nconst series=`\n{txt}\n`'


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--ecrire', action='store_true')
    file = ATLAS / "voirie-temps.js"
    src = file.read_text(encoding="utf-8")
    grid = prepare()
    check = re.sub(r'(?:const secteurs25=\[[^\]]+\]\n)?const grille=\[[^\]]+\]\nconst series=`[^`]*`', grid, src, count=1)
    if grid not in check:
        raise ValueError("Bloc de données introuvable")
    if args.parse_args().ecrire:
        file.write_text(check, encoding="utf-8")
    elif src != check:
        raise ValueError("L'index de voirie doit être régénéré")
    print("Index spatial de la voirie conforme", len(grid))
