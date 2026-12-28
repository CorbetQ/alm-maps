"""Rejouer les vues survol réelles. Chromium et Playwright, sans réseau extérieur."""
import argparse
import mimetypes
import struct
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("sortie", type=Path)
parser.add_argument("--chromium", default="/usr/bin/chromium")
args = parser.parse_args()
args.sortie.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parents[1] / "app/src/main/assets/atlas"
scenes = {
    "quai": [-326, -546, 6, .8, -.52],
    "ice": [412, -1060, 4, .72, .24],
    "chateau": [-266, 74, 2, .95, -.22],
    "nuit": [-35, -185, 2.1, .96, .4],
}
saved = {k: Event() for k in scenes}

# Le clic de capture est envoyé après stabilisation au même worker qui a rendu
# la carte. Aucune temporisation de transport ne peut décaler la paire de vues.
hook = b"""
import {paquetSurvol} from './paquet-survol.js'
let packet
if(typeof window==='undefined')addEventListener('message',e=>{
    if(!e.data.captureSurvol)return
    e.stopImmediatePropagation()
    fetch('/'+e.data.captureSurvol,{method:'POST',body:packet})
})
export function projeterSurvol(...a){
    packet=paquetSurvol(...a)
    return raster(...a)
}
function raster("""

class Source(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        dst = self.path[1:]
        n = int(self.headers.get("content-length", 0))
        if dst not in scenes or n < 32 or n > 64*1024*1024:
            return self.send_error(400)
        (args.sortie / (dst+".model")).write_bytes(self.rfile.read(n))
        saved[dst].set()
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        path = unquote(urlsplit(self.path).path[1:])
        p = (root / path).resolve()
        if root.resolve() not in p.parents or not p.is_file():
            return self.send_error(404)
        data = p.read_bytes()
        if path == "survol-raster.js":
            data = data.replace(b"export function projeterSurvol(", hook)
        if path == "mobile.js":
            data = data.replace(b'const bridge=window.Angers',
                                b'window.mm=map;window.wgs=wgs;const bridge=window.Angers')
        self.send_response(200)
        self.send_header("Content-type", mimetypes.guess_type(p.name)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


server = ThreadingHTTPServer(("127.0.0.1", 0), Source)
Thread(target=server.serve_forever, daemon=True).start()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium, headless=True)
    p = browser.new_page(viewport=dict(width=390, height=625), device_scale_factor=1.7,
                         is_mobile=True, has_touch=True, locale="fr-FR", timezone_id="Europe/Paris")
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script("""window.Angers={message:()=>{}}
      const original=Date
      window.Date=class extends original{
        constructor(...a){super(...(a.length?a:['2026-06-10T14:00:00+02:00']))}
        static now(){return +new Date()}
      }""")
    p.set_default_timeout(120000)
    p.goto("http://127.0.0.1:%s/index.html" % server.server_port)
    ready = ("window.mm&&mm.transit&&mm.rendered3D&&!mm.model.job&&mm.model.view&&"
             "Math.abs(mm.X-mm.model.view.x)<.01&&!mm.model.loading&&!mm.streets.pending")
    p.wait_for_function(ready)
    print("Chromium", browser.version, flush=True)
    p.evaluate('carte("settings",[true,false,{trams:true}]);carte("ambiance",["day",0,0,0,0])')
    for name, pt in scenes.items():
        if name == "nuit":
            p.evaluate('carte("ambiance",["night",0,0,0,0])')
        p.evaluate('v=>{carte("view",[wgs(v),v[2],v[4],v[3],true])}', pt)
        p.wait_for_function(ready)
        p.wait_for_timeout(500)
        p.wait_for_function(ready+"&&mm.model.key===mm.model.viewKey()")
        info = p.evaluate('k=>{mm.model.worker.postMessage({captureSurvol:k});return mm.model.detailStats}',name)
        assert saved[name].wait(20), name
        with (args.sortie / (name+".model")).open("rb") as model:
            magic, w, h, count, textures, mask, night, words = struct.unpack("<6IfI", model.read(32))
        assert count == info["triangles"] and textures == info["images"] and magic == 0x31564C41
        assert night == int(name == "nuit")
        print(name, w, h, count, textures, night, flush=True)
    browser.close()
    assert not errors, errors
