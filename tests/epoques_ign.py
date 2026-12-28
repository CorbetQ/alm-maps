"""Contrôle des aperçus et de l'index IGN. Aucun téléchargement par défaut."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
import math
from pathlib import Path
import re
import time
from urllib.parse import urlencode
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "app/src/main/assets"
HISTORY = ASSETS / "chrono"
ORTHO = "ORTHOIMAGERY.ORTHOPHOTOS"
LAYERS = {
    1900: ("GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40", 6, 15),
    1950: (ORTHO + ".1950-1965", 0, 18),
    1965: (ORTHO + ".1965-1980", 3, 18),
    1980: (ORTHO + ".1980-1995", 3, 18),
    2000: (ORTHO + "2000-2005", 6, 18),
    2010: (ORTHO + "2006-2010", 6, 18),
    0: (ORTHO, 0, 19),
}


def tile(point, zoom):
    lon, lat = point
    n = 1 << zoom
    return (zoom, int((lon + 180) * n / 360),
            int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * n / 2))


def url(year, z, x, y):
    layer, first, last = LAYERS[year]
    assert first <= z <= last
    style, fmt = ("BDORTHOHISTORIQUE", "png") if year in (1950, 1965, 1980) else ("normal", "jpeg")
    return ("https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile"
            f"&LAYER={layer}&STYLE={style}&FORMAT=image/{fmt}&TILEMATRIXSET=PM_{first}_{last}"
            f"&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}")


def download(link):
    for attempt in range(3):
        try:
            with urlopen(link, timeout=16) as response:
                assert response.status == 200 and response.geturl().startswith("https://")
                return response.read(900001)
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def validate(data, key):
    from PIL import Image, ImageStat
    assert 0 < len(data) <= 900000, key
    with Image.open(BytesIO(data)) as im:
        assert im.size == (256, 256), key
        assert im.format == ("PNG" if key[0] in (1950, 1965, 1980) else "JPEG"), key
        rgba = im.convert("RGBA")
        assert rgba.getchannel("A").getextrema()[1] > 0, key
        assert ImageStat.Stat(rgba.convert("L")).stddev[0] > 2, key


def covers(ring, centre):
    x, y = centre
    return sum((b > y) != (d > y) and x < a + (c - a) * (y - b) / (d - b)
               for (a, b), (c, d) in zip(ring, ring[1:])) % 2 == 1


def check_index(records, centres):
    assert len({r["id"] for r in records}) == len(records) == 240
    assert Counter(r["mission"] for r in records) == {
        "1522-0041": 109, "1522-0043": 105, "92PHQ1471": 23, "1621-0011": 3}
    for r in records:
        assert re.fullmatch(r"IGNF_PVA_[A-Za-z0-9_-]+", r["id"])
        assert r["date"].startswith("1965") and r["id"].split("__")[1] == r["date"]
        assert r["ir"] == (r["mission"] == "1522-0043")
        assert r["anneau"][0] == r["anneau"][-1]
        assert covers(r["anneau"], (r["lon"], r["lat"])), r["id"]
    covered = sum(any(covers(r["anneau"], p) for r in records) for p in centres)
    assert covered == 10, covered
    print(f"{len(records)} clichés de 1965, {covered} centres dans les emprises.")


def catalogue():
    # Géométries IGN en WGS84. Les x,y des attributs de la prise de vue sont en mètres.
    from osgeo import ogr
    cities = json.loads((ASSETS / "atlas/data/territoire.json").read_text())["cities"]
    borders = [ogr.CreateGeometryFromJson(json.dumps(dict(type="Polygon", coordinates=c["border"])))
               for c in cities]
    params = dict(SERVICE="WFS", REQUEST="GetFeature", VERSION="2.0.0", TYPENAMES="pva:image",
                  OUTPUTFORMAT="application/json", COUNT=5000, SRSNAME="EPSG:4326",
                  CQL_FILTER="BBOX(geom,-0.787062,47.334344,-0.268666,47.637991,'EPSG:4326') "
                             "AND date_cliche BETWEEN '1965-01-01' AND '1965-12-31'")
    query = "https://data.geopf.fr/wfs?"
    data = json.loads(download(query + urlencode(params)))
    assert data["numberMatched"] == len(data["features"])
    params.update(TYPENAMES="pva:dataset", CQL_FILTER="dataset_identifier IN "
                  "('1522-0041','1522-0043','1621-0011','92PHQ1471')")
    missions = {f["properties"]["dataset_identifier"]: f["properties"]["couleur"]
                for f in json.loads(download(query + urlencode(params)))["features"]}
    records = []
    for f in data["features"]:
        foot = ogr.CreateGeometryFromJson(json.dumps(f["geometry"]))
        if not any(border.Intersects(foot) for border in borders):
            continue
        p = f["properties"]
        reference = p["image_identifier"]
        date = reference.split("__")[1]
        mission = p["dataset_identifier"]
        assert p["date_cliche"].startswith(date) and date.startswith("1965")
        assert f["geometry"]["type"] == "Polygon" and len(f["geometry"]["coordinates"]) == 1
        assert missions[mission] in ("P", "IR")
        x = round(math.degrees(p["x"] / 6378137), 7)
        y = round(math.degrees(math.atan(math.sinh(p["y"] / 6378137))), 7)
        records.append(dict(id=reference, mission=mission, date=date, lon=x, lat=y,
                            ir=missions[mission] == "IR", anneau=f["geometry"]["coordinates"][0]))
    return sorted(records, key=lambda item: item["id"])


def check_remote(key):
    time.sleep(0.35)
    validate(download(url(*key)), key)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reseau", action="store_true", help="contrôler les tuiles WMTS en ligne")
    parser.add_argument("--wfs", action="store_true", help="comparer l’index aux emprises du WFS IGN via GDAL")
    args = parser.parse_args()
    file = ROOT / "versions/controles/Monplaisir-35/calculs/communes.json"
    centres = [c["centre"] for c in json.loads(file.read_text())]
    assert len(centres) == 29
    index = json.loads((HISTORY / "pva1965.json").read_text())
    check_index(index, centres)
    if args.wfs:
        assert index == catalogue(), "Le catalogue IGN a changé, contrôler les missions."
        print("Index identique au résultat des intersections WFS.")
        return
    region = {(11, x, y) for x in range(1019, 1023) for y in range(714, 718)}
    tiles = region | {tile(p, 13) for p in centres}
    tiles |= {tile(p, 15) for p in centres}
    for point in [(-.5597, 47.47091), (-.551815, 47.471181)]:
        z, x, y = tile(point, 15)
        tiles |= {(z, x+i, y+j) for i in range(-1, 2) for j in range(-1, 2)}
    expected = {(year, *key) for year in LAYERS for key in tiles}
    files = {tuple(map(int, f.relative_to(HISTORY / "fonds").with_suffix("").parts)): f
             for f in (HISTORY / "fonds").rglob("*.img")}
    assert files.keys() == expected and len(files) == 553
    for key, path in files.items():
        validate(path.read_bytes(), key)
    print(f"{len(files)} aperçus 256 px, {sum(f.stat().st_size for f in files.values())} octets.")
    if args.reseau:
        samples = [(year, *tile(p, 15)) for year in LAYERS for p in centres]
        samples += [(year, *tile(centres[i], last))
                    for year, (_, _, last) in LAYERS.items() for i in (0, 3, -1)]
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(check_remote, samples))
        print(f"{len(samples)} contrôles de tuiles WMTS réussis.")


if __name__ == "__main__":
    main()
