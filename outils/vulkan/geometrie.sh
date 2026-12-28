#!/usr/bin/env bash
# Ne requiert ni Emscripten ni téléchargement à l'exécution.
set -euo pipefail
cd "$(dirname "$0")/../.."
"${CXX_WASM:-clang++}" --target=wasm32 -nostdlib -std=c++17 -O3 -fno-exceptions \
 -ffp-contract=off -fno-rtti -Wall -Wextra -Werror -Wl,--no-entry,--strip-all,--export=projeter,--export=mouvement,--export=transition,--export=__heap_base,--max-memory=33554432 \
 app/src/main/cpp/geometrie.cpp app/src/main/cpp/camera.cpp -o app/src/main/assets/atlas/geometrie.wasm
