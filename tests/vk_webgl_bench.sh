#!/usr/bin/env bash
# Depuis la racine du dépôt, sur un hôte Linux avec l’atlas installé.
# Prérequis Ubuntu : g++, libvulkan-dev, Google Chrome, Python 3, Playwright,
# Pillow et NumPy. Aucun téléchargement de navigateur n’est nécessaire.
set -euo pipefail
out="${1:-benchmark-promenade}"
export OPENBLAS_NUM_THREADS=1
chrome="${CHROME:-/opt/google/chrome/google-chrome}"
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/google/chrome/vk_swiftshader_icd.json}"
test -x "$chrome"
test -f "$VK_ICD_FILENAMES"
mkdir -p "$out"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
export PROMENADE_SO="$tmp/promenade.so"
g++ -std=c++17 -O3 -fPIC -shared app/src/main/cpp/promenade.cpp -lvulkan -o "$PROMENADE_SO"
node tests/vk_webgl_paquets.mjs
for lieu in iceparc ralliement; do
    d="$out/$lieu"
    python3 -u tests/vk_webgl.py "$tmp" --lieux "$lieu" --chromium "$chrome" --images 48
    raw="$tmp/$lieu"
    mkdir -p "$d"
    python3 tests/vk_promenade.py "$raw/scene.bin" "$raw/frame%02d.bin" "$raw/vulkan.rgba" 48 --warmup 8 --pin > "$raw/vulkan.json"
    python3 tests/vk_webgl_compare.py "$raw" "$raw/vulkan.rgba" --chronos "$raw/vulkan.json"
    cp "$raw"/{comparaison.json,webgl.json,vulkan.json,webgl.png,vulkan.png} "$d/"
    if [[ "$lieu" == ralliement ]]; then
        python3 tests/vk_facades.py "$raw" > "$d/facades.json"
    fi
done
