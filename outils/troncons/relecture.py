"""Restituer les clichés répertoriés. Ne pas remplacer une vue si son contenu a changé."""
from photos import get
from reseau import *
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import csv

def relire(row):
    img=cache/row['fichier']
    if not get(row['url'],img) or sha256(img.read_bytes()).hexdigest()!=row['sha256']:
        raise RuntimeError(f"Image indisponible ou renouvelée : {img.name}")
    x,y=xy(float(row['longitude']),float(row['latitude']))
    r=dict(type=row['type'],x=x,y=y,url=row['url'],name=img.name,sha256=row['sha256'])
    if row['type']=='IGN':
        # Reconstituer le centre exact sans arrondir les coordonnées.
        from photos import portions
        r['x'],r['y']=dict(portions(row['segment']))[img.stem]
        r['step']=230/1536
    else:
        r.update(id=img.stem,author=row['auteur'],licence=row['licence'],date=row['date'],
                 a=row['azimut_deg'],precision=row['precision_annoncee_m'])
        r.update(x=round(x,3),y=round(y,3))
    return row['segment'],r

if __name__=='__main__':
    pics={k:[] for k in segments}
    with (DOC/'photos.csv').open() as source, ThreadPoolExecutor(max_workers=3) as pool:
        for k,r in pool.map(relire,csv.DictReader(source)):
            pics[k].append(r)
    for k,vs in pics.items():
        (cache/(k+'.json')).write_text(json.dumps(vs))
    (cache/'choix.json').write_text(json.dumps(pics,ensure_ascii=False))
