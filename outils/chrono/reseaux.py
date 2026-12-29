"""Plan autonome et paires de vues du moteur.

python3 outils/chrono/reseaux.py dossier eaux.ndjson --historique anciens_rendus
Le dossier contient entre-epoques/ (tests/cadrages_reseaux1925.json).
Les anciens rendus contiennent {avant,apres}-{reseaux,tram}/.
"""
from argparse import ArgumentParser
from base64 import b64encode
from io import BytesIO
from pathlib import Path
import json
import subprocess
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
            l['centre']=proj(l['centre'])
            if l['type']=='gare':
                l['points']=[l['centre']]
            else:
                l['points']=ligne([proj(p) for p in l['points']],1)
    assert len(trains)==7 and sum(l['type']=='tram' for l in trains['1925'])==5
    assert any(l['type']=='gare' for l in trains['1925'])
    place=json.loads((ATLAS/'ralliement-1925.js').read_text().split('place1925=',1)[1])
    anneau=[[proj(p) for p in place[i]['points']] for i in [0,2]]
    return dict(communes=communes,eau=eau,trains=trains,anneau=anneau)


def paires(data,cle,dossier,a,autre,b):
    # Une comparaison garde strictement le même centre, le zoom et la caméra.
    assert all(a[k]==b[k] for k in ['lat','lon','angle','zoom','volume'])
    assert a['vues'][0]['vue']==b['vues'][0]['vue']
    assert cle not in data['photos']
    data['centres'][cle]=proj([b['lon'],b['lat']])
    resultats=[]
    for racine,vue in [(dossier,a),(autre,b)]:
        with Image.open(racine/(vue['capture']+'.png')) as im:
            assert im.size==(560,520)
            flux=BytesIO()
            im.convert('RGB').save(flux,'WEBP',quality=89,method=4)
            resultats.append('data:image/webp;base64,'+b64encode(flux.getvalue()).decode())
    if resultats[0]==resultats[1]:
        data['identiques'].append(cle)
    data['photos'][cle]=resultats


def images(d,anciens,data):
    data.update(photos={},identiques=[],centres={})
    for theme,nb in [('reseaux',36),('tram',15)]:
        avant,apres=(anciens/(k+'-'+theme) for k in ('avant','apres'))
        liste,corrige=(json.loads((f/'controle.json').read_text()) for f in [avant,apres])
        assert len(liste)==len(corrige)==nb
        for a,b in zip(liste,corrige):
            assert (a['capture'],a['an'])==(b['capture'],b['an'])
            nom=a['capture']
            cle=nom if theme=='reseaux' else 'detail-'+nom+'-1900'
            paires(data,cle,avant,a,apres,b)
    dossier=d/'entre-epoques'
    vues={q['capture']:q for q in json.loads((dossier/'controle.json').read_text())}
    attendues=json.loads((ICI.parents[1]/'tests/cadrages_reseaux1925.json').read_text())
    for nom,point,an,zoom,angle in attendues:
        vue=vues[nom]
        assert ([vue['lon'],vue['lat']],vue['an'],vue['zoom'],vue['angle'])==(point,an,zoom,angle)
        if an==1925:
            ref=vues[nom.removesuffix('1925')+'1900']
            paires(data,nom,dossier,ref,dossier,vue)
    assert len(data['photos'])==71
    print(len(data['photos']),'paires. Images identiques après encodage',data['identiques'])


if __name__=='__main__':
    args=ArgumentParser(description=__doc__)
    args.add_argument('dossier',type=Path)
    args.add_argument('eaux',type=Path)
    args.add_argument('--historique',type=Path)
    options=args.parse_args()
    data=carte(options.eaux)
    images(options.dossier,options.historique or options.dossier,data)
    source=(ICI/'reseaux.html.in').read_text()
    rendu=options.dossier/'Reseaux.html'
    rendu.write_text(source.replace('/*DONNEES*/',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')))
    print(rendu,rendu.stat().st_size,'octets')
