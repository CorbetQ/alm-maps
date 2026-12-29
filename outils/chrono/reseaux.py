"""Plan hors ligne et couples de captures 3D du moteur. Utilisation : python3 outils/chrono/reseaux.py dossier_des_rendus eaux.ndjson"""
from base64 import b64encode
from io import BytesIO
from pathlib import Path
import json,sys,subprocess
from PIL import Image
from shapely.geometry import LineString
from relief import ATLAS,ICI,proj

def ligne(seq,pas=15):
    return [[round(x),round(y)] for x,y in LineString(seq).simplify(pas).coords]

def carte(eaux):
    sites=json.loads((ATLAS/'data/territoire.json').read_text())['cities']
    communes=[[c['name'],proj(c['center']),[ligne([proj(q) for q in r],24) for r in c['border'] if len(r)>2]] for c in sites]
    eau=[]
    for l in eaux.open():
        s,rings=json.loads(l)
        if s>12000:
            eau.append([ligne(r,10) for r in rings if len(r)>3])
    trains=json.loads(subprocess.check_output(['node',ICI/'visites.mjs','--traces']))
    for valeurs in trains.values():
        for l in valeurs:
            l['points']=ligne([proj(p) for p in l['points']],1)
            l['centre']=proj(l['centre'])
    return dict(communes=communes,eau=eau,trains=trains)

def paires(dossier,theme,nb):
    paires={}
    fichiers=['avant-'+theme,'apres-'+theme]
    avant,apres=(json.loads((dossier/k/'controle.json').read_text()) for k in fichiers)
    assert len(avant)==len(apres)==nb
    for a,b in zip(avant,apres):
        assert all(a[k]==b[k] for k in ['capture','lat','lon','angle','an','zoom','volume'])
        assert a['vues'][0]['vue']==b['vues'][0]['vue']
        nom=a['capture']
        clef=nom if theme=='reseaux' else 'detail-'+nom+'-1900'
        paires[clef]=[]
        for cle in fichiers:
            im=Image.open(dossier/cle/(nom+'.png'))
            flux=BytesIO()
            im.convert('RGB').save(flux,'JPEG',quality=94,subsampling=0,optimize=True)
            paires[clef].append('data:image/jpeg;base64,'+b64encode(flux.getvalue()).decode())
    return paires

if __name__=='__main__':
    d,eaux=map(Path,sys.argv[1:])
    data=carte(eaux)
    data['photos']=paires(d,'reseaux',36)|paires(d,'tram',15)
    plans=json.loads((d/'places'/'controle.json').read_text())
    for i,angle in [(0,''),(2,'bis')]:
        assert plans[i]['vues'][0]['vue']==plans[i+1]['vues'][0]['vue']
        data['photos']['place'+angle]=['data:image/png;base64,'+b64encode((d/'places'/('place'+date+angle+'.png')).read_bytes()).decode() for date in ('1900','1925')]
    source=(ICI/'reseaux.html.in').read_text()
    (d/'Reseaux.html').write_text(source.replace('/*DONNEES*/',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')))
