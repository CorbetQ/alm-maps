#!/usr/bin/env bash
# Générer uniquement les bibliothèques de l’application, avec le NDK installé.
set -euo pipefail
ndk="${ANDROID_NDK_HOME:-${ANDROID_NDK_LATEST_HOME:-}}"
if [[ ! -d "$ndk" ]]; then ndk=$(ls -d "$ANDROID_HOME"/ndk/* | sort -V | tail -1); fi
bin="$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin"
for spec in arm64-v8a:aarch64-linux-android armeabi-v7a:armv7a-linux-androideabi x86_64:x86_64-linux-android x86:i686-linux-android;do
    out="app/src/main/jniLibs/${spec%:*}"
    mkdir -p "$out"
    "$bin/${spec#*:}26-clang++" -std=c++17 -Wall -Werror -fPIC -fvisibility=hidden -fno-rtti -fno-exceptions \
        -shared -O3 -nostdlib++ -Wl,-z,max-page-size=16384,-soname,liblac.so,-z,defs \
        app/src/main/cpp/lac.cpp app/src/main/cpp/compatible.cpp -lGLESv3 -lm -o "$out/liblac.so"
done
