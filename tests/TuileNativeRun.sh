#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${JAVA_HOME:?Définir JAVA_HOME}"
KOTLIN_LIB="${GRADLE_HOME:-../android-tools/gradle-8.10.2}/lib"
KT=app/src/main/java/fr/angersloire/carte
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
LIB=$(ls "$KOTLIN_LIB"/kotlin-stdlib-[0-9]*.jar|head -n1)
java -Xmx360m -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
  -no-stdlib -no-reflect -jvm-target 17 -classpath "$LIB" -d "$OUT" "$KT/Tuile.kt" tests/TuileNativeTest.kt
python3 - "$OUT/echantillon" <<'PY'
import sqlite3,struct,sys
db=sqlite3.connect('file:app/src/main/assets/carte/angers.mbtiles?mode=ro', uri=True)
with open(sys.argv[1],'wb') as f:
 for level in range(10,17):
  ids=[x[0] for x in db.execute('select rowid from tiles where zoom_level=? order by length(tile_data),tile_column,tile_row',(level,))]
  for i in sorted({round(k*(len(ids)-1)/10) for k in range(11)}):
   b=db.execute('select tile_data from tiles where rowid=?',(ids[i],)).fetchone()[0]
   f.write(struct.pack('>I',len(b)))
   f.write(b)
 f.write(bytes(4))
PY
"${CXX:-g++}" -std=c++17 -Wall -Wextra -Werror -O3 -fPIC -shared \
  -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" app/src/main/cpp/tuile.cpp -lz -o "$OUT/libservices.so"
java -Xmx128m -XX:ActiveProcessorCount=2 -Djava.library.path="$OUT" -cp "$OUT:$LIB" fr.angersloire.carte.TuileNativeTestKt "$OUT/echantillon"
