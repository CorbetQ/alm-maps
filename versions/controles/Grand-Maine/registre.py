"""Depuis la racine du dépôt, régénérer le registre autonome avec Python 3."""
import math, json,base64,gzip,csv,os,sys,hashlib
from pathlib import Path
src=Path('docs/rocade')
dest=Path(__file__).parent
def read(n,local=False):
    p=(dest if local else src)/n
    with (gzip.open if str(p).endswith('.gz')else open)(p,'rt',encoding='utf-8-sig',newline='')as f:
        yield from csv.DictReader(f,delimiter=';')
def idx(n):
    return {int(r['uid']):r for r in read(n+'.csv.gz')}
def dec(v):return float(v.replace(',','.'))
def photo(p,r=False):
    if not r:
        if p['distance_min_m']=='' or dec(p['distance_min_m'])>(20 if 'noeud'in p else 15):return None
        a,b,d,e,f=[p[k]for k in ['photo_la_plus_proche','date','auteur','licence_sequence','distance_min_m']]
    else:
        if not p['Panoramax']:return None
        a,b,d,e,f=[p[k]for k in ['Panoramax','Prise de vue','Producteur','Licence','Distance m']]
    assert a.startswith('https://panoramax.xyz/#pic=')
    return [a.split('=')[-1],b,d,e,dec(f)]
axes=idx('axes');appui=idx('chaussees');images=idx('photos/axes')
assert len(axes)==len(appui)==len(images)==33383
keys=list(read('photos/communes.csv'))
noms=[r['commune'] for r in keys]
voies={}
for f in sorted(Path('app/src/main/assets/atlas/data/sols').glob('*.bin')):
    for r in json.load(gzip.open(f)):
        if r.get('motor') and r['uid'] not in voies:
            points=[]
            for x,y in r['xy']:points.extend([round(10*x),round(10*y)])
            voies[r['uid']]=points
mesures={r['noeud']:r for r in read('carrefours/carrefours-ign.csv.gz',True)}
rapides={}
for r in read('peinture/axes.csv',True):
    rapides.setdefault(r['id_osm'],[]).append(r)
a=[]
for uid,r in axes.items():
    c,p=appui[uid],images[uid]
    nom=' · '.join(dict.fromkeys(v for v in [p['nom'],p['route']] if v))
    auto=rapides.get(p['osm'],[])
    if auto and len(auto)>1:
        auto=[v for v in auto if abs(float(v['x_debut'])*10-voies[uid][0])<1.6 and abs(float(v['y_debut'])*10-voies[uid][1])<1.6]
    test=[float(auto[0]['contactAvant']),float(auto[0]['contactApres'])] if auto else []
    a.append(['a'+str(uid),0,p['commune_milieu'],nom,dec(r['x']),dec(r['y']),[p['osm'],dec(p['longueur_m']),int(c['niveau']),p['support'],int(c['noeuds_repris'] or 0),int(c['sorties_masque'] or 0),dec(c['largeur_m']),int(p['bretelle']),int(c['giratoire']),int(r['points_axe']),r['dalle_centrale'],*test],photo(p),voies[uid]])
print('axes',len(a),flush=True)
for p in read('photos/carrefours.csv.gz'):
    items=[int(v) for v in p['axes_uid'].split(',')]
    assert all(v in voies for v in items)
    rev=mesures[p['noeud']]
    nom=p['commune'] if p['commune']!='limite' else ', '.join(sorted(set(images[i]['commune_milieu'] for i in items)))
    name=p['voies'] if p['voies'] else ' / '.join(dict.fromkeys(images[i]['nom'] for i in items if images[i]['nom']))
    a.append(['n'+p['noeud'],1,nom,name,dec(p['x']),dec(p['y']),[int(p['branches']),items,rev['hd_fiche'],rev['vigilance'],rev['hd_disque_complet']],photo(p)])
R=6378137;sc=math.cos(math.radians(47.47));M=math.asinh(math.tan(math.radians(47.47)))
for j,p in enumerate(read('ouvrages.csv')):
    X,Y=dec(p['Longitude']),dec(p['Latitude'])
    x,y=R*math.radians(X+.555)*sc,R*(M-math.asinh(math.tan(math.radians(Y))))*sc
    t=2 if p['Nature']=='bridge' else 3
    a.append(['p'+str(j+1),t,p['Commune'],p['Nom'],round(x,2),round(y,2),[p[k] for k in ['Axe OSM','Extrémité','Traitement','Typologie','Largeur m','Portée de la photo','Nature']],photo(p,True)])
assert len(a)==62883 and len(set(v[0]for v in a))==62883
assert not {n for v in a for n in v[2].split(', ')}-set(noms)
print('fiches',len(a),'axes rapides',sum(not r[1] and len(r[6])>11 for r in a))
raw=json.dumps([noms,a],ensure_ascii=False,separators=(',',':')).encode()
t=(dest/'modele-registre.html').read_text()
(dest/'registre.html').write_text(t.replace('INSERER_DONNEES',base64.b64encode(gzip.compress(raw,compresslevel=7,mtime=0)).decode()))
