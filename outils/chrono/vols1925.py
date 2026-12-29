"""Catalogue IGN et sélection de clichés aériens de l'entre-deux-guerres."""
import pathlib,sys,json,io,requests
from urllib import parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageOps
from shapely.geometry import Point,Polygon,shape
from shapely.ops import unary_union
from relief import ATLAS
def catalogue(z):
    f=z/'ign1923.json'
    params=dict(SERVICE="WFS", REQUEST="GetFeature", VERSION="2.0.0", TYPENAMES="pva:image",
        OUTPUTFORMAT="application/json",COUNT=5000,SRSNAME="EPSG:4326",
        CQL_FILTER="BBOX(geom,-0.87,47.26,-0.25,47.71,'EPSG:4326') AND date_cliche BETWEEN '1923-01-01' AND '1926-12-31'")
    if not f.exists():
        r=requests.get('https://data.geopf.fr/wfs?'+parse.urlencode(params),timeout=45)
        r.raise_for_status()
        f.write_bytes(r.content)
    return json.loads(f.read_bytes())['features']
def nom(v):
    p=v['properties']
    return p['dataset_identifier']+'-'+str(p['numero_image'])
def url(v):
    p=v['properties']
    return f'https://data.geopf.fr/telechargement/download/pva/{p["dataset_identifier"]}/{p["image_identifier"]}.tif'
def exporter(z):
    vols=[]
    for f in catalogue(z):
        p=f['properties']
        g=shape(f['geometry'])
        date=p['image_identifier'].split('__')[1]
        vols.append(dict(id=p['image_identifier'],mission=p['dataset_identifier'],date=date,
            lon=round(g.centroid.x,7),lat=round(g.centroid.y,7),ir=False,anneau=list(g.exterior.coords)))
    vols.sort(key=lambda i:i['id'])
    assert len(vols)==len({v['id'] for v in vols})
    (ATLAS.parent/'chrono/pva1925.json').write_text('[\n'+',\n'.join(json.dumps(v,separators=(',',':')) for v in vols)+'\n]\n')
def choisir(z):
    villes=json.loads((ATLAS/'data/territoire.json').read_text())['cities']
    hh=[Polygon(max(c['border'],key=len)).buffer(0) for c in villes]
    tout=unary_union(hh)
    cartes={nom(v):(v,shape(v['geometry']).buffer(0)) for v in catalogue(z)}
    choix=[]
    def choisir_point(p,ensemble=None):
        opts=[(p.distance(h.centroid)/h.length,k)for k,(v,h)in cartes.items() if h.contains(p) and (not ensemble or k.startswith(ensemble))]
        if opts:choix.append(min(opts)[1])
    for c in villes:choisir_point(Point(c['center']))
    for xy in [(-.551815,47.471181),(-.5568,47.4651),(-.5504817,47.4777249),(-.5431727,47.4922735),(-.5961964,47.444266),(-.564,47.454),(-.57741,47.4977),(-.535,47.444),(-.497,47.453)]:
        for i in ['1522-0401','1522-0411']:choisir_point(Point(xy),i)
    for h in hh:
        a,k=max((h.intersection(g).area,k) for k,(v,g) in cartes.items() if h.intersects(g)) if any(h.intersects(g) for v,g in cartes.values()) else (0,'')
        if a>0:choix.append(k)
    choix=list(dict.fromkeys(choix))
    couvert=unary_union([cartes[k][1] for k in choix])
    reste={k:h.intersection(tout) for k,(v,h) in cartes.items() if k not in choix}
    while len(choix)<92:
        score,k=max((p.difference(couvert).area,k)for k,p in reste.items())
        if score<.000015:break
        choix.append(k)
        couvert=couvert.union(reste.pop(k))
    return {k:cartes[k][0] for k in choix}
def lire(z,k,v):
    try:
        f=z/'vols'/(k+'.jpg')
        if f.exists():return True
        with requests.get(url(v),timeout=42) as r:
            r.raise_for_status()
            photo=Image.open(io.BytesIO(r.content))
            photo.thumbnail((2300,2300))
            im=ImageOps.autocontrast(photo.convert('L'),cutoff=.6)
            im.save(f,quality=95)
        print(k,im.size,flush=True)
        return True
    except Exception as e:print(k,str(e)[:72],flush=True);return False
if __name__=='__main__':
    z=pathlib.Path(sys.argv[1])
    (z/'vols').mkdir(exist_ok=True,parents=True)
    exporter(z)
    if '--initial' in sys.argv:
        cartes=choisir(z)
    else:
        selection=ATLAS.parents[4]/'versions/controles/Epoques/Selection1925.json'
        index={v["properties"]["image_identifier"]:v for v in catalogue(z)}
        cartes={k:index[identifiant] for k,identifiant in json.loads(selection.read_text()).items()}
    (z/'choix.json').write_text(json.dumps(cartes))
    with ThreadPoolExecutor(4) as ex:
        n=sum(ex.map(lambda k:lire(z,k,cartes[k]),cartes))
    print(n,'photos importées')
    if n!=len(cartes):raise SystemExit("Certains originaux manquent, relancer la collecte.")
