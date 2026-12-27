"""Contrôle du chemin des pages documentaires vers la promenade sous Chromium."""
from pathlib import Path
import mimetypes,urllib.parse
from playwright.sync_api import sync_playwright
atlas=Path(__file__).resolve().parents[2]/'app/src/main/assets/atlas'
origin='https://appassets.androidplatform.net'
def handle(r):
    url=urllib.parse.urlparse(r.request.url)
    f=atlas/(urllib.parse.unquote(url.path[1:]) or 'index.html')
    if not url.netloc=='appassets.androidplatform.net' or not f.is_file() or atlas not in f.resolve().parents:
        print('Absent',url.path); r.abort();return
    csp="default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'"
    r.fulfill(path=f,content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream',
        headers={'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff'})
if __name__=="__main__":
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':390,'height':790},has_touch=True,is_mobile=True,locale='fr-FR')
    page.route('**/*',handle)
    errs=[]
    def until(expr,timeout):
        for step in range(timeout//200):
            if page.evaluate(expr):return
            page.wait_for_timeout(200)
        raise TimeoutError(expr)
    page.on('pageerror',lambda e: errs.append(str(e)))
    page.goto(origin+'/data/regards/sources.html')
    print(page.title(),page.locator('h1').first.inner_text())
    page.goto(origin+'/comparaison.html')
    until('document.getElementById("visit").href.includes("?rue=")',timeout=45000)
    url=page.locator('#visit').evaluate('el=>el.href')
    assert url.startswith(origin+'/?rue=')
    print(page.title(), url)
    page.add_init_script('window.events=[];window.Angers={message:s=>events.push(JSON.parse(s))}')
    page.goto(url)
    until('document.getElementById("walk").open && document.getElementById("eye").width>340 && !document.getElementById("w-where").hidden',timeout=90000)
    page.evaluate("carte('back')")
    page.locator('#walk').wait_for(state="hidden")
    assert not errs,errs
    print('Promenade et retour en carte réussis.')
    b.close()
