#!/usr/bin/env bash
# Contrôle hors ligne sur les mêmes scénarios que l'APK. JSON_JAR peut
# désigner le .jar org.json téléchargé par les tests unitaires Gradle.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${JAVA_HOME:?Définir JAVA_HOME}"
lib="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
stdlib=("$lib"/kotlin-stdlib-[0-9]*.jar)
json=("${GRADLE_USER_HOME:-$HOME/.gradle}"/caches/modules-2/files-2.1/org.json/json/*/*/json-[0-9]*.jar)
dep="${JSON_JAR:-${json[0]}}"
[[ -f "$dep" ]] || { echo "Indiquer le chemin de org.json via JSON_JAR" >&2; exit 1; }
kt=app/src/main/java/fr/angersloire/carte
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
"${CXX:-g++}" -std=c++17 -Wall -Wextra -Werror -O2 -ffp-contract=off -fPIC -shared \
    -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" app/src/main/cpp/crues.cpp -o "$out/libservices.so"
java -Xmx360m -XX:ActiveProcessorCount=2 -cp "$lib/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
    -no-stdlib -no-reflect -jvm-target 17 -classpath "${stdlib[0]}:$dep" -d "$out" \
    "$kt"/{Geo,Crues}.kt tests/CruesNativesTest.kt
java -Xmx192m -XX:ActiveProcessorCount=2 -Xcheck:jni -Djava.library.path="$out" \
    -cp "$out:${stdlib[0]}:$dep" fr.angersloire.carte.CruesNativesTestKt
