#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${JAVA_HOME:?Définir JAVA_HOME}"
KOTLIN_LIB="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
KT=app/src/main/java/fr/angersloire/carte
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
LIB=$(ls "$KOTLIN_LIB"/kotlin-stdlib-[0-9]*.jar|head -n1)
mkdir -p "$OUT/nojni" "$OUT/jni"
"${CXX:-g++}" -std=c++17 -Wall -Wextra -Werror -O3 -fPIC -shared \
  -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" app/src/main/cpp/places.cpp -o "$OUT/jni/libservices.so"
java -Xmx360m -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
  -no-stdlib -no-reflect -jvm-target 17 -classpath "$LIB" -d "$OUT" \
  "$KT"/Geo.kt "$KT"/Places.kt tests/PlacesNativeTest.kt tests/PlacesTest.kt
app() {
  java -Xmx54m -XX:ActiveProcessorCount=2 -Djava.library.path="$OUT/$1" -cp "$OUT:$LIB" "fr.angersloire.carte.${2}Kt" "${@:3}"
}
app jni PlacesTest | tail -1
app nojni PlacesNativeTest jvm | tee "$OUT/jvm"
app jni PlacesNativeTest natif | tee "$OUT/natif"
cmp <(tail -1 "$OUT/jvm") <(tail -1 "$OUT/natif")
