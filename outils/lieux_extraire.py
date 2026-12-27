"""Extraction limitée au périmètre des 29 communes. Cache local régénérable."""
from pathlib import Path
import osmium as o, shapely as s, json, gzip, argparse, collections
parser=argparse.ArgumentParser()
parser.add_argument('pbf')
parser.add_argument('dist',type=Path)
parser.add_argument('cache',type=Path)
args=parser.parse_args()
cities=json.loads((args.dist/'data/territoire.json').read_text())['cities']
regions=[s.union_all([s.Polygon(r).buffer(0) for r in c['border'] if len(r)>=3]) for c in cities]
xmin,ymin,xmax,ymax=s.total_bounds(regions)
for p in regions: s.prepare(p)
tiles=collections.defaultdict(list)
for region,city in zip(regions,cities):
 x0,y0,x1,y1=region.bounds
 for i in range(int(x0*100)-1,int(x1*100)+2):
  for j in range(int(y0*100)-1,int(y1*100)+2):
   tiles[i,j].append((region,city['name']))
keys='amenity shop office tourism leisure healthcare railway highway historic place natural craft public_transport addr:housenumber'.split()
extra='name name:fr brand alt_name short_name old_name operator official_name ref denomination cuisine sport opening_hours website contact:website phone contact:phone description description:fr wheelchair fee charge payment:cash access addr:street addr:place addr:postcode addr:city addr:housename'.split()
geom=o.geom.GeoJSONFactory()
header=o.io.Reader(args.pbf).header()
timestamp=header.get("osmosis_replication_timestamp") or ""
print(timestamp,flush=True)
args.cache.with_suffix(".date").write_text(timestamp[:10])
tracker=collections.Counter()
with gzip.open(args.cache,'wt',compresslevel=2) as stream:
 for obj in o.FileProcessor(args.pbf).with_locations().with_areas().with_filter(o.filter.KeyFilter(*keys)):
  try:
   if obj.is_node(): pt=obj.location
   elif obj.is_way() and 'name' in obj.tags and 'highway' in obj.tags and len(obj.nodes)>1:
    pt=obj.nodes[len(obj.nodes)//2].location
   elif obj.is_area(): pt=next(obj.outer_rings())[0].location
   else: continue
   x,y=pt.lon,pt.lat
   if x<xmin-.01 or x>xmax+.01 or y<ymin-.01 or y>ymax+.01: continue
   t=obj.tags
   if 'addr:housenumber' not in t and not ('name' in t or 'brand' in t or 'amenity' in t or 'shop' in t or 'leisure' in t): continue
   if t.get('highway') and 'name' not in t and not t.get('addr:housenumber') and not t.get('amenity'):continue
   if obj.is_node():
    oid='n'+str(obj.id)
   elif obj.is_way():
    oid='w'+str(obj.id)
   else:
    oid=('w' if obj.from_way() else 'r')+str(obj.orig_id())
    g=s.from_geojson(geom.create_multipolygon(obj))
    c=g.centroid
    if not g.covers(c): c=g.representative_point()
    x,y=c.x,c.y
   town=next((city for region,city in tiles[int(x*100),int(y*100)] if s.intersects_xy(region,x,y)),None)
   if not town:continue
   tags={k:t[k] for k in keys+extra if k in t}
   stream.write(json.dumps([oid,round(y,7),round(x,7),town,tags],ensure_ascii=False,separators=(',',':'))+'\n')
   tracker['address' if 'addr:housenumber' in tags else 'other']+=1
  except (RuntimeError,IndexError,o.InvalidLocationError,StopIteration,s.errors.GEOSException) as e:
   tracker[str(e)[:30]]+=1
print(tracker)
