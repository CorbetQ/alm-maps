#!/bin/bash
# Cette configuration vit exclusivement dans les AVD jetables du laboratoire.
set -eu
test "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1 || test "$(adb shell getprop ro.boot.qemu | tr -d '\r')" = 1
sortie=verification/bench
mkdir -p "$sortie"
adb shell dumpsys SurfaceFlinger | grep -i 'GLES:' | head -1
for options in '--ignore-gpu-blocklist --enable-webgl' '--ignore-gpu-blocklist --enable-webgl --use-gl=angle --use-angle=gles --disable-vulkan' '--ignore-gpu-blocklist --enable-webgl --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader'; do
    echo "$options" > "$sortie/configuration-webview.txt"
    adb shell "echo '_ $options' > /data/local/tmp/webview-command-line"
    adb logcat -c
    ret=0
    python3 -u tests/vk_android_promenade.py --emulateur --sortie "$sortie" --delai 1200 || ret=$?
    adb logcat -d -s chromium AtlasBanc AtlasVulkan AndroidRuntime | tail -65 > "$sortie/journal-graphique.txt"
    tail -10 "$sortie/journal-graphique.txt"
    if [ "$ret" -eq 0 ]; then exit 0; fi
    grep -qi 'WebGL indisponible' "$sortie/banc-promenade.json" || break
done
exit 1
