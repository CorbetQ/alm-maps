#!/usr/bin/env python3
"""Teste l’export PDF depuis l’interface sur un émulateur CI, après tests/mobile.sh."""
from hashlib import sha256
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import unicodedata
import xml.etree.ElementTree as ET


APP = "fr.angersloire.carte"
PICKER = {"com.android.documentsui", "com.google.android.documentsui"}
PDF = Path("docs/versions/4.0.0-Tapisserie-de-l-Apocalypse.pdf")
FILENAME = "4.0.0-Tapisserie-de-l-Apocalypse.pdf"
DEST = "/sdcard/Download/" + FILENAME
OUTPUT = Path("verification")
REMOTE = f"/data/local/tmp/alc-rapports-{os.getpid()}.xml"
DOWNLOAD = "Télécharger le rapport Tapisserie de l’Apocalypse"
FOLDERS = ("Downloads", "Download", "Téléchargements")
SAVE = ("Save", "Enregistrer", "Sauvegarder")


def adb(*args, timeout=12):
    return subprocess.run(["adb", *args], check=True, capture_output=True,
                          timeout=timeout).stdout


def plain(text):
    text = unicodedata.normalize("NFKD", text.casefold())
    return re.sub("[^a-z0-9]+", " ", "".join(c for c in text if not unicodedata.combining(c))).strip()


def labels(node):
    return {plain(line) for attr in ("text", "content-desc")
            for line in node.get(attr, "").splitlines()}


def bounds(node):
    return tuple(map(int, re.findall(r"-?\d+", node.get("bounds", ""))))


def elements(tree, packages):
    for node in tree.iter("node"):
        if node.get("package") in packages and node.get("enabled") != "false":
            box = bounds(node)
            if len(box) == 4 and box[2] > box[0] and box[3] > box[1]:
                yield node


def find(tree, packages, *names):
    wanted = {plain(s) for s in names}
    return next((n for n in elements(tree, packages) if labels(n) & wanted), None)


def snapshot():
    # Effacer l'ancien relevé pour ne jamais toucher une cible issue de l'écran précédent.
    adb("shell", f"rm -f {REMOTE} && uiautomator dump {REMOTE}", timeout=20)
    return ET.fromstring(adb("exec-out", "cat", REMOTE))


def wait(description, condition, seconds=38):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        try:
            tree = snapshot()
            if condition(tree):
                return tree
        except (ET.ParseError, subprocess.SubprocessError):
            pass  # Un changement de fenêtre peut interrompre UIAutomator.
        time.sleep(0.6)
    raise RuntimeError(f"Écran ou commande introuvable — {description}")


def capture(name, tree):
    raw = adb("exec-out", "screencap", "-p")
    if not raw.startswith(b"\x89PNG\r\n\x1a\n") or raw[-8:-4] != b"IEND":
        raise RuntimeError("Capture Android incomplète")
    prefix = OUTPUT / ("rapports-" + name)
    prefix.with_suffix(".png").write_bytes(raw)
    # Les noms des autres fichiers du sélecteur n'ont pas à figurer dans le rapport XML.
    if any(n.get("package") == APP for n in tree.iter("node")):
        ET.ElementTree(tree).write(prefix.with_suffix(".xml"), encoding="utf-8")


def tap(node):
    left, top, right, bottom = bounds(node)
    adb("shell", "input", "tap", str((left + right) // 2), str((top + bottom) // 2))
    time.sleep(0.45)


def app_screen(label, proof=None):
    tree = wait(label, lambda t: find(t, {APP}, label) is not None)
    if proof:
        capture(proof, tree)
    return find(tree, {APP}, label)


def filename(tree):
    return next((n for n in elements(tree, PICKER)
                 if n.get("class") == "android.widget.EditText"
                 and n.get("text", "").strip() in (FILENAME, Path(FILENAME).stem)), None)


def keyboard_shown():
    state = adb("shell", "dumpsys", "input_method")
    return bool(re.search(rb"\bm(?:InputShown|IsInputViewShown)=true\b", state))


def choose_downloads():
    tree = wait("Nom proposé par Android", lambda t: filename(t) is not None)
    if keyboard_shown():
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        tree = wait("Nom après fermeture du clavier", lambda t: filename(t) is not None)
    if find(tree, PICKER, *FOLDERS) is None:
        # Sur API 33 le sélecteur s'ouvre parfois sur les documents récents.
        menu = find(tree, PICKER, "Show roots", "Show navigation drawer", "Open navigation drawer",
                    "Afficher les racines", "Ouvrir le volet de navigation", "Afficher les emplacements")
        if menu is None:
            # DocumentsUI localisé différemment, bouton de navigation à gauche de la barre.
            buttons = [n for n in elements(tree, PICKER)
                       if n.get("class") == "android.widget.ImageButton" and n.get("clickable") == "true"]
            if buttons:
                menu = min(buttons, key=lambda n: (bounds(n)[1], bounds(n)[0]))
        if menu is None:
            raise RuntimeError("Menu de navigation DocumentsUI introuvable")
        tap(menu)
        roots = wait("Dossier Téléchargements", lambda t: find(t, PICKER, *FOLDERS) is not None)
        tap(find(roots, PICKER, *FOLDERS))
    tree = wait("Enregistrement dans Téléchargements", lambda t:
                filename(t) is not None and find(t, PICKER, *FOLDERS) is not None
                and find(t, PICKER, *SAVE) is not None)
    capture("selecteur", tree)
    tap(find(tree, PICKER, *SAVE))


def check_return():
    # Ne pas dépendre de la durée d'une notification Android.
    confirm = ("OK", "Confirm", "Confirmer", "Allow", "Autoriser", "Continue", "Continuer", *SAVE)

    def confirmation(tree):
        return next((n for n in elements(tree, PICKER | {"android", "com.android.permissioncontroller",
                                                        "com.google.android.permissioncontroller"})
                     if n.get("resource-id", "").endswith((":id/button1", ":id/permission_allow_button"))
                     and labels(n) & {plain(s) for s in confirm}), None)

    tree = wait("Retour dans l’application", lambda t:
                find(t, {APP}, DOWNLOAD) is not None or confirmation(t) is not None)
    if find(tree, {APP}, DOWNLOAD) is None:
        tap(confirmation(tree))
    app_screen(DOWNLOAD, "retour")


def verify_bytes(expected):
    end = time.monotonic() + 28
    obtained = b""
    while time.monotonic() < end:
        try:
            obtained = adb("exec-out", "cat", DEST)
        except subprocess.SubprocessError:
            obtained = b""
        if obtained == expected:
            return obtained
        time.sleep(0.7)
    raise RuntimeError(f"Export PDF absent ou différent, {len(obtained)} octets lus sur {len(expected)} attendus")


def run():
    expected = PDF.read_bytes()
    if not expected.startswith(b"%PDF-"):
        raise RuntimeError("Référence du dépôt invalide")
    if adb("shell", f"if [ -e {DEST} ]; then echo exists; fi").strip():
        raise RuntimeError("Le fichier cible existe déjà. Utiliser un émulateur CI vierge.")
    tap(app_screen("Réglages"))
    tap(app_screen("Rapports de version", "reglages"))
    tap(app_screen(DOWNLOAD, "liste"))
    choose_downloads()
    check_return()
    obtained = verify_bytes(expected)
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    app_screen("Rapports de version")
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    tree = wait("Carte après le retour", lambda t:
                find(t, {APP}, "Réglages") is not None
                and find(t, {APP}, "Rechercher un lieu") is not None)
    capture("carte", tree)
    proof = (f"PDF du dépôt  {PDF}\nExport Android  {DEST}\n"
             f"Octets identiques  {len(obtained)}\nSHA-256  {sha256(obtained).hexdigest()}\n"
             "Retour aux rapports puis à la carte confirmé.\n")
    (OUTPUT / "rapports-export.txt").write_text(proof, encoding="utf-8")
    print(proof)


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True)
    try:
        run()
    except (RuntimeError, OSError, subprocess.SubprocessError) as exc:
        print(f"::error::{exc}", file=sys.stderr)
        try:
            tree = snapshot()
            if any(n.get("package") in PICKER | {APP} for n in tree.iter("node")):
                capture("echec", tree)
        except (RuntimeError, OSError, ET.ParseError, subprocess.SubprocessError):
            pass
        sys.exit(1)
    finally:
        try:
            adb("shell", "rm", "-f", REMOTE)
        except (OSError, subprocess.SubprocessError):
            pass
