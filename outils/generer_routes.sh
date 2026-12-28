#!/usr/bin/env bash
# Depuis la racine du dépôt. Python 3.12, osmium >= 4, Shapely >= 2.1, NumPy et SciPy.
set -euo pipefail
export DATA_DIR="${DATA_DIR:-$PWD/.data}"
mkdir -p "$DATA_DIR" app/src/main/assets/atlas/data
pbf="$DATA_DIR/pays-de-la-loire-latest.osm.pbf"
territory="$DATA_DIR/territoire.json"
fetch() {
    curl --fail --silent --show-error --location --retry 4 --retry-delay 4 \
        --connect-timeout 30 --max-time 900 --proto '=https' --proto-redir '=https' \
        --output "$2.tmp" "$1"
    mv "$2.tmp" "$2"
}
if [[ ! -s "$pbf" ]]; then
    fetch 'https://download.geofabrik.de/europe/france/pays-de-la-loire-latest.osm.pbf' "$pbf"
fi
if [[ ! -s "$territory" ]]; then
    # Géométrie officielle du contour communal, centre dans l'ordre longitude, latitude.
    # En cas d'indisponibilité, lire les géométries GeoJSON du département par nom.
    python3 - <<'PY'
import os, json, re, unicodedata, subprocess, sys
from pathlib import Path
from shapely.geometry import shape
from shapely.ops import unary_union

def key(name):
    name = unicodedata.normalize("NFKD", name.lower())
    return re.sub("[^a-z]", "", name)

def rings(g):
    if g.geom_type == "Polygon":
        return [list(g.exterior.coords)]
    return [ring for p in getattr(g, "geoms", ()) for ring in rings(p)]

keys = {}
for row in Path("tests/RoutesCentres.tsv").read_text(encoding="utf-8").splitlines():
    name, lat, lon = row.split("\t")
    keys[key(name)] = [float(lon),float(lat)]
assert len(keys)==29
directory = Path(os.environ["DATA_DIR"])
urls = [
    "https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,centre,contour&format=json",
    "https://geo.api.gouv.fr/communes?codeDepartement=49&fields=nom,code,centre,contour&format=json",
    "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements/49-maine-et-loire/communes-49-maine-et-loire.geojson",
]
for url in urls:
    try:
        raw = json.loads(subprocess.check_output([
            "curl", "--fail", "--silent", "--show-error", "--location", "--retry", "2",
            "--connect-timeout", "15", "--max-time", "90", "--proto", "=https",
            "--proto-redir", "=https", url]))
        rows = raw if isinstance(raw, list) else raw["features"]
        towns = {}
        shapes = []
        for f in rows:
            props = f.get("properties", f)
            name, code = props["nom"], str(props["code"])
            label = key(name)
            if label not in keys or not code.startswith("49"):continue
            g = shape(f.get("geometry") or props["contour"])
            if not g.is_valid: g = g.buffer(0)
            outer = rings(g)
            if not outer: raise ValueError(name)
            center = (props.get("centre") or {}).get("coordinates") or keys[label]
            if not (-1 < center[0] < -.1 and 47.2 < center[1] < 47.8):
                raise ValueError("Centre invalide " + name)
            towns[label] = dict(name=name, code=code, center=center, border=outer, bounds=g.bounds)
            shapes.append(g)
        if set(towns)!=set(keys): raise ValueError("Communes manquantes " + str(set(keys)-set(towns)))
        alm = unary_union(shapes)
        result = dict(cities=[towns[k] for k in keys], border=rings(alm), bounds=alm.bounds, source=url)
        out = directory / "territoire.json"
        tmp = directory / "territoire.json.tmp"
        tmp.write_text(json.dumps(result, ensure_ascii=False, separators=(",",":")),encoding="utf-8")
        tmp.replace(out)
        print("Contours des 29 communes chargés depuis",url)
        break
    except Exception as error:
        print("Échec du chargement des contours",url,error,file=sys.stderr)
else:
    raise SystemExit("Impossible de charger les 29 contours communaux")
PY
fi
cp "$territory" app/src/main/assets/atlas/data/territoire.json
sha256sum "$pbf" "$territory"
if [[ "${1:-}" == "--sources-only" ]]; then exit 0; fi
python3 outils/routes_extract.py "$pbf" "$DATA_DIR/routes.raw.gz"
python3 outils/routes_build.py "$DATA_DIR/routes.raw.gz" "$territory" "$DATA_DIR/routes.bin" --index-osm "$DATA_DIR/osm.bin"
python3 - "$DATA_DIR/routes.bin" <<'PY'
import struct, sys
with open(sys.argv[1],"rb") as stream:
    magic, nodes, links, points = struct.unpack(">4s3i",stream.read(16))
    if magic!=b'ALC1' or nodes<10000 or links<10000 or points<links*2:
        raise SystemExit("Graphe incomplet")
PY
python3 outils/mobilite.py "$DATA_DIR/routes.raw.gz" "$DATA_DIR/osm.bin" "$DATA_DIR/routes.bin" \
    "$DATA_DIR/reperes.bin" "$DATA_DIR/mobilite.bin" --pbf "$pbf"
cp "$DATA_DIR/routes.bin" app/src/main/assets/routes.bin
cp "$DATA_DIR/mobilite.bin" app/src/main/assets/mobilite.bin
sha256sum app/src/main/assets/routes.bin app/src/main/assets/mobilite.bin
