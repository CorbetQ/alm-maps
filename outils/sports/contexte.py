"""Repère de la carte locale et contours communaux de l'atlas."""
from pathlib import Path
import math, json, os
import numpy as np
import shapely as s
import pyproj
from collections import Counter
ROOT=Path(__file__).resolve().parents[2]
A=ROOT/'app/src/main/assets/atlas'
DOC=ROOT/'docs/sports'
cache=Path(os.environ.get("RELEVES","releves-sports"))
cache.mkdir(exist_ok=True,parents=True)
raw=json.loads((A/'data/territoire.json').read_text())
f=math.cos(math.radians(47.47))
X=6378137*math.radians(-.555)
Y=6378137*math.asinh(math.tan(math.radians(47.47)))
def conv(a,b):
    proj=pyproj.Transformer.from_crs(a,b,always_xy=True).transform
    return (lambda x,y:proj(X+x/f,Y-y/f)) if a==3857 else lambda a,b: local(*proj(a,b))
def local(x,y):return (x-X)*f,(Y-y)*f
ll=conv(3857,4326)
xy=conv(4326,3857)
cities={c['code']:c['name']for c in raw['cities']}
towns={c['code']:s.union_all([s.Polygon(r).buffer(0)for r in c['border']])for c in raw['cities']}
for g in towns.values():s.prepare(g)
def city(x,y):
    return next((c for c,p in towns.items()if s.contains_xy(p,x,y)),None)
def osm():
    return json.loads((cache/'osm.json').read_text())
