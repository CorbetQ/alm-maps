#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
KOTLIN_LIB="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
KT=app/src/main/java/fr/angersloire/carte
OUT="$(mktemp -d .updates.XXXXXX)"
trap 'rm -rf "$OUT"' EXIT
LIB=$(ls "$KOTLIN_LIB"/kotlin-stdlib-[0-9]*.jar|head -n1)
CASH="${GRADLE_USER_HOME:-../android-tools/gcache}/caches"
CORE=$(find "$CASH" -name 'core-1.15.0-api.jar' -print -quit)
JSON=$(find "$CASH" -name 'json-20240303.jar' -print -quit)
API="${ANDROID_HOME:-../android-tools/sdk}/platforms/android-35/android.jar"
CONF=$(find app/build/generated/source/buildConfig -name BuildConfig.java -print -quit)
javac -d "$OUT" "$CONF"
java -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
  -no-stdlib -no-reflect -jvm-target 17 -classpath "$LIB:$JSON:$CORE:$OUT:$API" -d "$OUT" \
  "$KT"/Update.kt tests/UpdateTest.kt
java -Xmx96m -cp "$OUT:$LIB:$JSON:$CORE:$API" fr.angersloire.carte.UpdateTestKt
