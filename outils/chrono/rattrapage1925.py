"""Deuxième recherche de points homologues IGN 1923/26 et juin 1949.

Après les calages directs, les tirages partiellement masqués peuvent induire
des similitudes dégénérées. N'admettre que des couples indépendants dont
échelle et rotation correspondent à la série, avec points bien répartis.
Les coordonnées de sortie suivent mosaique1925.py (pixels WM au zoom 15).
"""

from pathlib import Path
import math, json, sys
import numpy as np
import cv2 as cv
from concurrent.futures import ThreadPoolExecutor

cv.setNumThreads(1)


def uv(lon, lat):
    return np.array(
        [
            (lon + 180) / 360 * 8388608,
            (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 4194304,
        ]
    )


def signature(im):
    s = cv.SIFT_create(nfeatures=9000, contrastThreshold=0.015)
    kp, b = s.detectAndCompute(cv.createCLAHE(clipLimit=1.5).apply(im), None)
    if b is None or len(kp) < 8:
        return None
    return np.array([(*k.pt, k.angle, k.size) for k in kp]), np.sqrt(
        b / (b.sum(1, keepdims=True) + 1e-5)
    )


def accord(pic, src, angle, centre, scale):
    if pic is None or src is None:
        return
    a, b = pic
    c, d = src
    m = cv.FlannBasedMatcher(dict(algorithm=1, trees=4), dict(checks=64)).knnMatch(b, d, k=8)
    i, j = (
        np.array(
            [
                (r.queryIdx, r.trainIdx)
                for mm in m
                for r in mm[:-1]
                if r.distance < mm[-1].distance * 0.993
            ],
            int,
        )
        .reshape(-1, 2)
        .T
    )
    rot = c[j, 2] - a[i, 2]
    mask = (abs((rot + angle + 90) % 180 - 90) < 23) & (np.abs(np.log(c[j, 3] / a[i, 3])) < 0.37)
    u, v = a[i[mask], :2], c[j[mask], :2]
    x = (u[:, 0] - centre[0]) + 1j * (u[:, 1] - centre[1])
    y = (v[:, 0] - centre[2]) + 1j * (v[:, 1] - centre[3])
    mask = abs(y - x * np.exp(1j * np.radians(rot[mask]))) < 246
    u, v, x, y = u[mask], v[mask], x[mask], y[mask]
    if len(x) < 11:
        return
    # Modèles générés avec des paires éloignées pour éviter le point fixe.
    rng = np.random.default_rng(4925)
    s, t = rng.integers(0, len(x), size=(2, min(110000, 260 * len(x))))
    ok = abs(x[s] - x[t]) > min(76, centre[0] * 0.37)
    s, t = s[ok], t[ok]
    r = (y[t] - y[s]) / (x[t] - x[s])
    q = y[s] - r * x[s]
    ok = (
        (abs(abs(r) - 1) < 0.17)
        & (abs(q) < 199)
        & (abs((np.degrees(np.angle(r)) + angle + 90) % 180 - 90) < 16)
    )
    r, q = r[ok], q[ok]
    if not len(r):
        return
    best = -1
    for k in range(0, len(r), 512):
        counts = (abs(x * r[k : k + 512, None] + q[k : k + 512, None] - y) < 4.6).sum(1)
        if counts.max() > best:
            best = counts.max()
            idx = k + np.argmax(counts)
    if best < 10:
        return
    m, n = r[idx], q[idx]
    for eps in [5, 4.4, 4.1]:
        errors = abs(x * m + n - y)
        usedx = set()
        usedy = set()
        ids = []
        for t in np.argsort(errors):
            if errors[t] > eps:
                break
            ix = tuple((u[t] / 1.8).round())
            iy = tuple((v[t] / 1.8).round())
            if ix in usedx or iy in usedy:
                continue
            usedx.add(ix)
            usedy.add(iy)
            ids.append(t)
        if len(ids) < 10:
            return
        m, n = np.linalg.lstsq(np.c_[x[ids], np.ones(len(ids))], y[ids], rcond=None)[0]
    if (
        abs(abs(m) - 1) > 0.16
        or abs(n) > 185
        or abs((math.degrees(np.angle(m)) + angle + 90) % 180 - 90) > 16
    ):
        return
    taux = cv.contourArea(cv.convexHull(u[ids].astype(np.float32))) / (centre[0] * centre[1] * 4)
    if taux < 0.12 or np.median(abs(x[ids] * m + n - y[ids])) > 2.65:
        return
    A = np.array([[m.real, -m.imag], [m.imag, m.real]])
    t = centre[2:] + [n.real, n.imag] - A @ centre[:2]
    return np.column_stack((A * scale, t)), u[ids] / scale, v[ids]


def caler(z, k, v, mosaique=None):
    cv.setRNGSeed(4925)
    im = cv.imread(str(z / "vols" / (k + ".jpg")), 0)
    if im is None:
        return
    q = np.array([uv(*a) for a in v["geometry"]["coordinates"][0][:-1]])
    cen = q.mean(0)
    x, y = np.floor(cen / 256).astype(int) - 2
    ref = np.zeros((1280, 1280), np.uint8)
    for i in range(5):
        for j in range(5):
            if mosaique:
                path = mosaique / f"15-{x+i}-{y+j}.webp"
                if path.exists():
                    a = cv.imread(str(path)).astype(float)
                    # Ignorer le gris de 1949. Ne recaler qu'à partir des zones déjà en sépia.
                    ref[j * 256 : j * 256 + 256, i * 256 : i * 256 + 256] = np.where(
                        (a[:, :, 2] - a[:, :, 0]) > 25, a[:, :, 1], 0
                    )
            else:
                path = z.parent / "1950" / f"{x+i}-{y+j}.img"
                if path.exists():
                    ref[j * 256 : j * 256 + 256, i * 256 : i * 256 + 256] = cv.imread(str(path), 0)
    r = signature(ref)
    h, w = im.shape
    s = {"1522-0391": 730, "1522-0401": 362, "1522-0411": 685}[
        v["properties"]["dataset_identifier"]
    ] / w
    im = cv.resize(im, None, fx=s, fy=s, interpolation=cv.INTER_AREA)
    centre = np.array([w * s / 2, h * s / 2, *(cen - [x * 256, y * 256])])
    res = accord(signature(im), r, v["properties"]["orientation"], centre, s)
    if res is None:
        return
    M, u, b = res
    M[:, 2] += [x * 256, y * 256]
    return dict(M=M.tolist(), p=u.tolist(), q=(b + [x * 256, y * 256]).tolist())


if __name__ == "__main__":
    z = Path(sys.argv[1])
    meta = json.loads((z / "choix.json").read_text())
    # La mosaïque de référence doit contenir seulement les calages directs.
    # Le gel des coefficients publiés est assuré par Calage1925.json.
    indirect = "--liaisons" in sys.argv
    mosaique = Path(sys.argv[sys.argv.index("--liaisons") + 1]) if indirect else None
    if indirect and not (mosaique.is_dir() and any(mosaique.glob("15-*.webp"))):
        raise SystemExit("Mosaïque directe requise.")
    dest = z / ("liaisons" if indirect else "second")
    dest.mkdir(exist_ok=True)
    acquis = json.loads((z / "initial.json").read_text()) if (z / "initial.json").exists() else {}
    if indirect:
        acquis.update(
            {f.stem: True for f in (z / "second").glob("*.json") if json.loads(f.read_text())}
        )

    def test(k):
        f = dest / (k + ".json")
        if k in acquis or f.exists() or not (z / "vols" / (k + ".jpg")).exists():
            return
        record = caler(z, k, meta[k], mosaique)
        if record and indirect and len(record["p"]) < 40:
            record = None
        f.write_text(json.dumps(record))
        if record:
            print(k, len(record["p"]), flush=True)

    with ThreadPoolExecutor(2) as pool:
        list(pool.map(test, meta))
