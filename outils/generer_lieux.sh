#!/usr/bin/env bash
# Génère les lieux publics depuis les sources communes des parcours.
set -euo pipefail
cd "$(dirname "$0")/.."
export DATA_DIR="${DATA_DIR:-$PWD/.data}"
mkdir -p "$DATA_DIR" app/src/main/assets
D="$(cd "$DATA_DIR" && pwd)"
PBF="$D/pays-de-la-loire-latest.osm.pbf"
if [[ ! -s "$PBF" || ! -s "$D/territoire.json" ]]; then
    bash outils/generer_routes.sh --sources-only
fi
test -s "$PBF"
test -s "$D/territoire.json"
mkdir -p "$D/lieux/data"
cp "$D/territoire.json" "$D/lieux/data/"
BAN="$D/adresses-49.csv.gz"
if [[ ! -s "$BAN" ]] || ! gzip -t "$BAN" 2>/dev/null; then
    if curl -fsSL --retry 2 --connect-timeout 15 --max-time 150 \
        "https://adresse.data.gouv.fr/data/ban/adresses/latest/csv/adresses-49.csv.gz" \
        -o "$BAN.part" && gzip -t "$BAN.part"; then
        mv "$BAN.part" "$BAN"
    else
        echo "::warning::Base Adresse Nationale inaccessible. Utilisation des adresses OpenStreetMap."
        BAN="$D/lieux/aucune-ban"
    fi
fi
python3 -c 'import osmium, shapely; assert int(shapely.__version__.split(".")[0])>=2' || {
    echo 'Installer les dépendances Python osmium>=4 et shapely>=2.' >&2
    exit 1
}
OSM="$D/lieux/alm.ndjson.gz"
python3 outils/lieux_extraire.py "$PBF" "$D/lieux" "$OSM"
extra=()
ACCES="${ACCESLIBRE_CSV:-$D/acceslibre.csv}"
if [[ -s "$ACCES" ]]; then extra+=(--acces "$ACCES"); fi
python3 outils/lieux.py --public "$D/lieux" "$OSM" "$BAN" \
    --registre outils/lieux-acces.csv "${extra[@]}"
python3 tests/PlacesCheck.py --territoire "$D/territoire.json"
