"""Repère de l'atlas (mètres locaux), tracés voyageurs, objets de la version de référence."""
from pathlib import Path
import math, json, os, gzip
import numpy as np
import shapely as s
import pyproj
from shapely.ops import substring
ROOT=Path(__file__).resolve().parents[2]
A=ROOT/'app/src/main/assets/atlas'
DOC=ROOT/'docs/troncons'
cache=Path(os.environ.get("RELEVES","releves"))
cache.mkdir(exist_ok=True,parents=True)
raw=json.loads((A/'tram/circulations.json').read_text())
f=math.cos(math.radians(47.47))
K=6378137
X=K*math.radians(-.555)
Y=K*math.asinh(math.tan(math.radians(47.47)))
def conv(a,b):
    proj=pyproj.Transformer.from_crs(a,b,always_xy=True).transform
    return (lambda x,y:proj(X+x/f,Y-y/f)) if a==3857 else lambda a,b: local(*proj(a,b))
def local(x,y):return (x-X)*f,(Y-y)*f
ll=conv(3857,4326)
xy=conv(4326,3857)
lam=conv(3857,2154)
inv=conv(2154,3857)
routes={}
segments={}
names={}
aliases={}
for line in raw['lines']:
    key=line['id']
    stations=[raw['stops'][k] for k in line['stops']]
    trace=s.LineString(raw['paths'][line['paths'][0]])
    absc=[trace.project(s.Point(p['x'],p['y'])) for p in stations]
    absc[0],absc[-1]=0,trace.length
    routes[key]=trace
    for i,(a,b) in enumerate(zip(absc,absc[1:])):
        assert b-a>100
        label=key+str(i+1).zfill(2)
        names[label]=(stations[i]['name'],stations[i+1]['name'])
        part=substring(trace,a,b)
        other=next((k for k in segments if names[k]==names[label] and segments[k].hausdorff_distance(part)<2), label)
        aliases[label]=other
        segments[other]=part
def sample(line,step=1):
    return s.get_coordinates(s.line_interpolate_point(line,np.linspace(0,line.length,1+math.ceil(line.length/step))))
def objects():
    soil=A/'data/sols'
    data={}
    for cell in json.loads((soil/'index.json').read_text())['cells']:
        for row in json.load(gzip.open(soil/(cell+'.bin'))):
            if row['kind']=='lamp' or row.get('rail')=='tram' and row['kind'] in ('wire','support'):
                data[row['uid']]=row
    for fname in ('tram-releves','lampes-releves'):
        content=(A/(fname+'.js')).read_text().split('export const ')[-1].split('=',1)[1]
        for row in json.loads(content):data[row['uid']]=row
    return data
