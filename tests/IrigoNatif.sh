#!/usr/bin/env bash
# Contrôle hors ligne sur les mêmes GTFS et graphes routiers que l'APK.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${JAVA_HOME:?Définir JAVA_HOME}"
lib="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
stdlib=("$lib"/kotlin-stdlib-[0-9]*.jar)
kt=app/src/main/java/fr/angersloire/carte
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
mkdir "$out/sans" "$out/jni"
"${CXX:-g++}" -std=c++17 -Wall -Wextra -Werror -O2 -fPIC -shared \
    -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" app/src/main/cpp/{irigo,direct_irigo}.cpp -o "$out/jni/libservices.so"
java -Xmx360m -XX:ActiveProcessorCount=2 -cp "$lib/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
    -no-stdlib -no-reflect -jvm-target 17 -classpath "${stdlib[0]}" -d "$out" \
    "$kt"/{Geo,Routes,Irigo,DirectIrigo}.kt tests/{IrigoTest,IrigoNatifTest,DirectIrigoNatifTest}.kt
essai() {
    local emplacement="$1" test="$2"
    shift 2
    java -Xmx192m -XX:ActiveProcessorCount=2 -Xcheck:jni -Djava.library.path="$out/$emplacement" \
        -cp "$out:${stdlib[0]}" "fr.angersloire.carte.${test}Kt" "$@"
}
essai sans IrigoTest | tail -1
essai jni IrigoNatifTest
# Facultatif, une paire fichier/horodatage Unix par flux GTFS-RT archivé.
essai jni DirectIrigoNatifTest "$@"
