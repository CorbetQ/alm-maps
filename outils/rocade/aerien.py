"""Relecture des axes de sols/*.bin sur les orthos IGN, Lambert-93 à 1 m.
python aerien.py <répertoire du cache IGN> <communes.json> <sortie>"""
import sys,pickle,json,math,gzip,csv,hashlib
import numpy as np,shapely as sg
from pyproj import Transformer
from pathlib import Path
from PIL import Image
from collections import defaultdict
from urllib.parse import urlencode

base=Path(__file__).resolve().parents[2]
D,admin,out=map(Path,sys.argv[1:4])
out.mkdir(exist_ok=True,parents=True)
if len(sys.argv)>4:
 rows=[r for r in pickle.load(open(sys.argv[4],'rb')).values() if r.get('motor')]
else:
 store={}
 for f in sorted((base/'app/src/main/assets/atlas/data/sols').glob('*.bin')):
  for r in json.load(gzip.open(f)):
   if r.get('motor'):store.setdefault(r['uid'],r)
 rows=list(store.values())
assert len(set(r['uid']for r in rows))==len(rows)
communes=json.loads(admin.read_text())
assert len(communes)==29
R=6378137;sc=math.cos(math.radians(47.47));M=math.asinh(math.tan(math.radians(47.47)))
def proj(co):
 x,y=co.T[:2]
 return np.stack((R*sc*np.deg2rad(x+.555),-R*sc*(np.arcsinh(np.tan(np.deg2rad(y)))-M)),axis=-1)
polys=sg.transform(sg.force_2d(sg.from_geojson([json.dumps(i['contour'])for i in communes])),proj)
tree=sg.STRtree(polys)
def groups(x,y):
 pts=sg.points(x,y)
 ind=tree.nearest(pts)
 ind[~sg.intersects(polys[ind],pts)]=len(communes)
 return ind
def current(i):
 return communes[int(i)]['nom'] if i<len(communes) else 'Hors périmètre'
print(len(rows),'axes',flush=True)
lines=sg.linestrings(np.vstack([r['xy']for r in rows]),indices=np.repeat(np.arange(len(rows)),[len(r['xy'])for r in rows]))
l=sg.length(lines);x,y=sg.get_coordinates(sg.line_interpolate_point(lines,.5,normalized=True)).T
by=groups(x,y)
print('attribution',np.bincount(by),flush=True)
# L'échantillonnage suit les sommets, y compris les très petits segments.
ab=sg.get_coordinates(lines)
i=np.repeat(np.arange(len(rows)),sg.get_num_coordinates(lines))
k=(i[1:]==i[:-1])&((np.diff(ab,axis=0)**2).sum(axis=1)>.0000001)
u,v=ab[:-1][k],ab[1:][k]
n=np.maximum(1,np.ceil(np.linalg.norm(v-u,axis=1)/1.9).astype('i'))
rid=np.repeat(i[:-1][k],n).astype('i')
t=((np.arange(len(rid))+.5-np.repeat(n.cumsum()-n,n))/np.repeat(n,n))[:,None]
pos=np.repeat(u,n,axis=0)+t*np.repeat(v-u,n,axis=0)
w=np.clip(np.array([r['w']for r in rows])[i[:-1][k]]*.27,.7,3)
norm=(v-u)/np.linalg.norm(v-u,axis=1)[:,None]
norm=np.repeat(np.stack([-norm[:,1]*w,norm[:,0]*w],axis=1),n,axis=0)
print('positions',len(pos),flush=True)
l93=Transformer.from_crs(3857,2154,always_xy=True).transform
def get93(P):
 return l93(math.radians(-.555)*R+P[:,0]/sc,M*R-P[:,1]/sc)
def idtile(X,Y):return (X//2000)*10000+Y//2000
def url(x,y):
 return 'https://data.geopf.fr/wms-r?'+urlencode(dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='ORTHOIMAGERY.ORTHOPHOTOS',FORMAT='image/jpeg',CRS='EPSG:2154',BBOX=f'{x},{y},{x+2000},{y+2000}',WIDTH=2000,HEIGHT=2000,STYLES=''))
tiles={}
for f in D.glob('*-2000.jpg'):
 a,b,_=map(int,f.stem.split('-'))
 tiles[idtile(a,b)]=(a,b,f)
# Traiter les trois traces ensemble, sans concaténer toutes les images.
X,Y=get93(pos)
X=X.astype('f8');Y=Y.astype('f8')
A,B=get93(pos+norm)
xx=np.floor(np.concatenate((X,A,2*X-A))).astype('i4')
yy=np.floor(np.concatenate((Y,B,2*Y-B))).astype('i4')
idx=idtile(xx,yy)
order=np.argsort(idx,kind='stable')
lum=np.zeros(len(order),dtype=np.uint8)
classes=np.zeros(len(order),dtype=np.uint8)
logs=[]
for key,start,count in zip(*np.unique(idx[order],return_index=True,return_counts=True)):
 if key not in tiles:continue
 a,b,f=tiles[key]
 which=order[start:start+count]
 with Image.open(f)as img:
  assert img.size==(2000,2000)
  r,g,bl=np.asarray(img.convert('RGB'))[1999-(yy[which]-b),xx[which]-a].astype('i2').T
 z=(r+g*2+bl)//4
 lum[which]=z
 # 1 neutre, 2 végétation, 3 ombre, 4 clair, 5 autre.
 classes[which]=np.select([z<48,z>=232,(g-r>=8)&(g-bl>=8),(np.maximum(np.maximum(r,g),bl)-np.minimum(np.minimum(r,g),bl)<=20)&(z>=72)&(z<=212)],[3,4,2,1],default=5)
 logs.append([f.name,count,hashlib.sha256(f.read_bytes()).hexdigest(),url(a,b)])
def save(name,heads,data):
 with (gzip.open(out/name,'wt',encoding='utf-8-sig',newline='') if name.endswith('.gz') else open(out/name,'w',encoding='utf-8-sig',newline='')) as f:
  wr=csv.writer(f,delimiter=';',lineterminator='\n');wr.writerow(heads.split(';'));wr.writerows(data)
save('dalles.csv','dalle;echantillons;sha256;ortho',logs)
N=len(rows)
def count(z): return np.bincount(rid,z,minlength=N).astype(int)
vis=classes.reshape(3,-1)
m=count(vis[0]>0);centre=count(np.ones(len(rid)))
valeurs=[count((vis==k).sum(0)) for k in range(6)]
total=3*centre-valeurs[0];gris,vert,sombre,clair,autre=valeurs[1:]
def pct(a,b):return round(int(a)*100/int(b),1)if b>0 else ''
with open(out/'communes.csv','w',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f,delimiter=';',lineterminator='\n')
 w.writerow('commune;axes;rues_nommees;km_axes;points_axe;couverts;points_avec_bords;neutres_pct;verts_pct;ombre_pct;rapides;ponts;souterrains'.split(';'))
 for a in range(len(communes)+1):
  sel=np.where(by==a)[0]
  r=[rows[j]for j in sel];s=total[sel].sum()
  w.writerow([current(a),len(sel),len({v.get('name')for v in r if v.get('name')}),round(l[sel].sum()/1000,3),centre[sel].sum(),m[sel].sum(),s,pct(gris[sel].sum(),s),pct(vert[sel].sum(),s),pct(sombre[sel].sum(),s),sum(v['k']>=7 for v in r),sum(v['kind']=='bridge'for v in r),sum(v['kind']in ('tunnel','covered')for v in r)])
save('axes.csv.gz','uid;osm;commune_milieu;nom;type;support;longueur_m;x;y;points_axe;couverts;echantillons_3_traces;neutres_pct;verts_pct;ombre_pct;dalle_centrale',([r['uid'],r['id'],current(by[j]),r.get('name')or r.get('ref'),r.get('highway'),r['kind'],round(l[j],2),round(x[j],2),round(y[j],2),centre[j],m[j],total[j],pct(gris[j],total[j]),pct(vert[j],total[j]),pct(sombre[j],total[j]),str(floor[0])+'-'+str(floor[1])+'-2000.jpg']for j,(r,floor)in enumerate(zip(rows, np.array(get93(np.column_stack((x,y)))).T.astype(int)//2000*2000))))
sel=by<len(communes)
print('dalles, largeur échantillonnée et axes',len(logs),total.sum(),sum(m>0),len(m))
print('milieu ALM',sum(sel),l[sel].sum(),m[sel].sum(),centre[sel].sum(),total[sel].sum(),sum(sel&(m==0)),sum(sel&(m<centre)),sum(sel&(m==centre)))
print('observations',sum(m),sum(centre),sum(total),sum(centre)*3)
