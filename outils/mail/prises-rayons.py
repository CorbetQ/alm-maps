"""Contrôle les visées de Panoramax sur les anneaux extérieurs de BD TOPO."""
import gzip
import json
import math
import sys
import numpy as np
from scipy.spatial import cKDTree
from prises import PRISES, lire


def intersecter(segments, angle, decalage):
    """Distance à la première façade avec décalage latéral de la caméra en m."""
    bid, a, b, u, v = segments
    h, k = math.sin(math.radians(angle)), -math.cos(math.radians(angle))
    den = h * v - k * u
    x, y = a + k * decalage, b - h * decalage
    with np.errstate(divide="ignore", invalid="ignore"):
        t = (x * v - y * u) / den
        z = (x * k - y * h) / den
    t = np.where((t > 0) & (z >= 0) & (z <= 1), t, np.inf)
    i = t.argmin()
    return int(bid[i]), t[i]


def controler(archive):
    vues = [r for r in lire(PRISES) if r["photo"]]
    cameras = np.array([[float(r["camera_x"]), float(r["camera_y"])] for r in vues])
    arbre = cKDTree(cameras)
    proches = [[] for _ in vues]
    with gzip.open(archive, "rt") as f:
        for ligne in f:
            for bid, props, _, _, anneaux in json.loads(ligne)[1]:
                if props["h"] < 2.1:
                    continue
                contour = anneaux[0]
                rayon = max(math.dist(contour[0], xy) for xy in contour)
                for i in arbre.query_ball_point(contour[0], 50 + rayon):
                    for (x, y), (a, b) in zip(contour, contour[1:] + contour[:1]):
                        proches[i].append((bid, x, y, a - x, b - y))
    erreurs = 0
    for r, camera, segs in zip(vues, cameras, proches):
        segments = np.array(segs, dtype=float).T
        segments[1:3] -= camera[:, None]
        angle = float(r["visée_deg"])
        cible = int(r["id_bdtopo"])
        premiere, d = intersecter(segments, angle, 0)
        stable = premiere == cible and abs(d - float(r["distance_m"])) <= .01
        angles = [angle]
        if r["méthode"] == "equirectangular":
            for cle in ["mur_x", "volet_x"]:
                if r[cle]:
                    angles.append(float(r["cap"]) + 360 * (int(r[cle]) / int(r["largeur"]) - .5))
        else:
            angles.extend([angle - 4, angle + 4])
        for az in angles:
            for ecart in (0, -3, 3):
                premier, dist = intersecter(segments, az, ecart)
                stable &= premier == cible and dist <= 40
        if not stable:
            print("Visée à revoir", r["commune"], cible, r["photo"], r["statut"])
            erreurs += 1
    print(len(vues) - erreurs, "visées stables sur", len(vues))
    return erreurs


if __name__ == "__main__":
    sys.exit(bool(controler(sys.argv[1])))
