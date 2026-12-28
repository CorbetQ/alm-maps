#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
"${CXX_WASM:-clang++}" --target=wasm32 -nostdlib -ffreestanding -std=c++17 -O3 \
 -fno-exceptions -fno-rtti -ffp-contract=off -mbulk-memory -Wall -Wextra -Werror \
 -Wl,--no-entry,--strip-all,--export=camera,--export=texture,--export=debut,--export=dessiner,--export=facades,--export=lampes,--export=grille,--export=bande,--export=__heap_base,-z,stack-size=16384,--initial-memory=65536,--max-memory=134217728 \
 app/src/main/cpp/perspective.cpp -o app/src/main/assets/atlas/perspective.wasm
chmod 644 app/src/main/assets/atlas/perspective.wasm
