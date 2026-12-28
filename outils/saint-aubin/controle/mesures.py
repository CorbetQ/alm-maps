"""Relecture de tous les toits décodés et projection sur la grille du MNS IGN."""
import sys,gzip,json,pickle,struct,hashlib,ctypes,subprocess
from pathlib import Path
import numpy as np
from pyproj import Transformer
import shapely
from PIL import Image
ici=Path(__file__).resolve().parent
racine=ici.parents[2]
atlas=racine/'app/src/main/assets/atlas'
sys.path.insert(0,str(racine/'outils/bellebeille'))
from lecture import correction,patches
dossier=Path(sys.argv[1])
mns=Path(sys.argv[2])
tuiles=Path(sys.argv[3])
rapport=racine/'docs/saint-aubin/controle'
if sys.argv[4]=='-':
 import csv
 geo={}
 codes={v['code']:i for i,v in enumerate(json.loads((rapport/'bilan.json').read_text())['communes'])}
 with gzip.open(rapport/'inventaire.csv.gz','rt') as f:
  for ligne in csv.DictReader(f,delimiter=';'):
   geo[int(ligne['id_bdtopo'])]=codes[ligne['insee']]
 assert len(geo)==165383
else:
 geo=np.load(sys.argv[4],mmap_mode='r')
 assert np.count_nonzero(geo<29)==165383
A=np.cos(np.deg2rad(47.47))
X=6378137*np.deg2rad(-.555)
Y=6378137*np.arcsinh(np.tan(np.deg2rad(47.47)))
lambert=Transformer.from_crs(3857,2154,always_xy=True).transform
def projection(xy):
 x,y=lambert(xy[:,0]/A+X,Y-xy[:,1]/A)
 return np.column_stack((x,y))
def lecture():
 for famille in ['mns','toits']:
  for fichier in sorted((atlas/'data'/famille).glob('*/*.bin')):
   raw=gzip.decompress(fichier.read_bytes())
   n=struct.unpack_from('<I',raw)[0]
   off=4
   for _ in range(n):
    i,x,y,g,nv,nf=struct.unpack_from('<IiihHH',raw,off)
    off+=18
    payload=raw[off:off+6*(nv+nf)]
    off+=len(payload)
    yield i,(famille,*correction(i,(x,y,g,nv,nf,payload)))
   assert off==len(raw)
def analyser(key,rows,mailles):
 fichier=mns/(key.replace('/','_')+'.tif')
 with Image.open(fichier) as d:
  assert d.tag_v2[33550][:2]==(1.,1.) and 'EPSG%3A2154' in fichier.with_suffix('.url').read_text()
  surface=np.asarray(d)
  origine=np.array([d.tag_v2[33922][3]+.5,d.tag_v2[33922][4]-.5])
 result=[]
 # Coordonnées des anneaux et des maillages. Une projection vectorisée par tuile.
 points=np.array([xy for i,p,_,_,rings in rows for r in rings for xy in r])
 grid=(projection(points)-origine)*[1,-1]
 sommets=[]
 for i,p,_,_,rings in rows:
  if i not in mailles:continue
  famille,x,y,sol,nv,nf,raw=mailles[i]
  v=np.frombuffer(raw,'<i2',count=3*nv).reshape(nv,3).astype('f8')
  v[:,:2]+=[x,y];sommets.append(v)
 if sommets:
  vv=np.vstack(sommets)*.1
  vv[:,:2]=(projection(vv[:,:2])-origine)*[1,-1]
 pos=base=0
 for i,p,_,_,rings in rows:
  assert 0<=geo[i]<29
  compte=sum(map(len,rings));pts=grid[pos:pos+compte];pos+=compte
  ouest,nord=np.maximum(0,np.floor(pts.min(0)).astype(int))
  est,sud=np.minimum(surface.shape[::-1],np.ceil(pts.max(0)).astype(int)+1)
  zz=surface[nord:sud,ouest:est]
  h,w=zz.shape
  poly=pts-[ouest,nord]
  masque=np.zeros((h,w),bool)
  for r in rings:
   ring=poly[:len(r)]
   poly=poly[len(r):]
   masque^=shapely.contains_xy(shapely.Polygon(ring),np.arange(w)[None,:],np.arange(h)[:,None])
  pred=np.zeros((h,w))
  if i in mailles:
   famille,x,y,sol,nv,nf,raw=mailles[i]
   v=vv[base:base+nv];base+=nv
   v[:,:2]-=[ouest,nord]
   q=np.frombuffer(raw,'<u2',offset=6*nv)
   grille(v.ctypes.data,q.ctypes.data,nf,w,h,pred.ctypes.data)
   ground=sol*.1
   maxi=v[:,2].max()
   locked=famille=='toits' or i in patches and patches[i][0]>0
  else:
   ground=p.get('a',0);maxi=ground+p['h'];famille='bdtopo';locked=False
   pred[:]=maxi
  # On garde également les retours du sol et de la végétation pour le diagnostic.
  y,x=np.nonzero(masque&(zz>0)&(zz<250))
  mesure=np.column_stack((x+ouest,y+nord,zz[y,x],pred[y,x])).astype('f')
  result.append((i,int(geo[i]),p,rings,pts,famille,ground,maxi,locked,mesure))
 with (dossier/(fichier.stem+'.pkl')).open('wb') as out:
  pickle.dump((hashlib.sha256(fichier.read_bytes()).hexdigest(),result),out,protocol=5)
if __name__=='__main__':
 subprocess.run(['g++','-O3','-shared','-fPIC',str(ici/'cellules.cpp'),'-o',str(dossier/'cellules.so')],check=True)
 grille=ctypes.CDLL(str(dossier/'cellules.so')).grille
 grille.restype=None
 grille.argtypes=[ctypes.c_void_p]*2+[ctypes.c_int]*3+[ctypes.c_void_p]
 mailles=dict(lecture())
 assert len(mailles)==157628
 print('Maillages lus',len(mailles),flush=True)
 total=0
 for line in reversed(list(gzip.open(tuiles))):
  key,rows=json.loads(line)
  analyser(key,rows,mailles)
  total+=len(rows)
  print(key,total,flush=True)
 assert total==165383
