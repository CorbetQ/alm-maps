#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
"${CXX_WASM:-clang++}" --target=wasm32 -nostdlib -ffreestanding -std=c++17 -O3 \
 -fno-exceptions -fno-rtti -ffp-contract=off -Wall -Wextra -Werror \
 -Wl,--no-entry,--strip-all,--export=entree,--export=sortie,--export=drapeaux,--export=contour,--export=axe,--export=eclairage,-z,stack-size=8192,--initial-memory=458752,--max-memory=458752 \
 app/src/main/cpp/voirie.cpp -o app/src/main/assets/atlas/voirie.wasm
chmod 644 app/src/main/assets/atlas/voirie.wasm
