"""Rejoue les prélèvements manuels de façades. Voir docs/mail/photos.md."""
import argparse
import csv
import gzip
import hashlib
import io
import json
from collections import defaultdict
from pathlib import Path
import statistics
import time
import urllib.request

RACINE = Path(__file__).resolve().parents[2]
DOC = RACINE / "docs"
ATLAS = RACINE / "app/src/main/assets/atlas"
PRISES = DOC / "mail/prises.csv"
MODULE = ATLAS / "prises.js"
REPERES = Path(__file__).with_name("prises-reperes.csv")
ROCADE = DOC / "rocade/photos"
LICENCES = {
    "CC-BY-SA-4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
    "etalab-2.0": "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
}


def lire(f):
    ouvrir = gzip.open if f.suffix == ".gz" else open
    with ouvrir(f, "rt", encoding="utf-8-sig", newline="") as src:
        yield from csv.DictReader(src, delimiter=";")


def adresses(reperes):
    ids = {int(r["id_bdtopo"]) for r in reperes}
    communes = {r["insee"]: r["commune"] for r in lire(DOC / "ardoisieres/communes.csv")}
    obs = {int(r["id_bdtopo"]): r["insee"] for r in lire(DOC / "saint-aubin/controle/inventaire.csv.gz")
           if int(r["id_bdtopo"]) in ids}
    assert ids == obs.keys()
    return {i: (c, communes[c]) for i, c in obs.items()}


def panoramas(reperes):
    ids = {r["photo"] for r in reperes if r["photo"]}
    seq = {r["sequence"]: r["instance"] for r in lire(ROCADE / "sequences.csv")}
    photos = {}
    for f in sorted(ROCADE.glob("49*.csv.gz")):
        for r in lire(f):
            pid = r["photo"].split("#pic=")[-1]
            if pid not in ids:
                continue
            assert r["licence_sequence"] in LICENCES and r["auteur"]
            serveur = {"osm-fr": "panoramax.openstreetmap.fr",
                       "ign": "panoramax-storage-public-fast.s3.gra.perf.cloud.ovh.net"}[seq[r["sequence"]]]
            r["sd"] = (f'https://{serveur}/derivates/{pid[:2]}/{pid[2:4]}/'
                       f'{pid[4:6]}/{pid[6:8]}/{pid[9:]}/sd.jpg')
            photos[pid] = r
    assert ids == photos.keys()
    return photos


def image_sd(pid, url, caches, telecharger):
    for dossier in caches:
        p = dossier / (pid + ".jpg")
        if p.exists():
            return p.read_bytes()
    if not telecharger:
        raise FileNotFoundError(f"{pid}.jpg manque au cache, utiliser --telecharger")
    time.sleep(1.5)
    with urllib.request.urlopen(url, timeout=30) as rep:
        data = rep.read()
    cible = caches[0]
    cible.mkdir(parents=True, exist_ok=True)
    (cible / (pid + ".jpg")).write_bytes(data)
    return data


def sonde(image, r, cle):
    """Médiane sRGB et écart interquartile maximal sur les trois canaux."""
    if not r[cle + "_x"]:
        return "", ""
    x, y = int(r[cle + "_x"]), int(r[cle + "_y"])
    assert 3 <= x < image.width - 3 and 3 <= y < image.height - 3
    valeurs = [image.getpixel((x + i, y + j)) for i in range(-3, 4) for j in range(-3, 4)]
    rgb = [sorted(c) for c in zip(*valeurs)]
    return "#" + "".join(f"{c[24]:02x}" for c in rgb), max(c[36] - c[12] for c in rgb)


def decouper(c):
    return [int(c[i:i + 2], 16) for i in (1, 3, 5)]


def statut(c, ecart):
    if not c:
        return "référence seule"
    if ecart > 32:
        return "zone hétérogène"
    if not 44 <= statistics.mean(decouper(c)) <= 241:
        return "exposition écartée"
    return "retenue"


def relever(reperes, caches, telecharger):
    from PIL import Image
    communes = adresses(reperes)
    fiches = {r["num"]: r for r in json.loads((ATLAS / "data/visites.json").read_text())}
    pdf = (ATLAS / "rapport-v9.pdf").read_bytes()
    photos = panoramas(reperes)
    for r in reperes:
        bid = int(r["id_bdtopo"])
        code, commune = communes[bid]
        if r["fiche_v9"]:
            f = fiches[int(r["fiche_v9"])]
            assert f["bid"] == bid
            i, n = f["images"]["r"]
            data = pdf[i:i + n]
            s = f["street"]
            source = dict(repère=f["name"], méthode="fiche V9", auteur=s["author"],
                          date=s["date"], licence=s["license"], droits=s["licenseUrl"],
                          lien=s["url"], fichier_sd="", camera_x="", camera_y="", cap="", precision_m="")
        else:
            p = photos[r["photo"]]
            data = image_sd(r["photo"], p["sd"], caches, telecharger)
            source = dict(repère=p["nom_axe"], méthode=p["type"], auteur=p["auteur"],
                          date=p["date"], licence=p["licence_sequence"], droits=LICENCES[p["licence_sequence"]],
                          lien=p["photo"], fichier_sd=p["sd"], camera_x=p["x"], camera_y=p["y"],
                          cap=p["cap"], precision_m=p["precision_GPS_declaree_m"])
        if hashlib.sha256(data).hexdigest() != r["sha256"]:
            raise ValueError(f"Image source modifiée, nouvelle lecture requise pour {bid}")
        with Image.open(io.BytesIO(data)) as original:
            image = original.convert("RGB")
            mur, iqr = sonde(image, r, "mur")
            volet, iv = sonde(image, r, "volet")
        yield dict(insee=code, commune=commune, **r, **source, largeur=image.width, hauteur=image.height,
                   mur=mur, iqr_mur=iqr, volet=volet, iqr_volet=iv, statut=statut(mur, iqr))


def module(rows):
    groupes = defaultdict(list)
    for r in rows:
        if r["statut"] == "retenue":
            groupes[int(r["id_bdtopo"])].append(r)
    lignes = ["// Généré par outils/mail/prises.py. Sources et droits dans docs/mail/prises.csv.",
              "// Médianes sRGB de zones de façades repérées individuellement dans les photos.",
              "const mesures = {"]
    for bid, vues in sorted(groupes.items()):
        def couleur(cle):
            rgb = [decouper(v[cle]) for v in vues if v[cle] and int(v["iqr_" + cle]) <= 32]
            return "0x" + "".join(f"{round(statistics.median(c)):02x}" for c in zip(*rgb)) if rgb else None
        volet = couleur("volet")
        accent = f",volet:{volet}" if volet else ""
        lignes.append(f" {bid}:{{mur:{couleur('mur')}{accent},n:{len(vues)}}},")
    lignes.extend(["}", "export function prise(id){return Object.prototype.hasOwnProperty.call(mesures,id)?mesures[id]:null}", ""])
    print(len(groupes), "objets,", sum(map(len, groupes.values())), "prises retenues,",
          len({r["insee"] for g in groupes.values() for r in g}), "communes")
    return "\n".join(lignes)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, action="append", default=[])
    parser.add_argument("--telecharger", action="store_true")
    parser.add_argument("--verifier", action="store_true")
    args = parser.parse_args()
    reperes = list(lire(REPERES))
    if args.telecharger and not args.cache:
        parser.error("--telecharger nécessite --cache DOSSIER hors du dépôt")
    if args.cache:
        rows = list(relever(reperes, args.cache, args.telecharger))
        buf = io.StringIO()
        out = csv.DictWriter(buf, list(rows[0]), delimiter=";", lineterminator="\n")
        out.writeheader()
        out.writerows(rows)
        if args.verifier:
            assert PRISES.read_text() == buf.getvalue(), "Mesures différentes"
        else:
            PRISES.write_text(buf.getvalue())
    rows = list(lire(PRISES))
    assert len(rows) == len(reperes)
    assert len({(r["id_bdtopo"], r["sha256"]) for r in rows}) == len(rows)
    for r, ref in zip(rows, reperes):
        assert all(r[k] == v for k, v in ref.items())
        assert r["statut"] == statut(r["mur"], int(r["iqr_mur"] or 0))
        assert r["lien"].startswith("https://") and r["droits"].startswith("https://")
    js = module(rows)
    if args.verifier:
        assert MODULE.read_text() == js, "Module différent"
    else:
        MODULE.write_text(js)


if __name__ == "__main__":
    main()
