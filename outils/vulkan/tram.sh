#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
out=app/src/main/assets/atlas/tram/tram.wasm
"${CXX_WASM:-clang++}" --target=wasm32 -nostdlib -ffreestanding -std=c++17 -O3 -fno-exceptions \
 -ffp-contract=off -fno-rtti -Wall -Wextra -Werror \
 -Wl,--no-entry,--strip-all,--export=voie,--export=repere,--export=profil,--export=ajuster,--export=position,--export=cadencer,--export=projeter,--export=articulation,--export=__heap_base,-z,stack-size=8192,--initial-memory=1048576,--max-memory=25165824 \
 app/src/main/cpp/tram.cpp -o "$out"
chmod 644 "$out"
