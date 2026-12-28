"""Contrôler le contenu natif des APK complète et légère, ou du répertoire local."""
from pathlib import Path
import sys
import zipfile

MAIN = Path(__file__).resolve().parents[1] / "app/src/main"
ABI = {"armeabi-v7a": 40, "arm64-v8a": 183, "x86": 3, "x86_64": 62}
API = {
    "carte": {"GpuAtlas": "create dispose receive window"},
    "services": {
        "ChronoNative": "indexer projeter",
        "ApplicationNative": ("action cadrage commande disposition geste guidage panneaux "
                              "position problemeTrajet projeter reception retour rotation "
                              "toucher transition zoom"),
        "AnnuaireNatif": "chercher identifier ouvrir pointer",
        "CruesNatives": "courbe tester",
        "DirectIrigo": "extraire",
        "IrigoNatif": "choisir",
        "GuidageNatif": "projeter",
        "RoutageNatif": "chercher",
        "TuileNative": "decoder",
    },
    "lac": {"LacGL": "compatible draw prepare"},
}
MODULES = ["geometrie", "survol", "finition", "libelles", "tram/tram", "voirie", "perspective"]


def verifier(lire):
    for abi, machine in ABI.items():
        for lib, classes in API.items():
            path = f"lib/{abi}/lib{lib}.so"
            code = lire(path)
            assert code[:4] == b"\x7fELF" and int.from_bytes(code[18:20], "little") == machine, path
            for classe, methodes in classes.items():
                for methode in methodes.split():
                    symbole = f"Java_fr_angersloire_carte_{classe}_{methode}"
                    assert symbole.encode() + b"\0" in code, (path, symbole)
    for module in MODULES:
        path = f"assets/atlas/{module}.wasm"
        wasm = lire(path)
        assert wasm.startswith(b"\0asm\1\0\0\0") and wasm == (MAIN / path).read_bytes(), path
    assert lire("assets/atlas/relief-autonome.js") == (MAIN / "assets/atlas/relief-autonome.js").read_bytes()
    print("4 architectures, 12 bibliothèques, 7 modules Wasm et worker autonome vérifiés.")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        verifier(lambda path: (MAIN / path.replace("lib/", "jniLibs/", 1)).read_bytes())
    for apk in sys.argv[1:]:
        print(Path(apk).name)
        with zipfile.ZipFile(apk) as archive:
            verifier(archive.read)
