"""Contrôle photométrique de la signalisation et graphe de priorité.
Usage python peinture.py <dossier v7> <dossier v8> <dossier de contrôle>
Les dossiers contiennent les JPEG IGN d'origine et leurs catalogues. Les
liens individuels restent disponibles dans le journal ortho-detail.csv.
"""
import numpy as np,math,gzip,csv,sys,json,hashlib,collections,pickle
from pathlib import Path
from PIL import Image
from shapely import STRtree,LineString,Polygon
from collections import defaultdict
A=Path(__file__).resolve().parents[2]/'app/src/main/assets/atlas'
v7,v8,sortie=map(Path,sys.argv[1:4])
if len(sys.argv)>4:rows=pickle.load(open(sys.argv[4],'rb'))
else:
 rows={}
 for f in sorted((A/'data/sols').glob('*.bin')):
  for r in json.load(gzip.open(f)):
   if r.get('motor') or r['kind'] in ('stripe','ink'):rows.setdefault(r['uid'],r)
catalogue={}
for r in json.loads((v7/'provenance.json').read_text()):
 catalogue[r['id']]=(v7/'raw'/(r['id']+'.jpg'),r['cx']-150,r['cy']-150,.15,r['url'])
for r in json.loads((v8/'all.json').read_text()):
 catalogue[r['id']]=(v8/'raw'/(r['id']+'.jpg'),r['x'],r['y'],r['step'],r['url'])
groups=defaultdict(list)
records=[]
for r in rows.values():
 if r['kind']=='ink':
  groups[r['tile']].append(r)
  records.append(r)
print('éléments',len(records),'zones',len(groups),flush=True)
stats={}
with open(sortie/'ortho-detail.csv','w',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f,delimiter=';',lineterminator='\n');w.writerow(['fiche','x','y','pas_m','largeur_px','hauteur_px','marques','sha256','source_ign'])
 for ident,(path,x0,y0,step,url) in catalogue.items():
  rr=groups[ident]
  if not path.exists():print('absent',ident);continue
  im=Image.open(path);nx,ny=im.size
  w.writerow([ident,x0,y0,step,nx,ny,len(rr),hashlib.sha256(path.read_bytes()).hexdigest(),url])
  if not rr:continue
  I=np.asarray(im.convert('L'))
  u=[];v=[];idx=[];ev=[]
  for j,r in enumerate(rr):
   p=r['xy']
   for a,b in zip(p,p[1:]):
    dx,dy=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dy)
    if L<.04:continue
    for i in range(n:=max(3,math.ceil(L/.28))):
     k=(i+.5)/n;X=(a[0]+k*dx-x0)/step-.5;Y=(a[1]+k*dy-y0)/step-.5
     if 4<=X<nx-4 and 4<=Y<ny-4:
      idx.append(j);u.append((X,Y));v.append((-dy/L,dx/L))
  if not idx:continue
  P=np.array(u)[:,None,:]+np.array(v)[:,None,:]*np.array([-3.5,-2.75,-.53,0,.53,2.75,3.5])[None,:,None]
  pix=I[np.rint(P[:,:,1]).astype(int),np.rint(P[:,:,0]).astype(int)].astype('f')
  centre=pix[:,2:5].mean(axis=1);g=pix[:,:2].mean(axis=1);d=pix[:,-2:].mean(axis=1)
  diff=centre-np.maximum(g,d)
  n=np.bincount(idx,minlength=len(rr))
  ok=np.bincount(idx,(diff>=12)&(centre>=96),minlength=len(rr))
  gain=np.bincount(idx,np.clip(diff,-18,80),minlength=len(rr))
  for j,r in enumerate(rr):
   if n[j]:stats[r['uid']]=(int(n[j]),round(float(ok[j]/n[j]),3),round(float(gain[j]/n[j]),2))
print('mesurés',len(stats),flush=True)
# Une paire n'est substituable que si elle suit la même direction, la même
# bande transversale et la même portion longitudinale.
lines=[LineString(r['xy'])for r in records]
index=STRtree(lines)
ai,bi=index.query(lines,predicate='dwithin',distance=.65)
candidates=[];angles=[]
for i,j in zip(ai,bi):
 if i>=j:continue
 r,s=records[i],records[j]
 if r.get('manual') and s.get('manual'):continue
 if r.get('yellow')!=s.get('yellow'):continue
 if r['type']!=s['type'] and not {r['type'],s['type']}<={'dash','line'}:continue
 if r['type'] not in ('dash','line','bar','arrow'):continue
 a,b=lines[i],lines[j]
 if r['type']=='arrow':
  if a.hausdorff_distance(b)<.45:candidates.append((int(i),int(j),0.,1.))
  continue
 if a.length<b.length:a,b=b,a
 if b.length<.05:continue
 (x,y),(u,v)=a.coords[0],a.coords[-1];l=math.hypot(u-x,v-y)
 if l<.05:continue
 X,Y=(u-x)/l,(v-y)/l
 (p,q),(f,h)=b.coords[0],b.coords[-1]
 if abs((p-f)*X+(q-h)*Y)<.99*b.length:continue
 s0,s1=sorted([(p-x)*X+(q-y)*Y,(f-x)*X+(h-y)*Y])
 ov=(min(s1,l)-max(0,s0))/b.length
 if ov<.48:continue
 lateral=max(abs((p-x)*Y-(q-y)*X),abs((f-x)*Y-(h-y)*X))
 if lateral>.64:continue
 angles.append([i,j,lateral,ov])
 if ov>.78 and lateral<min(.215,(r['w']+s['w'])*.53):candidates.append((int(i),int(j),lateral,ov))
print('paires',len(candidates),len(angles),flush=True)
def score(i):
 r=records[i];n,s,d=stats.get(r['uid'],(0,0,0))
 return (int(bool(r.get('manual'))),s*2+min(.45,lines[i].length*.07)+d*.018,-r['uid'])
retire={}
for i,j,d,v in sorted(candidates,key=lambda k:max(score(k[0]),score(k[1])),reverse=True):
 if i in retire or j in retire:continue
 a,b=sorted([i,j],key=score,reverse=True)
 if lines[a].length<.82*lines[b].length and not records[a].get('manual'):a,b=b,a
 if records[b].get('manual'):continue
 retire[b]=(records[a]['uid'],'même trace')
# Refuser la superposition avec les bandes d'un passage piéton réel.
bands=[Polygon(g) for r in rows.values()if r['kind']=='stripe' for g in r['stripes'] if len(g)>=3]
tree=STRtree(bands)
for i in set(tree.query(lines,predicate='intersects')[0]):
 r=records[i]
 if i in retire or r.get('manual') or r['type'] not in ('line','dash') or lines[i].length>5.8:continue
 if any(bands[j].buffer(.055).intersection(lines[i]).length>lines[i].length*.75 for j in tree.query(lines[i])):retire[i]=('passage','bande piétonne')
print('retraits',len(retire),flush=True)
with gzip.open(sortie/'peinture.csv.gz','wt',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f,delimiter=';',lineterminator='\n');w.writerow(['uid','origine','type','x','y','longueur_m','points','part_contraste_12','gain','masque_par','motif'])
 for i,r in enumerate(records):
  w.writerow([r['uid'],r['tile'],r['type'],*r['xy'][0],round(lines[i].length,2),*stats.get(r['uid'],('','','')),*retire.get(i,('',''))])
if len(sys.argv)>4:pickle.dump((records,angles,stats,retire),open('/dev/shm/roc/doublons.pkl','wb'))
(A/'traits-releves.js').write_text('// Généré par outils/rocade/peinture.py. Les observations restent dans le calque de contrôle.\nexport const dejaPeint=new Set('+json.dumps(sorted(records[i]['uid']for i in retire))+')\n')
