"""Worker du relief hors connexion, y compris si le worker ne peut pas faire de fetch."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'app/src/main/assets/atlas'
CSP = (ROOT / 'app/src/main/java/fr/angersloire/carte/CarteView.kt').read_text().split(
    '"Content-Security-Policy" to "')[1].split('"')[0]
APP = 'appassets.androidplatform.net'
CHECK = """async () => {
 const logs=[]
 window.Angers={message:s=>logs.push(JSON.parse(s)[1])}
 const {Paysage}=await import('./paysage.js')
 const map={layers:{light:true},notice(){},redraw(){}}
 const p=new Paysage(map)
 p.load=()=>{} // ne pas charger les tuiles dans ce test
 await p.illustrate()
 if(!p.worker)throw Error('worker absent '+logs)
 const args={furniture:[],works:[],W:32,H:32,T:36,s:1,
 src:new Uint8ClampedArray(32*36*4).fill(197),sx:16,sy:18,
 m:{ca:1,sa:0,cp:1,sp:0,s:1,layers:{},X:0,Y:0},photo:false,
 rect:[-16,-18,16,18],feat:[],F:{},materials:false}
 const local=await p.raster(args)
 const resultat=await new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('pas de résultat '+logs)),6000)
   p.worker.addEventListener('error',e=>fail(Error(e.message)))
   p.worker.addEventListener('message',({data})=>{
     if(data.choix)return
     clearTimeout(timer)
     if(data.error)fail(Error(data.error))
     else ok(data)
   })
   p.worker.postMessage({vulkan:true,args,
     update:{heights:[],gridKeys:[],surfaces:[],discard:[],mesh:[]}})
 })
 p.worker.terminate()
 if(!resultat.pix?.some(x=>x))throw Error('image vide')
 for(const k of ['pix','depth','pick']){
   if(resultat[k].length!==32*32||resultat[k].some((x,i)=>x!==local[k][i]))throw Error('écart '+k)
 }
 return logs
}"""


def essai(browser, host, absents, attendu):
    with browser.new_context() as context:
        def interception(route):
            uri = urlparse(route.request.url)
            assert uri.hostname == host
            path = uri.path.lstrip('/')
            if path == 'atlas/test.html':
                return route.fulfill(content_type='text/html', body='<!doctype html>',
                                     headers={'Content-Security-Policy': CSP})
            fichier = ASSETS.parent / path
            assert ASSETS in fichier.resolve().parents
            if not fichier.is_file() or fichier.name in absents:
                return route.fulfill(status=404, body='indisponible')
            return route.fulfill(path=fichier, content_type=mimetypes.guess_type(path)[0])
        context.route('**/*', interception)
        page = context.new_page()
        page.on('console', lambda message: print(message.text[:200]))
        workers = []
        page.on('worker', lambda w: workers.append(w.url))
        page.goto('https://' + host + '/atlas/test.html')
        logs = page.evaluate(CHECK)
        assert len(workers) == 1, workers
        if attendu:
            assert workers[0].startswith('blob:'), workers
            assert any('worker autonome actif · WASM ' + attendu in s for s in logs), logs
        else:
            assert workers[0].endswith('/relief-worker.js'), workers
        print(host, absents, workers, logs)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
                                     args=['--no-sandbox'])
        essai(browser, APP, [], '2/2')
        essai(browser, APP, ['survol.wasm', 'finition.wasm'], '0/2')
        essai(browser, APP, ['relief-autonome.js'], None)
        essai(browser, 'localhost', [], None)
        browser.close()
