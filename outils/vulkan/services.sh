#!/usr/bin/env bash
# Couche métier partagée par les cibles Android et les essais JVM sur hôte.
set -euo pipefail
cd "$(dirname "$0")/../.."
src=(app/src/main/cpp/{places,routage,routage_jni,irigo,application,plan_android,chrono,direct_irigo,tuile,crues}.cpp)
flags=(-std=c++17 -Wall -Wextra -Werror -fPIC -ffp-contract=off -fvisibility=hidden -O3 -shared)
if [[ ${1:-} == --host ]];then
    mkdir -p "$2"
    "${CXX:-g++}" "${flags[@]}" -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" "${src[@]}" -lz -o "$2/libservices.so"
    exit
fi
ndk="${ANDROID_NDK_HOME:-${ANDROID_NDK_LATEST_HOME:-}}"
if [[ ! -d "$ndk" ]]; then ndk=$(ls -d "$ANDROID_HOME"/ndk/* | sort -V | tail -1); fi
bin="$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin"
for spec in arm64-v8a:aarch64-linux-android armeabi-v7a:armv7a-linux-androideabi x86_64:x86_64-linux-android x86:i686-linux-android;do
    out="app/src/main/jniLibs/${spec%:*}"
    mkdir -p "$out"
    "$bin/${spec#*:}26-clang++" "${flags[@]}" -static-libstdc++ -Wl,-z,max-page-size=16384,-soname,libservices.so,-z,defs,--exclude-libs,ALL \
        "${src[@]}" -landroid -llog -lz -o "$out/libservices.so"
    "$bin/llvm-strip" --strip-unneeded "$out/libservices.so"
done
