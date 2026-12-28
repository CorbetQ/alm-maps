"""Recherche de terrasses dans le MNS à 1 m. Les altitudes sont en IGN69."""
import sys,json,math,gzip,struct
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
import shapely as sh
import rasterio
from rasterio.features import shapes
from rasterio.transform import from_origin
from shapely.geometry import shape,Polygon
from pyproj import Transformer
R=6378137; A=math.cos(math.radians(47.47))
X=R*math.radians(-.555);Y=R*math.asinh(math.tan(math.radians(47.47)))
WM=Transformer.from_crs(3857,2154,always_xy=True).transform
LW=Transformer.from_crs(2154,3857,always_xy=True).transform
def web(x,y):
 u,v=LW(x,y)
 return (u-X)*A,(Y-v)*A
def local(x,y):return WM(x/A+X,Y-y/A)
src=Path(__file__).resolve().parents[2]
atlas=src/'app/src/main/assets/atlas'
out=Path(sys.argv[1])
raw=Path(sys.argv[2])
def roofids():
 for layer in ['mns','toits']:
  for f in (atlas/'data'/layer).glob('*/*.bin'):
   buf=gzip.open(f).read();k=4
   for _ in range(struct.unpack_from('<I',buf)[0]):
    i,x,y,g,n,t=struct.unpack_from('<IiihHH',buf,k)
    k+=18+6*(n+t)
    yield i,g/10
ground=dict(roofids())
ref=json.load(open(src/'docs/reperes/sources.json'))
sites={i:f['slug']for f in ref for i in f['ids']}
look=json.load(open(src/'outils/reperes/releves.json'))['houses']
spec={44279820,44648699}
private={i for i in sites if any(sites[i].startswith(k)for k in ('chateau','cathedrale','saint-','gare','moulin','maison-adam','grand-theatre','museum','iceparc','eco-latoll','aquavita','monument'))}
def polygons(g):
 if g.geom_type=='Polygon':
  if g.area>.05:yield g
 elif hasattr(g,'geoms'):
  for p in g.geoms:yield from polygons(p)
def planes(i,g,p,tile):
 l,b,r,t=g.bounds
 # Alignement sur les centres du raster, sans rééchantillonnage.
 c=int(l-tile.transform.c)-3;d=int(tile.transform.f-t)-3
 left=tile.transform.c+c;top=tile.transform.f-d
 W,H=math.ceil(r-left)+3, math.ceil(top-b)+3
 if c<0 or d<0 or c+W>tile.width or d+H>tile.height:return
 z=tile.read(1,window=((d,d+H),(c,c+W)))
 y,x=np.indices(z.shape)
 mask=sh.contains_xy(g,left+.5+x,top-.5-y)
 minimum=ground[i]+max(1.7,min(3,p['h']*.23))
 # Le socle sud de Saint-Serge est une dalle basse entre les ailes de la faculté.
 if i==44279820:minimum=p['a']+1.6
 valid=mask&(z>=minimum)&(z<ground[i]+p['h']+14)
 if valid.sum()<.74*mask.sum():return
 counts=np.bincount(np.rint(z[valid]*10).astype(int))
 signal=nd.gaussian_filter1d(counts.astype(float),1.75)
 centres=np.flatnonzero(signal==nd.maximum_filter1d(signal,17))
 levels=[]
 for peak in sorted(centres,key=lambda j:-signal[j]):
  if signal[peak]<1.4 or len(levels)>=13:break
  members=np.abs(z[valid]-peak*.1)<.47
  if members.sum()<max(16,.009*valid.sum()):continue
  lev=round(float(np.median(z[valid][members])),1)
  if min([100]+[abs(lev-h)for h in levels])>1.18:levels.append(lev)
 if not levels:return
 lev=np.array(sorted(levels))
 base=np.argmin(abs(z[:,:,None]-lev),axis=2)
 diff=np.abs(z-lev[base]);coverage=(diff[valid]<.46).mean()
 special=i in sites and (sites[i].startswith(('eco-','campus-','commerce-','sante-')))
 if i not in spec:
  if coverage<(.73 if special else .84)or np.mean(diff[valid]<.23)<(.48 if special else .59):return
  # Protéger les pentes continues, limiter le remplacement aux replats mesurés.
  low=nd.minimum_filter(z,3);high=nd.maximum_filter(z,3)
  core=nd.binary_erosion(valid)
  if not np.any(core)or (high[core]-low[core]<.54).mean()<(.55 if special else .68):return
  if len(lev)==1 and (g.area<350 or coverage<.89):return
 good=valid&(diff<.7)
 ok=good.copy()
 for k,h in enumerate(lev):
  labels,n=nd.label(good&(base==k))
  sizes=np.bincount(labels.ravel())
  ok[(labels>0)&(sizes[labels]<min(27,max(12,.004*mask.sum())))]=False
 if ok.sum()<.55*valid.sum():return
 nearest=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True)
 zones=nd.median_filter(base[tuple(nearest)],size=3)
 zones=nd.median_filter(zones,size=3)
 # Simplifier la limite commune une seule fois, puis la découper à l'emprise cadastrale.
 cells=list(shapes(zones.astype('uint8'),transform=from_origin(left,top,1,1)))
 polys=sh.coverage_simplify([shape(v)for v,k in cells],2.48 if i in spec else .96,simplify_boundary=False)
 pieces=[];heights=[]
 for polygon,(_,k) in zip(polys,cells):
  for part in polygons(g.intersection(sh.make_valid(polygon))):
   pieces.append(sh.transform(part,web,interleaved=False));heights.append(float(lev[int(k)]))
 if not pieces:return
 pieces=sh.set_precision(np.array(pieces),.1)
 chunks=[]
 for poly,h in zip(pieces,heights):
  for part in polygons(poly):
   rings=[[[int(round(x*10)),int(round(y*10))]for x,y in list(r.coords)[:-1]]for r in [part.exterior,*part.interiors]]
   chunks.append([round(h*10),rings])
 area=sum(Polygon(rs[0],rs[1:]).area*.01 for h,rs in chunks)
 original=sh.transform(g,web,interleaved=False)
 if abs(area-original.area)>max(1,.009*original.area) or not chunks:return
 if len(chunks)>65 and i not in spec:return
 predicted=np.full(mask.shape,np.nan)
 for part,h in zip(pieces,heights):
  real=sh.transform(part,local,interleaved=False)
  predicted[sh.contains_xy(real,left+.5+x,top-.5-y)]=h
 test=valid & np.isfinite(predicted)
 err=abs(z[test]-predicted[test])
 if not err.size or (err<.7).mean()<(.72 if i in spec else .81 if special else .90):return
 return chunks,dict(id=i,aire=round(area,1),paliers=len(set(t[0]for t in chunks)),cellules=int(test.sum()),proches=int((err<.7).sum()),statut=sites.get(i,''))
def accept(i,p):
 if i in spec:return True
 if i not in ground or i in private or p['m2']<200:return False
 if p['n']not in ('Indifférenciée','Industriel, agricole ou commercial')or p['u']in ('Religieux','Agricole'):return False
 if i in sites:return look.get(str(i),{}).get('look') not in ('tuffeau','coque','ardoise')
 return p['m2']>=640 and (p['u'] in ('Industriel','Commercial et services') or p['h']>=10)
outdb={};stats=[]
if __name__=='__main__':
 for seq,line in enumerate(gzip.open(out/'tuiles.gz')):
  key,rows=json.loads(line)
  active=[(i,p,rings)for i,p,a,b,rings in rows if accept(i,p)]
  if not active:continue
  with rasterio.open(raw/(key.replace('/','_')+'.tif')) as raster:
   for i,p,rings in active:
    g=Polygon(rings[0],rings[1:])
    if not g.is_valid:continue
    pack=planes(i,sh.transform(g,local,interleaved=False),p,raster)
    if pack:
     outdb[i],stat=pack;stat['tuile']=key;stats.append(stat)
    if i in spec:print(i,stat if pack else 'sans palier',flush=True)
  if seq%20==0:print(seq,len(outdb),flush=True)
 json.dump(outdb,open(out/'terrasses.json','w'),separators=(',',':'))
 json.dump(stats,open(out/'controle.json','w'),ensure_ascii=False)
 print(len(stats),len([r for r in stats if r['statut']]),sum(k['cellules']for k in stats),sum(k['proches']for k in stats))
