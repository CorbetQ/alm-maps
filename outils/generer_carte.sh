#!/usr/bin/env bash
set -euo pipefail
export DATA_DIR="${DATA_DIR:-$PWD/.data}"
dir="$DATA_DIR"
a=app/src/main/assets/carte
mkdir -p "$a"
osmium extract --bbox=-0.845,47.298,-0.204,47.665 -s smart --overwrite "$dir/pays-de-la-loire-latest.osm.pbf" -o "$dir/extrait.pbf"
python3 outils/atlas.py "$dir"
ogr2ogr -f MVT -dsco FORMAT=MBTILES -dsco NAME=Angers -dsco MINZOOM=10 -dsco MAXZOOM=16 \
    -dsco CONF="$dir/zoom.json" -dsco MAX_SIZE=1500000 -dsco MAX_FEATURES=25000 -dsco COMPRESS=YES \
    "$dir/angers.mbtiles" "$dir/carte.vrt"
python3 - "$dir/angers.mbtiles" <<'PY'
import sqlite3,sys,json
db = sqlite3.connect(sys.argv[1])
layers = json.loads(db.execute("select value from metadata where name='json'").fetchone()[0])['vector_layers']
print([k['id'] for k in layers])
assert len(layers)==6
print(db.execute('select zoom_level, count(*) from tiles group by zoom_level').fetchall())
assert db.execute('select count(*) from tiles where zoom_level=16').fetchone()[0]>1500
PY
cp "$dir/"{angers.mbtiles,objets.json} "$a/"
# Les bibliothèques et les glyphes sont embarqués pour le mode hors connexion.
npm install --prefix "$dir/libs" --ignore-scripts --no-audit --no-fund maplibre-gl@5.6.1
cp "$dir/libs/node_modules/maplibre-gl/dist/"maplibre-gl.{js,css} "$a/"
cp "$dir/libs/node_modules/maplibre-gl/LICENSE.txt" "$a/MapLibre-LICENSE.txt" || cp "$dir/libs/node_modules/maplibre-gl/LICENSE" "$a/MapLibre-LICENSE.txt"
for range in 0-255 256-511 8192-8447; do
  curl -fsSL --retry 2 "https://demotiles.maplibre.org/font/Open%20Sans%20Regular/$range.pbf" -o "$a/$range.pbf" ||
  curl -fsSL --retry 2 "https://fonts.openmaptiles.org/Open%20Sans%20Regular/$range.pbf" -o "$a/$range.pbf"
done
curl -fsSL --retry 2 https://raw.githubusercontent.com/google/fonts/main/ofl/opensans/OFL.txt -o "$a/OpenSans-OFL.txt"
ls -lh "$a"
