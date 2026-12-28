"""Reposer les détails sur les nouvelles surfaces, sans décaler leur centre XY."""
import sys,json,struct
from pathlib import Path
from lecture import patches
src=Path(__file__).resolve().parents[2]
path=src/'outils/reperes/releves.json'
data=json.load(open(path))
count=miss=0
for i,k in patches.items():
 n,t,body=k
 if not n or str(i) not in data['houses']:continue
 row=data['houses'][str(i)]
 if not row['marks']:continue
 # Déterminer le centre de tuile depuis l'enregistrement source.
 if 'bases' not in globals():
  import gzip
  bases={}
  for layer in ['toits','mns']:
   for chunk in (src/'app/src/main/assets/atlas/data'/layer).glob('*/*.bin'):
    buf=gzip.open(chunk).read();off=4
    for _ in range(struct.unpack_from('<I',buf)[0]):
     key,x,y,g,nv,nf=struct.unpack_from('<IiihHH',buf,off)
     off+=18+6*(nv+nf)
     if key in patches and patches[key][0]:bases[key]=(x,y)
 ox,oy=bases[i]
 pts=[((a+ox)/10,(b+oy)/10,c/10)for a,b,c in struct.iter_unpack('<hhh',body[:6*n])]
 import shapely as sh
 polys=[];heights=[]
 for a,b,c in struct.iter_unpack('<HHH',body[6*n:]):
  polys.append(sh.Polygon([pts[k][:2]for k in (a,b,c)]))
  heights.append(pts[a][2])
 tree=sh.STRtree(polys)
 for mark in row['marks']:
  x,y=mark[1:3]
  point=sh.Point(x,y)
  idx=tree.nearest(point)
  if point.distance(polys[idx])>.3:miss+=1
  mark[6]=heights[idx]
  mark[8:10]=[0,0]
  count+=1
print(count,'appuis',miss,'hors contours')
assert not miss
path.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')
