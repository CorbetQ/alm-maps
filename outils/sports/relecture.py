"""Reprendre les cadrages publiés avec contrôle SHA-256 avant un nouvel export."""
from sources import get,cache,DOC,ThreadPoolExecutor,hashlib,xy,json
import csv
def lire(r):
    k=r['reference']
    if not k.isalnum():raise ValueError(k)
    img=cache/(k+'.jpg')
    if not get(r['url'],img)or hashlib.sha256(img.read_bytes()).hexdigest()!=r['sha256']:
        raise RuntimeError(f"Image indisponible ou renouvelée {k}")
    x,y=xy(float(r['longitude']),float(r['latitude']))
    if r['type']=='BD ORTHO':
        # Les bornes en Web Mercator fournissent le centre exact sans arrondi WGS84.
        from urllib.parse import urlparse,parse_qs
        from contexte import local
        a,b,c,d=map(float,parse_qs(urlparse(r['url']).query)['BBOX'][0].split(','))
        x,y=local((a+c)/2,(b+d)/2)
    item=dict(x=round(x,3),y=round(y,3),author=r['auteur'],license=r['licence'],date=r['date'],url=r['url'],sha256=r['sha256'])
    (cache/(k+'.json')).write_text(json.dumps(item))
if __name__=='__main__':
    with (DOC/'vues.csv').open()as f,ThreadPoolExecutor(max_workers=3)as workers:
        list(workers.map(lire,csv.DictReader(f)))
