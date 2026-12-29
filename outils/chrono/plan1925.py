"""Plan de couverture en projection Web Mercator, calé sur les cellules du terrain."""
from pathlib import Path
import math,json,sys,base64,io,shutil
import numpy as np
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
z=Path(sys.argv[1])
root=Path(__file__).resolve().parents[2]
villes=json.loads((root/'app/src/main/assets/atlas/data/territoire.json').read_text())['cities']
doc=root/'versions/controles/Epoques'
dates={v['code']:v['date'] for v in json.loads((doc/'Temoins1925.json').read_text())}
src=np.load(z/'terres/calage.npz')
y=src['val'].astype(float)
h,w=y.shape
x0,y0=float(src['x0'])*64,float(src['y0'])*64
def uv(p):
    lon,lat=p
    return (lon+180)/360*2097152-x0,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*1048576-y0
def chemin(r):
    return 'M'+' '.join('%.1f,%.1f'%uv(p)for p in r)+'Z'
couleur=np.stack([y+44,y+24,y-12,255*(y>20)],axis=2).clip(0,255).astype('uint8')
limites=Image.new('1',(w,h))
dessin=ImageDraw.Draw(limites)
for c in villes:
    for r in c['border']:
        if len(r)>2:dessin.polygon([uv(pt)for pt in r],fill=1)
alm=np.asarray(limites).astype(bool)
pas=(40075016.6856*math.cos(math.radians(47.47))/2097152)**2/1e6
def fmt(v):
    return f'{v:.2f}'.replace('.',',')
def mesure(m):
    return fmt((m&alm).sum()*100/alm.sum())
apres=y>20
legende='Les photos en sépia couvrent '+mesure(apres)+' % du territoire. Le gris indique les secteurs sans cliché recalé.'
if len(sys.argv)>2:
    ref=np.load(Path(sys.argv[2])/'terres/calage.npz')
    assert all(src[k]==ref[k]for k in ('x0','y0'))
    ancien=ref['val']>20
    plus=apres&~ancien
    moins=ancien&~apres
    print('Avant, après, gains et pertes en km²',*(fmt((m&alm).sum()*pas) for m in (ancien,apres,plus,moins)))
    couleur[plus]=[0,135,118,255]
    couleur[moins]=[162,48,36,255]
    legende=('Sépia · 4.0.0 ('+mesure(ancien)+' %) &nbsp; <b style="color:#006654;border:none;font-size:18px">Vert · +'+fmt((plus&alm).sum()*pas)+' km²</b> &nbsp; Total · '+mesure(apres)+' % &nbsp; Gris · sans photo recalée de ces vols')
    if (moins&alm).any():legende+=' &nbsp; Rouge · perte'
out=io.BytesIO()
Image.fromarray(couleur).save(out,'PNG')
img=base64.b64encode(out.getvalue()).decode()
formes=''.join('<path d="'+chemin(r)+'"/>'for c in villes for r in c['border'] if len(r)>2)
ax,ay=zip(*(uv(p)for c in villes for r in c['border'] for p in r))
mx,my=min(ax)-45,min(ay)-45
W,H=max(ax)-mx+45,max(ay)-my+45
vue=f'<svg width="972" height="920" viewBox="{mx} {my} {W} {H}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="formes">{formes}</clipPath></defs><g fill="#e1e4dc">{formes}</g><image width="{w}" height="{h}" href="data:image/png;base64,{img}" clip-path="url(#formes)"/><g stroke="#425657" stroke-width="2.5" fill="none">{formes}</g>'
notices=''
for i,v in enumerate(sorted(villes,key=lambda v:v['name'])):
    code=v['code']
    remplissage='#f8fbf5' if dates[code].endswith('1949') else '#005849'
    encre='#153734' if dates[code].endswith('1949') else 'white'
    X,Y=uv(v["center"])
    if code=="49329":X-=32;Y-=22
    if code=="49028":X+=18;Y+=18
    vue+=f'<circle cx="{X}" cy="{Y}" r="49" stroke="#15453c" stroke-width="4" fill="{remplissage}"/><text x="{X}" y="{Y+17}" fill="{encre}" text-anchor="middle" font-family="DejaVu Sans" font-size="46" font-weight="bold">{i+1}</text>'
    notices+=f'<li><b style="color:{encre};background:{remplissage}">{i+1}</b>{v["name"]}</li>'
bar=5000/(40075016.6856*math.cos(math.radians(47.47))/2097152)
vue+=f'<path d="M {mx+40},{my+H-120} v30 h{bar} v-30" fill="none" stroke="#183735" stroke-width="7"/><text x="{mx+40+bar/2}" y="{my+H-20}" text-anchor="middle" font-family="DejaVu Sans" font-size="54">5 km</text></svg>'
html='''<!doctype html><html lang="fr"><meta charset="utf-8"><style>
body{background:#f8f7ef;color:#143534;margin:0;padding:40px 38px 30px;font:20px/1.5 "DejaVu Sans"}
h1{font:700 53px/1.1 'DejaVu Serif';margin:12px 0 15px;letter-spacing:-1.6px}
aside{font-size:18px;text-transform:uppercase;letter-spacing:.13em;color:#006054;font-weight:bold}
h2{font-size:18px;color:#425657;margin:0;font-weight:400}
article{display:flex;align-items:center;margin-top:8px;gap:14px}
ul{list-style:none;padding:0 0 0 21px;border-left:1px solid #aeb8af;margin:0;font-size:16px}
li{display:flex;align-items:center;height:31px;gap:10px;white-space:nowrap}b,em{width:24px;line-height:24px;border:1px solid #15453c;border-radius:20px;text-align:center;font-size:13px}
footer{padding-top:14px;border-top:1px solid #aeb8af;font-size:16px;color:#455654}
</style><aside>Angers Loire Carte &nbsp; / &nbsp; 1925 &nbsp; · &nbsp; Sources IGN</aside>
<h1>Les vues aériennes de 1923 et 1926</h1>
<h2>'''+legende+'''</h2>
<h2>Pour chaque commune, un numéro indique la date de la photo présentée dans l’album. &nbsp; <span style="color:#005849">● 1923 ou 1926</span> &nbsp; ○ Juin 1949</h2>
<article>'''+vue+'<ul>'+notices+'</ul></article><footer>Nord en haut &nbsp; · &nbsp; Limites communales actuelles &nbsp; · &nbsp; © IGN, missions 1522-0391, 1522-0401 et 1522-0411 &nbsp; · &nbsp; Calage indicatif</footer></html>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("chromium"))
    page=browser.new_page(viewport={'width':1400,'height':1040},offline=True)
    page.set_content(html)
    page.screenshot(path=z/'Couverture-1925.jpg',quality=96,full_page=True)
    browser.close()
