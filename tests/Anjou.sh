#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
KOTLIN_LIB="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
KT=app/src/main/java/fr/angersloire/carte
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
LIB=$(ls "$KOTLIN_LIB"/kotlin-stdlib-[0-9]*.jar|head -n1)
java -Xmx420m -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
  -no-stdlib -no-reflect -jvm-target 17 -classpath "$LIB" -d "$OUT" \
  "$KT"/Geo.kt "$KT"/Routes.kt "$KT"/Irigo.kt "$KT"/Places.kt "$KT"/QuestionsAnjou.kt tests/AnjouTest.kt
java -Xmx256m -XX:ActiveProcessorCount=2 -cp "$OUT:$LIB" fr.angersloire.carte.AnjouTestKt
