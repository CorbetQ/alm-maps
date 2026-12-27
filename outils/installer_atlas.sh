#!/usr/bin/env bash
# Depuis un clone de la version 1.1.0, ou avec en argument son lot ZIP vérifié.
set -euo pipefail
cd "$(dirname "$0")/.."
commit=7988aa7dd039f175f9462d51afd377fd4be89894
assets=app/src/main/assets
manifest="$PWD/versions/atlas-1.1.0.sha256"
test "$(wc -l < "$manifest")" = 4099
if [[ $# -eq 1 ]]; then
    unzip -qn "$1" -d "$assets"
else
    if ! git cat-file -e "$commit^{commit}" 2>/dev/null; then
        git fetch --depth 1 origin refs/heads/atlas-1.1.0
    fi
    git archive "$commit" "$assets" | tar -x --skip-old-files
fi
(cd "$assets" && sha256sum --quiet --strict --check "$manifest")
echo "Les 4 099 fichiers de l’atlas correspondent au manifeste."
