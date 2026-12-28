"""Contrôle hors ligne du pont Android et de l’éclairage, avec Chromium et Pillow.

python3 tests/confluences.py [--promenade] [--memoire-2go] [--sortie verification]
"""
import argparse
from io import BytesIO
import json
import mimetypes
import os
from pathlib import Path
import time
from urllib.parse import unquote, urlsplit

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "app/src/main/assets/atlas"
HOST = "appassets.androidplatform.net"
HEADERS = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": (
        "default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; "
        "worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        "object-src 'none'; frame-src 'none'; base-uri 'none'"
    ),
}

# Seule l'horloge civile est fixée. L'animation progresse avec performance.now().
BRIDGE = """
const Calendar = window.Date;
window.Date = class extends Calendar {
  constructor(...a) {
    super(...(a.length ? a : [Calendar.UTC(2027,0,12,7,5)]))
  }
  static now(){return Calendar.UTC(2027,0,12,7,5)}
};
window.events = [];
window.Angers = {message: text => events.push(JSON.parse(text))};
window.lastEvent = key => events.filter(e=>e[0]===key).at(-1)?.[1];
window.fleet = all => {
  const count=events.length;
  carte('trams',all);
  return events.length>count ? lastEvent('fleet') : null
};
"""


def intercept(route):
    url = urlsplit(route.request.url)
    path = (ASSETS / unquote(url.path.lstrip("/"))).resolve()
    if url.scheme != "https" or url.netloc != HOST or ASSETS not in path.parents or not path.is_file():
        route.abort()
        return
    route.fulfill(path=path, headers=HEADERS,
                  content_type=mimetypes.guess_type(path.name)[0] or "application/octet-stream")


def difference(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def brightness(img):
    return ImageStat.Stat(img.convert("L")).mean[0]


def verify(page, output, promenade, deadline):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", intercept)
    page.add_init_script(BRIDGE)

    def remaining():
        ms = int(1000 * (deadline - time.monotonic()))
        if ms <= 0:
            raise TimeoutError("Délai global du scénario Confluences dépassé")
        return ms

    def until(expr, seconds=10):
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            remaining()
            if errors:
                raise AssertionError(errors)
            result = page.evaluate(expr)
            if result:
                return result
            page.wait_for_timeout(130)
        raise TimeoutError(expr)

    def picture(name):
        # Le worker de la vue 3D conserve la projection précédente pendant
        # le calcul. Attendre la première animation, puis la fin du calcul.
        page.evaluate("() => new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))")
        until("document.getElementById('status').hidden", 14)
        page.wait_for_timeout(180)
        raw = page.screenshot(path=output / f"confluences-{name}.png", timeout=remaining())
        img = Image.open(BytesIO(raw)).convert("RGB")
        return img.crop((16, 48, img.width - 16, img.height - 65))

    def lighting(mode, weather=(0, 0, 0, 0)):
        page.evaluate("v=>carte('ambiance',v)", [mode, *weather])
        until("document.body.style.getPropertyValue('--nuit')===" + ("'1'" if mode == "night" else "'0'"))
        until("document.getElementById('meteo').hidden===" + ("false" if any(weather) else "true"))

    page.goto(f"https://{HOST}/index.html", timeout=remaining())
    until("lastEvent('ready')", 24)
    page.evaluate("carte('settings',[true,false,{trams:true}]);carte('view',[[-.5597,47.47091],1.16,.16,.85,true])")
    until("lastEvent('center')?.[2]===true && document.getElementById('status').hidden", 18)
    fleet = until("fleet(true)", 15)
    assert fleet["date"] == "2027-01-12" and fleet["simulated"] and fleet["running"]
    assert len(fleet["trains"]) == 37
    assert {t["line"] for t in fleet["trains"]} >= {"A", "B", "C"}
    assert all(t["timestamp"] is None and 0 <= t["speed"] <= (t["limit"] or 0) for t in fleet["trains"])
    page.evaluate("carte('positions','%%%');carte('positions','CgR0')")
    assert page.evaluate("fleet(true).simulated && fleet(true).trains.length===37")
    page.evaluate("carte('positions',null)")
    assert page.evaluate("fleet(true).simulated")
    lighting("day")
    page.wait_for_timeout(1150)
    day = picture("jour")
    lighting("night")
    night = picture("nuit")
    lighting("day")
    restored = picture("retour-jour")
    lighting("day", (63, 2.4, 22, 100))
    assert page.evaluate("""() => {
        const c = document.getElementById('meteo');
        return c.getBoundingClientRect().width>300 && getComputedStyle(c).pointerEvents==='none' &&
          c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>0)
    }""")
    rain = picture("pluie")
    result = {
        "jour": round(brightness(day), 2), "nuit": round(brightness(night), 2),
        "ecart_jour_nuit": round(difference(day, night), 2),
        "ecart_retour_jour": round(difference(day, restored), 2),
        "ecart_pluie": round(difference(restored, rain), 2),
    }
    print("Différences de luminosité et de couleur", result, flush=True)
    assert result["jour"] > result["nuit"] + 10 and result["ecart_jour_nuit"] > 12
    assert result["ecart_retour_jour"] < result["ecart_jour_nuit"] * .45
    assert result["ecart_pluie"] > 1
    lighting("day")
    page.evaluate("carte('tilt',false)")
    until("lastEvent('center')?.[2]===false")
    plan = picture("plan")
    assert difference(plan, restored) > 3
    lighting("night")
    dark_plan = picture("plan-nuit")
    result["ecart_plan_jour_nuit"] = round(difference(plan, dark_plan), 2)
    assert result["ecart_plan_jour_nuit"] > 12 and brightness(dark_plan) < brightness(plan) - 10
    lighting("day")

    # L'horloge de la simulation doit progresser, même sans signal temps réel.
    current = page.evaluate("fleet(true)")
    assert current["seconds"] > fleet["seconds"]
    train = next(t for t in current["trains"] if t["status"] == "service" and t["speed"] > 10)
    assert train and train["tripId"]
    # Vérifier le contrat des fiches de rame et du suivi dans la vue native.
    assert page.evaluate("id=>fleet(id).trains[0].id", train["id"]) == train["id"]
    page.evaluate("carte('followTram','inconnue')")
    assert page.evaluate("fleet(false).follow===null")
    page.evaluate("id=>carte('followTram',id)", train["id"])
    tracked = until("fleet(false)")
    assert tracked["follow"] == train["id"] and len(tracked["trains"]) == 1
    until("lastEvent('center')?.[2]===true")
    until("document.getElementById('status').hidden")
    until("""() => {
        const [lon,lat] = lastEvent('center'), t = fleet(false).trains[0];
        return Math.hypot((t.lon-lon)*75250,(t.lat-lat)*111195)<55
    }""")
    assert page.locator("#panel").is_hidden()
    picture("rame")
    # Une manipulation manuelle déverrouille la caméra sans perdre l'identité.
    page.mouse.move(160, 340)
    page.mouse.down()
    page.mouse.move(161, 341)
    assert not page.evaluate("fleet(false).paused")
    page.mouse.move(235, 350, steps=3)
    page.mouse.up()
    paused = until("fleet(false).paused && fleet(false)")
    assert paused["follow"] == train["id"] and not paused["complete"]
    page.evaluate("id=>carte('followTram',[id,1,true,true])", train["id"])
    resumed = until("fleet(false).sequence===1 && fleet(false)")
    assert not resumed["paused"] and resumed["follow"] == train["id"]
    other = next(t for t in current["trains"] if t["id"] != train["id"])
    # L'application ne doit jamais poursuivre un numéro demandé en direct dans la simulation.
    page.evaluate("id=>carte('followTram',[id,2,false,false])", other["id"])
    assert page.evaluate("fleet(false).follow") == train["id"]
    page.evaluate("id=>carte('followTram',[id,3,true,false])", other["id"])
    assert page.evaluate("fleet(false).follow") == other["id"]
    page.evaluate("carte('followTram',[null,4,true,false])")
    assert page.evaluate("fleet(false).follow===null && fleet(false).trains.length===0")
    result["simulation"] = {"ligne": train["line"], "rame": train["id"], "date": fleet["date"]}
    if promenade:
        page.evaluate("carte('walk','ralliement')")
        until("lastEvent('walk') && document.getElementById('eye').width>320 && !document.getElementById('w-where').hidden", 20)
        lighting("night", (63, 1, 10, 90))
        assert page.evaluate("document.getElementById('viewport').contains(document.getElementById('meteo'))")
        picture("promenade")
        page.evaluate("carte('back')")
        until("lastEvent('walk')===false && !document.getElementById('walk').open")
        lighting("day")
        assert page.evaluate("document.getElementById('map').contains(document.getElementById('meteo'))")
    result["promenade"] = promenade
    assert not errors, errors
    (output / "confluences-controles.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print("Contrôles Confluences réussis", result["simulation"], flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--promenade", action="store_true")
    parser.add_argument("--memoire-2go", action="store_true",
                        help="Déclencher le fond initial allégé, comme sur une WebView à 2 Go.")
    parser.add_argument("--sortie", type=Path, default=ROOT / "verification")
    options = parser.parse_args()
    options.sortie.mkdir(exist_ok=True, parents=True)
    deadline = time.monotonic() + 65
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
                                     headless=True, args=["--enable-unsafe-swiftshader"])
        try:
            page = browser.new_page(viewport={"width": 390, "height": 740}, device_scale_factor=1,
                                    is_mobile=True, has_touch=True, locale="fr-FR", service_workers="block")
            if options.memoire_2go:
                page.add_init_script("Object.defineProperty(navigator,'deviceMemory',{value:2})")
            verify(page, options.sortie, options.promenade, deadline)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
