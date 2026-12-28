#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
"${CXX_WASM:-clang++}" --target=wasm32 -nostdlib -ffreestanding -std=c++17 -O3 -fno-exceptions \
 -ffp-contract=off -fno-rtti -Wall -Wextra -Werror -Wl,--no-entry,--strip-all,--export=axe,--export=sortie,--export=marques,--export=couvre,--export=placer,--initial-memory=393216,--max-memory=393216 \
 app/src/main/cpp/libelles.cpp -o app/src/main/assets/atlas/libelles.wasm
