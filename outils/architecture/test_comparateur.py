"""Contrôle du comparateur avec Playwright Python et Chromium.

Exécution hors connexion par défaut. L’option --panoramax essaie également
deux serveurs de photographies à partir de la sélection du formulaire.
"""
import argparse
import shutil
from playwright.sync_api import sync_playwright
from catalogue import DOCS, catalogue


def controle(page, reseau):
    demandes = []
    erreurs = []
    page.on("pageerror", lambda exc: erreurs.append(str(exc)))
    page.on("request", lambda r: demandes.append(r.url) if r.url.startswith("http") else None)
    page.set_content((DOCS / "comparateur.html").read_text())
    styles = catalogue()
    assert page.locator("#style option").count() == len(styles)
    for s in styles:
        page.select_option("#style", str(s["id"]))
        assert page.locator("#titre").text_content() == s["nom"]
        assert page.locator("#vues button").count() == len(s["photos"])
        assert page.locator("#rendu").evaluate(
            "async el => {await el.decode();return [el.naturalWidth,el.naturalHeight]}"
        ) == [640, 480]
        assert page.locator("#source").get_attribute("href") == s["refs"][0]
    page.click("#suivant")
    assert page.locator("#style").input_value() == "1"
    page.click("#precedent")
    assert page.locator("#style").input_value() == "50"
    page.click("#resume")
    assert page.locator("#grille button").count() == 50
    for largeur in (320, 375, 410, 580, 735, 810, 994, 1080, 1200, 1440):
        page.set_viewport_size({"width": largeur, "height": 780})
        assert page.locator("html").evaluate("el=>el.scrollWidth") <= largeur
    page.click('[data-type="commerce"]')
    page.select_option("#commune", "Trélazé")
    assert page.locator("#style option").count() == 1
    assert page.locator("#precedent").is_disabled()
    assert page.locator("#suivant").is_disabled()
    page.click('[data-type="maison"]')
    page.select_option("#commune", "")
    assert page.locator("#style option").count() == 20
    assert not demandes and not erreurs
    print("50 maquettes décodées, 10 largeurs, filtres et navigation sans appel réseau.")
    if reseau:
        page.select_option("#style", "1")
        page.click("#charger")
        page.locator("#photo").wait_for(state="visible")
        assert "panoramax.ign.fr" in page.locator("#source").get_attribute("href")
        page.uncheck("#enligne")
        page.select_option("#style", "11")
        page.locator("#vues button").nth(3).click()
        page.click("#charger")
        page.locator("#photo").wait_for(state="visible")
        assert "panoramax.openstreetmap.fr" in page.locator("#source").get_attribute("href")
        assert not erreurs, erreurs
        print("Perspectives chargées depuis Panoramax IGN et OSM France.")


if __name__ == "__main__":
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--panoramax", action="store_true")
    args = options.parse_args()
    with sync_playwright() as runtime:
        navigateur = runtime.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            controle(navigateur.new_page(), args.panoramax)
        finally:
            navigateur.close()
