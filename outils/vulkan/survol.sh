#!/usr/bin/env bash
# Compiler le même moteur de survol que dans la bibliothèque Android pour le
# worker local. Clang 19 et wasm-ld suffisent, sans SDK WebAssembly ni Emscripten.
set -euo pipefail
cd "$(dirname "$0")/../.."
"${CLANGXX:-clang++}" --target=wasm32 -x c++ app/src/main/cpp/survol_cpu.inc \
    -std=c++17 -O3 -Wextra -Wall -Werror -fno-exceptions -fno-rtti \
    -ffreestanding -nostdlib -ffp-contract=off -mbulk-memory \
    -Wl,--no-entry,--export=survol_cpu,--export=__heap_base,--export-memory \
    -Wl,-z,stack-size=16384,--initial-memory=65536,--max-memory=67174400,--strip-all \
    -o app/src/main/assets/atlas/survol.wasm
