#!/usr/bin/env bash
# Même niveau Android que le moteur de visite. Vulkan reste chargé à la demande.
set -euo pipefail
ndk="${ANDROID_NDK_HOME:-${ANDROID_NDK_LATEST_HOME:-}}"
if [[ ! -d "$ndk" ]]; then ndk=$(ls -d "$ANDROID_HOME"/ndk/* | sort -V | tail -1); fi
bin="$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin"
for spec in arm64-v8a:aarch64-linux-android armeabi-v7a:armv7a-linux-androideabi x86_64:x86_64-linux-android x86:i686-linux-android;do
    out="app/src/main/jniLibs/${spec%:*}"
    mkdir -p "$out"
    "$bin/${spec#*:}26-clang++" -std=c++17 -Wall -Wextra -Werror -Wno-missing-field-initializers -fPIC -fvisibility=hidden -fno-rtti -fno-exceptions \
        -shared -O3 -static-libstdc++ -Wl,-z,max-page-size=16384,-soname,libcarte.so,-z,defs,--exclude-libs,ALL \
        app/src/main/cpp/{carte,carte_jni,promenade,survol,terrain}.cpp -lvulkan -landroid -lm -o "$out/libcarte.so"
    "$bin/llvm-strip" --strip-unneeded "$out/libcarte.so"
done
