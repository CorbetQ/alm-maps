"""Calage de négatifs IGN sur la série 1949, pour le paysage et les vues documentaires.
Les clichés restent obliques localement. Pas de précision cadastrale.
Cache en argument, orthos de 1949 à côté du cache dans 1950/x-y.img, au zoom 15.
"""
from pathlib import Path
import cv2 as cv,numpy as np,math,json,sys,concurrent.futures as cf
cv.setNumThreads(1)
z=Path(sys.argv[1])
photos=json.load(open(z/'choix.json'))
def uv(lon,lat):
 return np.array([(lon+180)/360*8388608,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*4194304])
def faire(k):
 v=photos[k];p=v['properties']
 im=cv.imread(str(z/'vols'/(k+'.jpg')),0)
 q=np.array([uv(*a) for a in v['geometry']['coordinates'][0][:-1]])
 cen=q.mean(axis=0)
 e=round(np.linalg.norm(q[2]-q[0]))
 x,y=np.floor(cen/256).astype(int)-2
 ref=np.zeros((1280,1280),np.uint8)
 for i in range(5):
  for j in range(5):
   path=z.parent/'1950'/f'{x+i}-{y+j}.img'
   if path.exists():ref[j*256:j*256+256,i*256:i*256+256]=cv.imread(str(path),0)
 sift=cv.SIFT_create(nfeatures=6500,contrastThreshold=.024)
 def sig(im):
  a,b=sift.detectAndCompute(cv.createCLAHE(clipLimit=1.6).apply(im),None)
  return np.float32([[*n.pt,n.angle,n.size] for n in a]),np.sqrt(b/(b.sum(1,keepdims=True)+1e-5))
 h,w=im.shape
 long=e*(1.38 if '0391' in k else .955 if '0411' in k else 1.04)
 s=long/w
 a,b=sig(cv.resize(im,None,fx=s,fy=s,interpolation=cv.INTER_AREA))
 r,t=sig(ref)
 if t is None or b is None:return
 if not len(r):return
 mat=cv.FlannBasedMatcher(dict(algorithm=1,trees=3),dict(checks=48)).knnMatch(b,t,k=5)
 pairs=[]
 for mm in mat:
  for m in mm[:4]:
   if m.distance>mm[-1].distance*.985:continue
   j=m.queryIdx
   i=m.trainIdx
   if not .63<r[i,3]/a[j,3]<1.6:continue
   rot=r[i,2]-a[j,2]
   if abs((rot+p['orientation']+90)%180-90)>28:continue
   A=a[j,:2]/s;C=r[i,:2]+[x*256,y*256]-cen
   rad=math.radians(rot)
   dr=(complex(*A)-complex(w/2,h/2))*s*complex(math.cos(rad),math.sin(rad))
   if abs(dr-complex(*C))>265:continue
   pairs.append((A,C))
 if len(pairs)<6:return
 A,C=map(np.float32,zip(*pairs))
 M,mask=cv.estimateAffinePartial2D(A,C,ransacReprojThreshold=4.5,maxIters=5000)
 if M is None:return
 ok=mask.ravel()==1
 scale=np.linalg.norm(M[0,:2])*w/e
 delta=np.linalg.norm(M@[w/2,h/2,1])
 percent=cv.contourArea(cv.convexHull(A[ok]))/w/h
 print(k,e,len(A),ok.sum(),round(percent,2),round(scale,2),round(delta),round(math.degrees(math.atan2(M[1,0],M[0,0]))),p['orientation'], flush=True)
 if ok.sum()>=10 and .68<scale<1.65 and percent>.09 and delta<205:
  M[:,2]+=cen
  return k,dict(M=M.tolist(),p=A[ok].tolist(),q=(C[ok]+cen).tolist())
def provenance(dest,pieces,x0,y0):
 # Chaque ligne encode des intervalles horizontaux [gauche,droite[ au zoom 15.
 # La valeur est le rang du négatif dans le catalogue embarqué, à partir de 1.
 # Stocker les transitions plutôt qu’une image de plusieurs centaines de Mo.
 import struct
 h,w=pieces.shape
 assert max(h,w)<65536
 with (dest/'sources1925.bin').open('wb') as f:
  f.write(struct.pack('>4i',x0*256,y0*256,w,h))
  for row in pieces:
   debut=np.r_[0,np.flatnonzero(row[:-1]!=row[1:])+1]
   f.write(struct.pack('>H',len(debut)))
   f.write(np.stack((debut,row[debut]),axis=1).astype('>u2').tobytes())

def assembler(ok,indirect=()):
 from terres import A,emprise
 zone=emprise()
 x0=min(i for i,j in zone)*4
 y0=min(j for i,j in zone)*4
 w=(max(i for i,j in zone)*4+4-x0)*256
 h=(max(j for i,j in zone)*4+4-y0)*256
 # Les 90 m de la grille urbaine sont indépendants du pas de 3,23 m de cette mosaïque.
 image=np.zeros((h,w),np.uint8)
 score=np.zeros_like(image)
 controle=[]
 catalogue={t['id']:n for n,t in enumerate(json.loads((A.parent/'chrono/pva1925.json').read_text()),1)}
 pieces=np.zeros((h,w),np.uint16)
 for k,a in sorted(ok.items(),key=lambda item:(item[0] in indirect,item[0])):
  n=catalogue[photos[k]['properties']['image_identifier']]
  M=np.array(a['M']).reshape(2,3).round(9)
  if 'p' in a:
   p=np.array(a['p'])
   q=np.array(a['q'])
   err=np.linalg.norm(p@M[:,:2].T+M[:,2]-q,axis=1)*3.23
   nb,mediane=len(p),round(float(np.median(err)),2)
  else:
   nb,mediane=a['nb'],a['mediane']
  im=cv.imread(str(z/'vols'/(k+'.jpg')),0)
  H,W=im.shape
  # Tirages sans leurs marges, lettrages, coins et bords les plus déformés.
  im=cv.resize(im,(W//2,H//2),interpolation=cv.INTER_AREA)
  H,W=im.shape
  lo,hi=np.percentile(im[H//9:-H//9,W//9:-W//9],[4,96])
  gris=np.clip(65+(im.astype(float)-lo)*130/max(20,hi-lo),22,232).astype(np.uint8)
  yy,xx=np.ogrid[-1:1:complex(H),-1:1:complex(W)]
  aplat=np.minimum(1-np.abs(xx),1-np.abs(yy))
  poids=(np.clip(aplat-.135,0,1)*200*(1+min(nb,60)/180)).astype(np.uint8)
  M[:,:2]*=2
  M[:,2]-=np.array([x0,y0])*256
  cx,cy=M@[W/2,H/2,1]
  L,T=max(0,int(cx)-690),max(0,int(cy)-690)
  R,B=min(w,int(cx)+690),min(h,int(cy)+690)
  if R<=L or B<=T:continue
  M[:,2]-=[L,T]
  d=cv.warpAffine(poids,M,(R-L,B-T))
  # Les liaisons par recouvrement ne peuvent remplacer un calage direct.
  m=d>score[T:B,L:R]
  if k in indirect:m &= score[T:B,L:R]==0
  pieces[T:B,L:R][m]=n
  score[T:B,L:R][m]=d[m]
  image[T:B,L:R][m]=cv.warpAffine(gris,M,(R-L,B-T))[m]
  controle.append([k,nb,mediane,[round(x,9) for x in np.array(a['M']).flatten()]])
 # Le masque évite de graver des bâtiments ou du texte dans le paysage.
 provenance(A.parent/'chrono',pieces,x0,y0)
 print(len(np.unique(pieces))-1,'négatifs contribuent à la mosaïque')
 del pieces
 mini=cv.resize(image,(w//4,h//4),interpolation=cv.INTER_AREA)
 (z/'terres').mkdir(exist_ok=True)
 np.savez_compressed(z/'terres/calage.npz',val=mini,x0=x0,y0=y0)
 dest=A.parent/'chrono/vols1925'
 def tuile(k,x,y):
  path=z.parent/'1950'/f'{x}-{y}.img' if k==15 else A.parent/f'chrono/fonds/1950/{k}/{x}/{y}.img'
  return cv.imread(str(path),0) if path.exists() else None
 for k in (15,13,11):
  pas=2**(15-k)
  liste=set((i*4//pas+u,j*4//pas+v) for i,j in zone for u in range(max(1,4//pas)) for v in range(max(1,4//pas)))
  for x,y in sorted(liste):
   l,t=(x*pas-x0)*256,(y*pas-y0)*256
   r,b=min(w,l+256*pas),min(h,t+256*pas)
   dec=image[max(0,t):b,max(0,l):r]
   if not np.any(dec):continue
   base=tuile(k,x,y)
   if base is None:continue
   fond=np.zeros((256*pas,256*pas),np.uint8)
   fond[max(0,-t):b-t,max(0,-l):r-l]=dec
   if pas>1:fond=cv.resize(fond,(256,256),interpolation=cv.INTER_AREA)
   # Teinte chaude pour les seules sources d'entre-deux-guerres.
   gris=np.where(fond>20,fond,base).astype(np.float32)
   teinte=np.where(fond>20,1.,0.)
   couleur=np.stack([gris-33*teinte,gris+3*teinte,gris+25*teinte],axis=2).clip(0,255).astype(np.uint8)
   dest.mkdir(parents=True,exist_ok=True)
   assert cv.imwrite(str(dest/f'{k}-{x}-{y}.webp'),couleur,[cv.IMWRITE_WEBP_QUALITY,86])
 suivi=Path(__file__).resolve().parents[2]/'versions/controles/Epoques/Calage1925.json'
 suivi.write_text('[\n'+',\n'.join(json.dumps(t) for t in controle)+'\n]\n')
 print(len(controle),'clichés,',len(list(dest.glob('*.webp'))),'tuiles',sum(t[1] for t in controle),'correspondances')
 print('Surface estimée, emprise de travail en km²',np.count_nonzero(image)*3.23**2/1e6)
 cv.imwrite(str(z/'mosaic.png'),cv.resize(image,(w//8,h//8),interpolation=cv.INTER_AREA))

if __name__=='__main__':
 if '--recalculer' in sys.argv:
  with cf.ThreadPoolExecutor(2) as pool:
   ok=dict(pair for pair in pool.map(faire,photos) if pair)
  (z/'refine.json').write_text(json.dumps(ok))
 if '--recalculer' in sys.argv or '--importer' in sys.argv:
  assembler(json.loads((z/'refine.json').read_text()))
  suivi=Path(__file__).resolve().parents[2]/'versions/controles/Epoques/Indirect1925.json'
  suivi.write_text('[]\n')
 else:
  suivi=Path(__file__).resolve().parents[2]/'versions/controles/Epoques/Calage1925.json'
  assembler({k:dict(nb=n,mediane=e,M=m) for k,n,e,m in json.loads(suivi.read_text())},set(json.loads(suivi.with_name('Indirect1925.json').read_text())))
