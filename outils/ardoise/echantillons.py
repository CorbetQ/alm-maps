"""Planche à partir des fonctions de dessin livrées sur Android."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
atlas = root / 'app/src/main/assets/atlas'
def source(route):
    name = route.request.url.split('/')[-1]
    if not name:
        return route.fulfill(content_type='text/html', body='''<!doctype html><meta charset="utf-8">
<style>@font-face{font-family:Atlas;src:url(sans.woff2);font-weight:100 1000}
*{box-sizing:border-box}body{margin:0;padding:40px 48px;background:#f7f6f1;color:#122f3d;font:18px Atlas,sans-serif}
header,footer,article div{display:flex;align-items:center;justify-content:space-between}
header{font-weight:760;color:#07695e;letter-spacing:2px;font-size:15px}
h1{font-size:45px;font-weight:770;margin:18px 0 2px;letter-spacing:-1.6px}
p{margin:0 0 26px;color:#51636d}main{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
canvas{display:block;width:100%}article div{margin-top:7px;font-size:19px;font-weight:740}
article small,footer{font-weight:500;font-size:15px;color:#536975}
h2{font-size:28px;letter-spacing:-.7px;margin:29px 0 15px;border-top:1px solid #bfd0cb;padding-top:20px}
footer{margin-top:23px;border-top:1px solid #bfd0cb;padding-top:16px}</style>
<header><span>ANGERS LOIRE CARTE</span><span>LES ARDOISIÈRES</span></header>
<h1>Les matières de la métropole</h1>
<p>Les neuf reliefs créés dans Blender, appliqués aux couleurs de référence de la carte.</p>
<main id="matiere"></main><h2>Assemblages de façades</h2><main id="facade"></main>
<footer><span>Exemples de styles dessinés par le moteur de la carte.</span><span>Blender 4.3 · Trame métrique</span></footer>''')
    if name == 'sans.woff2':
        return route.fulfill(path=atlas/'fonts'/name, content_type='font/woff2')
    assert name.endswith('.js')
    return route.fulfill(path=atlas/name,content_type='text/javascript')

with sync_playwright() as pw:
    with pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True) as browser:
        p = browser.new_page(viewport={'width':1180,'height':1150})
        p.route('**/*',source)
        p.goto('http://127.0.0.1/')
        p.evaluate("""async()=>{
         const {tuileCanvas,enrobe}=await import('./parements.js')
         const {peindre}=await import('./architecture.js')
         const {styles}=await import('./styles-angers.js')
         function ligne(stage,label,h,rem){
          const article=document.createElement('article')
          const canvas=document.createElement('canvas')
          canvas.width=346;canvas.height=h
          article.append(canvas)
          const txt=document.createElement('div')
          txt.innerHTML=label+'<small>'+rem+'</small>'
          article.append(txt);document.getElementById(stage).append(article)
          return canvas.getContext('2d')
         }
         const rows=[
          ['ardoise','Ardoise',0x506383],['tuile','Tuile',0xbd7452],['zinc','Zinc à joints debout',0xa0adb3],
          ['tuffeau','Tuffeau',0xedd9b9],['enduit','Enduit',0xf3e8d6],['schiste','Schiste',0x818698],
          ['bardage','Bardage métallique',0xb2bcc0],['bois','Lames de bois',0xd4a374],['enrobe','Enrobé',0x84939f]
         ]
         for(const [name,label,rgb] of rows){
          const road=name==='enrobe',c=ligne('matiere',label,148,road?'12 m':'3,20 m')
          if(road){c.scale(256/12,256/12);c.fillStyle=enrobe(c)}
          else c.fillStyle=c.createPattern(tuileCanvas(name,rgb),'repeat')
          c.fillRect(0,0,346,148)
          if(c.getImageData(0,0,1,1).data[3]!==255)throw Error('Échantillon vide')
         }
         for(const [id,label] of [[15,'Maison de bourg'],[17,'Maison de schiste'],[34,'Collectif à parement bois']]){
          const c=ligne('facade',label,225,'Style '+id),s=styles[id]
          peindre(c,346,225,s.mur,s,3,2,true,false,null,null,9.6,6.4,true)
         }
         await document.fonts.ready
        }""")
        p.locator('body').screenshot(path=root/'docs/ardoise/Parements.png')
