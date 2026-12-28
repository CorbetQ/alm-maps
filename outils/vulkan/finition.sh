#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
"${CXX_WASM:-clang++}" --target=wasm32 -nostdlib -ffreestanding -std=c++17 -O3 -fno-exceptions \
 -ffp-contract=off -fno-rtti -msimd128 -mbulk-memory -Wall -Wextra -Werror \
 -Wl,--no-entry,--strip-all,--export=propager,--export=contours,--export=profondeur,--export=toitProfil,--export=toitLisser,--export=toitLumiere,--export=toitDecouper,--export=rasterBati,--export=rasterEmprise,--export=sondeMns,--export=__heap_base,-z,stack-size=8192,--initial-memory=1114112,--max-memory=1114112 \
 app/src/main/cpp/finition.cpp app/src/main/cpp/toitures.cpp app/src/main/cpp/bati.cpp -o app/src/main/assets/atlas/finition.wasm
chmod 644 app/src/main/assets/atlas/finition.wasm
