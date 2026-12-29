"""Surface indicative des photographies recalées, par commune actuelle."""
from pathlib import Path
import math,json,sys
import numpy as np
from PIL import Image,ImageDraw
racine=Path(__file__).resolve().parents[2]
villes=json.loads((racine/'app/src/main/assets/atlas/data/territoire.json').read_text())['cities']
doc=racine/'versions/controles/Epoques'
dates={v['code']:v['date'] for v in json.loads((doc/'Temoins1925.json').read_text())}
src=np.load(Path(sys.argv[1])/'terres/calage.npz')
calage=src['val']>20
h,w=calage.shape
x0,y0=float(src['x0'])*64,float(src['y0'])*64
def uv(p):
    lon,lat=p
    return (lon+180)/360*2097152-x0,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*1048576-y0
resultats=['code;commune;surface_km2;recalage_km2;part_pourcent;temoin']
union=np.zeros_like(calage)
pas=(40075016.6856*math.cos(math.radians(47.47))/2097152)**2/1e6
for v in villes:
    limites=Image.new('1',(w,h))
    dessin=ImageDraw.Draw(limites)
    for r in v['border']:
        if len(r)>2:dessin.polygon([uv(pt)for pt in r],fill=1)
    secteur=np.asarray(limites).astype(bool)
    union|=secteur
    total=secteur.sum()
    part=(secteur&calage).sum()
    assert total>0
    resultats.append(';'.join([v['code'],v['name'],f'{total*pas:.2f}',f'{part*pas:.2f}',f'{part*100/total:.2f}',dates[v['code']]]))
(doc/'CouverturePhotos1925.csv').write_text('\n'.join(resultats)+'\n')
parts={r.split(';')[0]:r.split(';')[4].replace('.',',') for r in resultats[1:]}
(racine/'app/src/main/assets/chrono/couverture1925.json').write_text(json.dumps(parts,indent=1)+'\n')
print('km² totaux, couverts et pourcentage', [round(float(i),2)for i in [union.sum()*pas,(union&calage).sum()*pas,(union&calage).sum()*100/union.sum()]])
