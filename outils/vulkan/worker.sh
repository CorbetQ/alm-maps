#!/bin/sh
# Regénérer après modification de relief-worker.js ou de ses dépendances.
# ESBUILD=/chemin/vers/esbuild outils/vulkan/worker.sh [--check]
set -eu
cd "$(dirname "$0")/../../app/src/main/assets/atlas"
bin=${ESBUILD:-esbuild}
if [ "$("$bin" --version)" != '0.28.2' ]; then
 echo "Installez esbuild 0.28.2 pour une génération reproductible." >&2
 exit 1
fi
temp="$(mktemp)"
trap 'rm -f "$temp"' EXIT
"$bin" relief-worker.js --bundle --platform=browser --target=chrome90 --format=iife \
 --minify --legal-comments=inline --charset=utf8 --define:import.meta.url=self.location.href \
 --banner:js='// Produit par outils/vulkan/worker.sh depuis relief-worker.js. Ne pas modifier.' > "$temp"
if [ "${1:-}" = '--check' ]; then cmp "$temp" relief-autonome.js
else cat "$temp" > relief-autonome.js
fi
