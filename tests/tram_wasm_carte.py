"""Contrôle du chargement réel index.html → reseau.js → tram.wasm sous Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import time
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "app/src/main/assets/atlas"


class Carte(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *a):
        pass

    def end_headers(self):
        self.send_header("Content-Security-Policy", "default-src 'self'; connect-src 'self'; "
                         "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:; "
                         "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; "
                         "frame-src 'none'; base-uri 'none'")
        super().end_headers()


with ThreadingHTTPServer(("127.0.0.1", 0), partial(Carte, directory=root)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
            page = browser.new_page(viewport={"width": 390, "height": 800})
            # Les exports ne sont ni remplacés ni simulés. Compter les appels
            # en déléguant chaque opération aux fonctions compilées du binaire.
            page.add_init_script("""
                window.compteurs = {}
                const natif = WebAssembly.instantiate
                WebAssembly.instantiate = async (...args) => {
                    const result = await natif(...args)
                    const e = result.instance?.exports
                    if (!e?.cadencer || !e?.repere) return result
                    const exports = {...e}
                    for(const k of ['voie','profil','cadencer','position','repere']){
                        exports[k] = (...a) => {
                            compteurs[k] = (compteurs[k] || 0) + 1
                            if(k === 'repere' && compteurs.repere === 1)
                                compteurs.init = [compteurs.voie,compteurs.profil,compteurs.cadencer]
                            return e[k](...a)
                        }
                    }
                    return {instance:{exports}, module: result.module}
                }
            """)
            page.set_default_timeout(120000)
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="domcontentloaded")
            deadline = time.monotonic() + 120
            while time.monotonic() < deadline:
                counts = page.evaluate("window.compteurs")
                if counts.get("repere", 0) >= 37:
                    break
                time.sleep(.25)
            else:
                raise RuntimeError(f"Tramway indisponible {counts}")
            paths, profiles, schedule = counts["init"]
            assert paths == 302 and profiles > 0 and schedule > 0, counts
            print(counts)
            browser.close()
    finally:
        server.shutdown()
