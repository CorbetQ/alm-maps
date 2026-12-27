"""Extraire les objets de la métropole dans les couches vectorielles de la carte."""
import sys, json, re, osmium, shapely, math
from pathlib import Path
from shapely.geometry import Polygon, Point, mapping
from shapely.ops import unary_union
from collections import Counter

root = Path(sys.argv[1])
territory = json.loads((root/'territoire.json').read_text())
limit = unary_union([Polygon(r) for r in territory['border']]).buffer(.011)
shapely.prepare(limit)
factory = osmium.geom.WKBFactory()
layers = ['terre','eau','voies','batiments','points','arbres']
counts = Counter()
out = {}
for layer in layers:
    f = out[layer] = (root/(layer+'.geojson')).open('w')
    f.write('{"type":"FeatureCollection","name":"'+layer+'","features":[')

def feature(layer,g,**props):
    if not g or g.is_empty or not g.intersects(limit):return
    if counts[layer]:out[layer].write(',')
    counts[layer]+=1
    json.dump(dict(type='Feature',geometry=mapping(g),properties=props),out[layer],ensure_ascii=False,separators=(',',':'))

def number(s,default=0):
    m=re.match(r'-?\d+(?:[.,]\d+)?',s or '')
    return float(m[0].replace(',','.')) if m else default

def shape(obj,fn):
    try:return shapely.from_wkb(fn(obj))
    except (RuntimeError, ValueError, shapely.errors.GEOSException):return None

def zone(t):
    if t.get('natural') in ('water','bay') or t.get('waterway') in ('riverbank','dock') or t.get('landuse') in ('reservoir','basin'):return 'eau'
    if t.get('natural') in ('wood','scrub','heath') or t.get('landuse') in ('forest','orchard'):return 'bois'
    if t.get('landuse') in ('grass','allotments','meadow','recreation_ground','village_green','cemetery') or t.get('leisure') in ('park','garden','pitch','golf_course','playground'):return 'parc'
    if t.get('landuse') in ('residential','commercial','retail','industrial','railway'):return 'ville'
    if t.get('landuse') in ('farmland','vineyard','farmyard'):return 'champ'
    if t.get('amenity')=='parking' or t.get('highway') in ('pedestrian','footway'):return 'place'

for c in territory['cities']:
    feature('points',Point(c['center']),k='ville',n=c['name'])
for obj in osmium.FileProcessor(str(root/'extrait.pbf')).with_locations().with_areas():
    tags=obj.tags
    if not tags: continue
    name=tags.get('name','')[:85]
    if obj.is_node():
        if tags.get('natural')=='tree':
            feature('arbres',Point(obj.location.lon,obj.location.lat),k='arbre')
        elif name and (tags.get('tourism') in ('attraction','museum') or tags.get('railway') in ('tram_stop','station') or tags.get('amenity') in ('townhall','library','theatre','hospital') or tags.get('historic') in ('castle','monument')):
            feature('points',Point(obj.location.lon,obj.location.lat),k='repere',n=name)
    elif obj.is_way():
        road=tags.get('highway')
        rail=tags.get('railway')
        if tags.get('area')=='yes':continue
        if rail in ('rail','tram','light_rail'):k=rail
        elif road and road not in ('proposed','construction','abandoned'): k=road.replace('_link','')
        elif tags.get('waterway') in ('river','stream','canal'):k='riviere'
        else:continue
        g=shape(obj,factory.create_linestring)
        if g is None:continue
        bridge=tags.get('bridge','no')!='no'
        tunnel=tags.get('tunnel','no')!='no'
        level=int(number(tags.get('layer'),int(bridge)-int(tunnel)))
        feature('voies',g,k=k,n=name,l=level,p=int(bridge),t=int(tunnel))
    elif obj.is_area():
        b=tags.get('building')
        z=zone(tags)
        if not (b or z):continue
        g=shape(obj,factory.create_multipolygon)
        if g is None or g.is_empty:continue
        if not g.is_valid:g=g.buffer(0)
        if b and b!='no':
            base=3 if b in ('garage','garages','shed','roof','hut') else 12 if b in ('apartments','office','hotel','school') else 18 if b in ('cathedral','church','castle') else 6.5
            h=number(tags.get('height')) or number(tags.get('building:levels'))*3.1 or base
            feature('batiments',g,h=min(135,max(2.4,h)),k=b)
        elif z=='eau':feature('eau',g,k=z)
        else:feature('terre',g,k=z)
        if name and (z=='parc' or tags.get('tourism') in ('attraction','museum') or tags.get('historic') or tags.get('amenity') in ('townhall','library','theatre','hospital','university')):
            feature('points',g.representative_point(),k='repere',n=name)
print(counts)
assert counts['batiments']>60000 and counts['voies']>15000 and counts['eau']>20
for f in out.values():f.write(']}');f.close()
(root/'carte.vrt').write_text('<OGRVRTDataSource>'+''.join(
    f'<OGRVRTLayer name="{k}"><SrcDataSource relativeToVRT="1">{k}.geojson</SrcDataSource><SrcLayer>{k}</SrcLayer></OGRVRTLayer>'
    for k in layers)+'</OGRVRTDataSource>')
(root/'zoom.json').write_text(json.dumps({k:dict(minzoom=z,maxzoom=16) for k,z in zip(layers,[10,10,10,14,10,16])}))
(root/'objets.json').write_text(json.dumps(counts))
