"""Contrôle du bâti déjà diffusé. Conserve les mesures sources et les emprises BD TOPO."""
from mesures import *
from urllib.parse import parse_qs,urlsplit
subprocess.run(['g++','-O3','-shared','-fPIC',str(ici/'ajustement.cpp'),'-o',str(dossier/'ajustement.so')],check=True)
fn=ctypes.CDLL(str(dossier/'ajustement.so')).ajuster
P=ctypes.c_void_p;I=ctypes.c_int;D=ctypes.c_double
fn.argtypes=[P,I,P,I,P,I,I,D,D,P,P]
fn.restype=I
proteges={21066817,21320591,44299079,21320685,21320686,19824755,21066878,17961197,20718164,20718450,44278282,44651248,44276833}
proteges.update(r[0] for r in json.loads((racine/'docs/bellebeille/pans.json').read_text()))
for exemple in json.loads((racine/'docs/observations/references.json').read_text()).values():proteges.update(exemple['emprises'])
mailles=dict(lecture())
def preparer(liste,source):
 coord=list(map(float,parse_qs(urlsplit(source).query)['BBOX'][0].split(',')))
 orig=np.array((coord[0]+.5,coord[3]-.5))
 vs=[]
 for i,*_ in liste:
  if i not in mailles:continue
  famille,x,y,sol,nv,nf,raw=mailles[i]
  v=np.frombuffer(raw,'<i2',count=3*nv).reshape(nv,3).astype('f8')
  v[:,:2]+=[x,y];vs.append(v)
 if not vs:return
 vv=np.vstack(vs)*.1
 vv[:,:2]=(projection(vv[:,:2])-orig)*[1,-1]
 return vv
def ajuster(fichier):
 cle=fichier.stem
 u=(mns/(cle+'.url')).read_text().strip()
 sha,liste=pickle.loads(fichier.read_bytes())
 vv=preparer(liste,u)
 ptr=0;rows=[]
 for i,cc,p,rings,pts,family,ground,peak,lock,obs in liste:
  if i in mailles:
   famille,x,y,sol,nv,nf,raw=mailles[i]
   v=vv[ptr:ptr+nv];ptr+=nv
  n=len(obs)
  h=p['h']; e=p.get('e',0)
  variables=np.zeros(10)
  corr=[];haut=niv=0;alert=0
  limite=lock or i in proteges or p['u']=='Religieux' or p['n'] in ('Château','Tour, donjon','Chapelle','Eglise','Tribune','Moulin à vent')
  compte=erreur=lim=0
  if n>0 and ground>0:
   z=obs[:,2];base=obs[:,3]
   echant=(base>0)&(z>ground+max(1.,min(3.,.31*h)))&(z<ground+h+8)
   valid=z[echant]
   compte=len(valid)
   if compte:
    ecart=abs(valid-base[echant])
    erreur=float(ecart.sum());lim=int((ecart>1).sum())
    if compte>=16 and erreur/compte>1:alert=1
   if not limite and compte>=16 and compte>=n*.67 and n>=max(16,.78*p['m2']):
    if family=='mns':
     delta=np.zeros(nv,dtype='i1')
     q=np.frombuffer(raw,'<u2',offset=6*nv)
     ns=fn(v.ctypes.data,nv,q.ctypes.data,nf,obs.ctypes.data,n,i,ground,h,delta.ctypes.data,variables.ctypes.data)
     a,b,c,d,j,k,na,nb,de,df=variables
     # Les points réservés ne participent pas aux itérations.
     # Veto si la validation, les erreurs > 50 cm ou le biais se dégradent.
     if ns and d>=3 and (b-c)>=max(.015*a,.11*b) and k<=j and na>=nb and abs(df)<=abs(de)+.025*(a+d):
      corr=[(int(l),int(delta[l])) for l in np.flatnonzero(delta)]
     else:variables.fill(0)
    # Hauteur du front. Toits presque plans et sans grande dispersion seulement.
    # Les observations en surplomb des arbres ou des parcelles voisines sont écartées.
    if compte>=.84*n and compte>=24:
     vals=np.sort(valid)
     low,mid,high=(float(vals[int(frac*compte)])-ground for frac in (.10,.50,.90))
     if high-low<=.64 and 2.15<=mid<62 and abs(mid-h)>=.55 and abs(mid-h)<=(8 if p.get('estim') else min(3.2,max(1.65,h*.35))):
      if family=='bdtopo' or abs(mid-(float(np.median(base[echant]))-ground))<.32:
       haut=round(mid*10)
     if p['u']=='Résidentiel' and p['m2']>=40 and high-low<1.3 and abs(h-mid)<1.9 and 2.6<mid<46:
      candidat=round(mid/3.1)
      if candidat>=1 and 2.7<=mid/candidat<=3.5 and (not e or mid/e<2.1 or mid/e>4.9):
       if candidat!=(e or int(h/3.15+.5)):niv=candidat
  centre=tuple(map(float,((pts.max(0)+pts.min(0))/2)))
  rows.append((i,cc,family,p['m2'],h,e,ground,n,compte,erreur,lim,alert,corr,haut,niv,variables.tolist(),rings[0][0],centre))
 (dossier/(cle+'.bin')).write_bytes(pickle.dumps((u,sha,rows),protocol=5))
 return len(rows),sum(bool(r[12]) for r in rows),sum(bool(r[13]) for r in rows),sum(bool(r[14]) for r in rows)
total=np.zeros(4,dtype=int)
for f in sorted(mns.glob('*.tif')):
 tmp=dossier/(f.stem+'.pkl')
 assert tmp.is_file(),tmp
 total+=ajuster(tmp)
 print(f.stem,total,flush=True)
assert total[0]==165383
