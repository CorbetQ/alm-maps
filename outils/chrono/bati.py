"""Construit les enveloppes chronologiques ALM1 à partir des données BDNB Open.

Les millésimes des Fichiers fonciers renseignent le groupe. Les emprises et
hauteurs correspondent au bâti présent, pas à une mesure à la date ancienne.
"""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import io
import json
from pathlib import Path
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "app/src/main/assets"
TERRITORY = ASSETS / "atlas/data/territoire.json"
TARGET = ASSETS / "chrono/bati.bin"
SHA = "c2a76684280b429a9aa653728cc9bdb514dc4131272caf656c90f9059a4e5958"
EPOCHS = (1900, 1950, 1965, 1980, 2000, 2010)
HEADER = struct.Struct("<4sI")
POLYGON = struct.Struct("<HHHH")
RING = struct.Struct("<H")
VERTEX = struct.Struct("<ii")
MIN_YEAR = 1100
MAX_YEAR = 2026


def verify(file):
    """Contrôle relisible sans bibliothèque SIG ni téléchargement."""
    data = file.read_bytes()
    signature, count = HEADER.unpack_from(data)
    if signature != b"ALM1" or not 1 <= count <= 300000:
        raise ValueError("En-tête ALM1 invalide")
    pos = HEADER.size
    dimensions = Counter()
    seen = Counter()
    vertices = holes = 0
    for _ in range(count):
        start, end, height, rings = POLYGON.unpack_from(data, pos)
        pos += POLYGON.size
        if not (start == 0 and end in (0, 1947, 1948) or MIN_YEAR <= start <= end <= MAX_YEAR):
            raise ValueError("Intervalle de datation incohérent")
        if not rings or not (height == 0 or 10 <= height <= 1200):
            raise ValueError("Nombre d’anneaux ou hauteur incohérents")
        dimensions["sans hauteur"] += height == 0
        dimensions["sans date"] += end == 0
        dimensions["intervalle"] += start != end
        dimensions["hauteur max dm"] = max(dimensions["hauteur max dm"], height)
        dimensions["anneaux max"] = max(dimensions["anneaux max"], rings)
        for year in EPOCHS:
            seen[year] += 0 < end <= year
        holes += rings - 1
        for _ in range(rings):
            n, = RING.unpack_from(data, pos)
            pos += RING.size
            dimensions["sommets max"] = max(dimensions["sommets max"], n)
            vertices += n
            xy = [VERTEX.unpack_from(data, pos + k * VERTEX.size) for k in range(n)]
            pos += n * VERTEX.size
            if len(set(xy)) < 3 or any(a == b for a, b in zip(xy, xy[1:] + xy[:1])):
                raise ValueError("Anneau dégénéré")
            if not all(-9_000_000 < x < -2_000_000 and 473_000_000 < y < 477_500_000 for x, y in xy):
                raise ValueError("Coordonnée hors de l’agglomération")
            if not sum(x*u - y*v for (x,y),(v,u) in zip(xy, xy[1:] + xy[:1])):
                raise ValueError("Aire nulle")
    if len(data) != pos:
        raise ValueError("Taille du fichier incohérente")
    print(f"{count} polygones, {holes} trous, {vertices} sommets, {pos} octets")
    print(dict(dimensions))
    print(dict(seen))
    print(hashlib.sha256(data).hexdigest())


def rows(archive, name, keys):
    with archive.open("csv/" + name + ".csv") as stream:
        table = csv.reader(io.TextIOWrapper(io.BufferedReader(stream, 1 << 20), encoding="utf-8-sig"), delimiter=";")
        header = next(table)
        columns = [header.index(c) for c in keys.split()]
        for row in table:
            yield tuple(row[i] for i in columns)


def read_constructions(archive, cities):
    buildings, rejected = [], Counter()
    fields = ("code_commune_insee batiment_groupe_id hauteur fictive_hauteur_cstr "
              "fictive_geom_cstr WKT")
    for city, group, height, fake_height, fake_shape, wkt in rows(archive, "batiment_construction", fields):
        if city not in cities:
            continue
        if fake_shape != "0":
            rejected["géométrie fictive"] += 1
            continue
        if fake_height != "0":
            rejected["hauteur fictive"] += 1
            dm = 0
        elif not height or not 1 <= float(height) <= 120:
            rejected["hauteur absente ou atypique"] += 1
            dm = 0
        else:
            dm = round(float(height)*10)
        buildings.append((city, group, dm, wkt))
    print(f"{len(buildings)} constructions non fictives", dict(rejected), flush=True)
    return buildings


def period(value):
    """Privilégier la plage publiée pour les diagnostics, souvent arrondis."""
    if value == "avant 1948":
        return 0, 1947
    if value == "AVANT_1949":
        return 0, 1948
    if value in ("après 2021", "APRES_2011"):
        return (2022 if value == "après 2021" else 2012), MAX_YEAR
    bounds = value.removeprefix("DE_").replace("_A_", "-").split("-")
    if len(bounds) == 2 and all(s.isdigit() for s in bounds):
        a, b = map(int, bounds)
        if MIN_YEAR <= a <= b <= MAX_YEAR:
            return a, b
    return None


def dates(archive, groups):
    years = {}
    for group, value in rows(archive, "batiment_groupe_ffo_bat", "batiment_groupe_id annee_construction"):
        if group in groups and value.isdigit() and MIN_YEAR <= int(value) <= MAX_YEAR:
            years[group] = int(value), int(value), "foncier"
    # Compléments indépendants. Pour plusieurs propositions, garder l'enveloppe
    # de tous les intervalles (en particulier la borne supérieure la plus tardive).
    sources = defaultdict(list)
    for group, value in rows(archive, "batiment_groupe_rpls", "batiment_groupe_id l_annee_construction"):
        if group in groups and group not in years and value:
            dates = [int(y) for y in json.loads(value) if str(y).isdigit() and MIN_YEAR <= int(y) <= MAX_YEAR]
            if dates:
                sources[group].append((min(dates), max(dates)))
    for table, field in (
        ("rnc", "periode_construction_max"),
        ("dpe_representatif_logement", "periode_construction_dpe"),
        ("dpe_tertiaire", "periode_construction_dpe"),
        ("audit_energetique_logement", "periode_construction_audit"),
    ):
        for group, value in rows(archive, "batiment_groupe_" + table, "batiment_groupe_id " + field):
            if group in groups and group not in years and value:
                dates = period(value)
                if dates:
                    sources[group].append(dates)
    for group, hypotheses in sources.items():
        low = min(a for a, _ in hypotheses)
        high = max(b for _, b in hypotheses)
        if low or high in (1947, 1948):
            years[group] = low, high, "complément"
    print(f"{len(groups)} groupes", Counter(v[2] for v in years.values()), flush=True)
    return years


def encode(buildings, years, cities, output):
    import numpy as np
    import pyproj
    import shapely

    projection = pyproj.Transformer.from_crs(2154, 4326, always_xy=True)
    records = []
    stats = {code: Counter() for code in cities}
    for base in range(0, len(buildings), 8192):
        chunk = buildings[base:base + 8192]
        geoms = shapely.from_wkt([item[3] for item in chunk])
        pieces, owners = shapely.get_parts(geoms, return_index=True)
        # Arrondir la géométrie projetée à 10⁻⁷ degré tout en préservant
        # la validité topologique. Un arrondi sommet par sommet peut faire
        # se croiser deux portions très proches d'un anneau.
        xy = shapely.get_coordinates(pieces)
        lon, lat = projection.transform(xy[:, 0], xy[:, 1])
        qpieces = shapely.set_coordinates(pieces, np.column_stack((lon, lat)) * 1e7)
        invalid = ~shapely.is_valid(qpieces)
        if np.any(invalid):
            qpieces[invalid] = shapely.buffer(qpieces[invalid], 0)
        fixed = shapely.set_precision(qpieces, 1)
        pieces, mapping = shapely.get_parts(fixed, return_index=True)
        owners = owners[mapping]
        if (not np.all(shapely.is_valid(pieces)) or np.any(shapely.is_empty(pieces))
                or len(set(owners.tolist())) != len(chunk)):
            raise ValueError(f"Géométrie non valide après projection, lot {base}")
        quantized = shapely.get_coordinates(pieces).astype("<i4")
        rings = shapely.get_rings(pieces)
        npts = shapely.get_num_coordinates(rings).tolist()
        nrings = (shapely.get_num_interior_rings(pieces) + 1).tolist()
        first = 0
        ring = 0
        xybuf = memoryview(quantized).cast("B")
        for idx, owner in enumerate(owners):
            city, group, dm, _ = chunk[owner]
            start, end, source = years.get(group, (0, 0, "inconnu"))
            st = stats[city]
            st[source] += 1
            if end:
                for year in EPOCHS:
                    st[year] += end <= year
            x, y = quantized[first]
            record = bytearray(POLYGON.pack(start, end, dm, nrings[idx]))
            for _ in range(nrings[idx]):
                size = npts[ring]
                if not 4 <= size <= 65536:
                    raise ValueError("Nombre de sommets hors limites")
                # L'anneau est fermé dans WKT, pas dans le tampon mobile.
                record.extend(RING.pack(size - 1))
                record.extend(xybuf[first * 8:(first + size - 1) * 8])
                first += size
                ring += 1
            records.append((int(y) // 20000, int(x) // 20000, record))
    records.sort(key=lambda r: r[:2])
    if len(cities) != 29 or any(not st[1900] for st in stats.values()):
        raise ValueError("Une commune n’a pas de bâti ancien")
    header = "| Commune | " + " | ".join(map(str, EPOCHS)) + " | Sans date | Actuel |"
    print(header)
    print("| --- |" + " ---: |" * (len(EPOCHS) + 2))
    total = sum(stats.values(), Counter())
    for name, st in [(name, stats[code]) for code, name in cities.items()] + [("Total", total)]:
        count = st["foncier"] + st["complément"] + st["inconnu"]
        print("|", name, "|", " | ".join(str(st[t]) for t in EPOCHS), "|", st["inconnu"], "|", count, "|")
    print(total)
    output.parent.mkdir(exist_ok=True, parents=True)
    temp = output.with_suffix(".tmp")
    with temp.open("wb") as file:
        file.write(HEADER.pack(b"ALM1", len(records)))
        for _, _, record in records:
            file.write(record)
    verify(temp)
    temp.replace(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", nargs="?", type=Path, help="ZIP CSV BDNB Open 49, 2026-02.b")
    parser.add_argument("--sortie", type=Path, default=TARGET)
    args = parser.parse_args()
    if args.archive is None:
        verify(args.sortie)
    else:
        with args.archive.open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != SHA:
                parser.error("L’empreinte de l’archive diffère du millésime documenté.")
        towns = {c["code"]: c["name"] for c in json.loads(TERRITORY.read_text())["cities"]}
        with zipfile.ZipFile(args.archive) as source:
            physical = read_constructions(source, towns)
            chrono = dates(source, {item[1] for item in physical})
        encode(physical, chrono, towns, args.sortie)
