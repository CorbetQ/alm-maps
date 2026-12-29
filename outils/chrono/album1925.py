"""Album autonome. Requiert les deux captures Chromium avec la même caméra."""
import base64,csv,json,sys,io
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2]
z=Path(sys.argv[1])
docs=root/'versions/controles/Epoques'
images=root/'app/src/main/assets/chrono/bourgs1925'

def fichier(f):
    return 'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode()

def rendu(f):
    out=io.BytesIO()
    with Image.open(f) as im: im.save(out,'WEBP',quality=93,method=5)
    return 'data:image/webp;base64,'+base64.b64encode(out.getvalue()).decode()

def controle(d):
    return {i['capture']:i for i in json.loads((z/d/'controle.json').read_text())}

a,b=controle('avant-visites'),controle('visites')
villes=json.loads((images/'index.json').read_text())
compte={r['insee']:r for r in csv.DictReader((docs/'Couverture1925.csv').read_text().splitlines(),delimiter=';')}
assert len(a)==len(b)==len(villes)==len(compte)==29
for v in villes:
    c=v['code']
    m=compte[c]
    assert a[c]['vues'][0]['vue']==b[c]['vues'][0]['vue']
    assert a[c]['an']==b[c]['an']==1925
    v.update(avant=rendu(z/'avant-visites'/(c+'.png')),apres=rendu(z/'visites'/(c+'.png')),
        photo=fichier(images/(c+'.webp')),lat=b[c]['lat'],lon=b[c]['lon'],
        datees=int(m['1925_dates']),estimees=int(m['1925_estimes']))
villes.sort(key=lambda t:t['nom'])
modele=Path(__file__).with_name('album1925.html.in').read_text()
(z/'Communes.html').write_text(modele.replace('__VILLES__',json.dumps(villes,ensure_ascii=False).replace('</','<\\/')))
print(len(villes),'communes dans',z/'Communes.html')
