#!/usr/bin/env bash
# JDK 17, g++ et distribution Gradle locale pour les seuls jars Kotlin.
# Aucun SDK Android, réseau ou accélérateur nécessaire sur l'hôte Linux.
set -euo pipefail
cd "$(dirname "$0")/.."
KOTLIN_LIB="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
KT=app/src/main/java/fr/angersloire/carte
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
LIB=$(ls "$KOTLIN_LIB"/kotlin-stdlib-[0-9]*.jar|head -n1)
bash outils/vulkan/services.sh --host "$OUT"
java -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
  -no-stdlib -no-reflect -jvm-target 17 -classpath "$LIB" -d "$OUT" \
  "$KT"/Geo.kt "$KT"/Routes.kt tests/RoutageNatif.kt tests/RoutesTest.kt
java -Xcheck:jni -Xmx192m -Djava.library.path="$OUT" -cp "$OUT:$LIB" fr.angersloire.carte.RoutageNatifKt
# Également avec les données sans complément, avec et sans bibliothèque.
mkdir "$OUT/absent"
for path in "$OUT" "$OUT/absent"; do
  java -Xcheck:jni -Xmx96m -Djava.library.path="$path" -cp "$OUT:$LIB" fr.angersloire.carte.RoutesTestKt
done
