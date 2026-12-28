"""Relecture des triangles LiDAR dans Blender, en décimètres. Ne déplace aucun plan XY."""
from pathlib import Path
import bpy,sys,struct,gzip,json,base64,math
from collections import Counter
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
folder=Path(sys.argv[sys.argv.index('--')+1])
root=Path(__file__).resolve().parents[2]
atlas=root/'app/src/main/assets/atlas'
levels=json.load((folder/'terrasses.json').open())
protected=set(int(k)for k in levels)
protected.update([20718164,20718450,44278282,44275655,44276833,44651248])
protected.update(x['bid'] for x in json.load(open(atlas/'data/visites.json')))
for line in gzip.open(folder/'tuiles.gz'):
 for i,p,*_ in json.loads(line)[1]:
  if p['u']=='Religieux' or p['n'] not in ('Indifférenciée','Industriel, agricole ou commercial'):protected.add(i)
def tile(f):
 raw=gzip.open(f).read();k=4
 for _ in range(struct.unpack_from('<I',raw)[0]):
  i,x,y,g,n,t=struct.unpack_from('<IiihHH',raw,k);k+=18
  v=np.frombuffer(raw,'<i2',offset=k,count=n*3).reshape((n,3))
  q=np.frombuffer(raw,'<u2',offset=k+6*n,count=t*3).reshape((t,3))
  yield i,x,y,g,v,q
  k+=6*(t+n)
 assert k==len(raw)
def adjust(v,q):
 # Les arêtes des maillages Blender donnent les voisins, sans compter deux fois
 # les diagonales communes à deux facettes. Écarter les arêtes trop longues.
 tmp=bpy.data.meshes.new('Diagnostic')
 tmp.from_pydata(v.tolist(),[],q.tolist())
 ij=np.empty((len(tmp.edges),2),dtype=np.int32)
 tmp.edges.foreach_get('vertices',ij.ravel())
 u,w=ij.T;dist=np.sum((v[u,:2]-v[w,:2])**2,axis=1)
 mask=(dist>=4)&(dist<62**2)
 i,j=np.r_[u[mask],w[mask]],np.r_[w[mask],u[mask]]
 z=v[:,2];n=len(z)
 count=lambda a=None:np.bincount(i,a,minlength=n)
 N=count()
 avg=count(z[j])/np.maximum(N,1)
 sd=np.sqrt(count((z[j]-avg[i])**2)/np.maximum(1,N))
 low=np.full(n,1e5);high=np.full(n,-1e5)
 np.minimum.at(low,i,z[j]);np.maximum.at(high,i,z[j])
 # Une pointe isolée doit dépasser TOUS les voisins et leurs variations,
 # et au moins quatre arêtes doivent la confirmer. Déplacement borné à 1,6 m.
 dz=avg-z
 isolated=(N>=4)&(sd<4.2)&((z<low-6)|(z>high+6))&(abs(dz)>10)&(abs(dz)<36)
 # Écarts sur pans presque plans uniquement. Un faîtage ou un ressaut appuyé
 # par un voisin de niveau comparable ne doit pas être raboté.
 flat=(N>=3)&(sd<2.8)&(high-low<=7)&(abs(dz)>=2.5)&(abs(dz)<=10)&((z<low-1)|(z>high+1))
 zz=z+np.where(isolated,np.clip(np.rint(dz*.83),-16,16),np.where(flat,np.rint(dz*.58),0))
 co=v.copy();co[:,2]=zz
 tmp.vertices.foreach_set('co',co.astype(np.float32).ravel())
 result=np.empty(co.shape,dtype='f')
 tmp.vertices.foreach_get('co',result.ravel())
 bpy.data.meshes.remove(tmp)
 return result[:,2].astype(int)-z.astype(int),int(isolated.sum()),int(flat.sum())
def plate(i,parts):
 coords=[];faces=[]
 for h,rings in parts:
  off=len(coords)
  loops=[[Vector((x,-y,h)) for x,y in ring] for ring in rings]
  coords.extend(tuple(x)for loop in loops for x in loop)
  for a,b,c in tessellate_polygon(loops):
   a+=off;b+=off;c+=off
   x,y,_=coords[a];u,v,_=coords[b];s,t,_=coords[c]
   area=(u-x)*(t-y)-(v-y)*(s-x)
   if abs(area)<.1:continue
   faces.append((a,b,c) if area>0 else (a,c,b))
 m=bpy.data.meshes.new('Toiture '+str(i))
 m.from_pydata(coords,[],faces)
 assert not m.validate(),i
 xyz=np.empty((len(coords),3),dtype='f')
 m.vertices.foreach_get('co',xyz.ravel())
 xyz[:,1]*=-1
 # Rétablir l’orientation sud positive du moteur.
 pts=xyz.astype(int)
 inv=np.array(faces,dtype=int)[:,[0,2,1]]
 meters=sum(p.area for p in m.polygons)/100
 bpy.data.meshes.remove(m)
 return pts,inv,meters
bpy.ops.wm.read_factory_settings(use_empty=True)
metrics=Counter()
index={};db={};sources=json.load(open(folder/'controle.json'))
reports={r['id']:r for r in sources}
for sub in ('mns','toits'):
 for k,f in enumerate(sorted((atlas/'data'/sub).glob('*/*.bin'))):
  points=[];polys=[];refs=[];n=0
  for i,x,y,g,v,q in tile(f):
   metrics['lus']+=1
   if str(i)in levels:
    verts,tri,area=plate(i,levels[str(i)])
    assert abs(area-reports[i]['aire'])<.35, (i,area,reports[i])
    assert len(verts)<65535 and len(tri)>0
    metrics['avant']+=len(q)
    metrics['apres']+=len(tri)
    metrics['plateaux']+=1
    verts[:,:2]-=[x,y]
    assert np.abs(verts).max()<=32767
    db[i]=struct.pack('<HH',len(verts),len(tri))+verts.astype('<i2').tobytes()+tri.astype('<u2').tobytes()
    continue
   if i in protected or len(v)<5:continue
   points.append(v.astype(float))
   polys.append(q.astype(int)+n)
   refs.append((i,n,len(v)))
   n+=len(v)
  if not refs:continue
  delta,count,smooth=adjust(np.concatenate(points),np.concatenate(polys))
  metrics['pointes']+=count;metrics['reprises']+=smooth
  for i,off,nv in refs:
   d=delta[off:off+nv]
   hit=np.flatnonzero(d)
   if not len(hit):continue
   metrics['pans']+=1
   db[i]=struct.pack('<HH',0,len(hit))+b''.join(struct.pack('<Hb',j,d[j])for j in hit)
  if k%60==0:print(sub,k,metrics,flush=True)
assert metrics['lus']==157628 and metrics['plateaux']==len(levels)
data=b''.join(struct.pack('<I',i)+row for i,row in sorted(db.items()))
metrics['octets']=len(data)
(atlas/'corrections-blender.js').write_text("// Blender · IGN MNS et LiDAR HD · Licence ouverte 2.0\nexport const paquet='"+base64.b64encode(data).decode()+"'\n")
summary=dict(metrics,terrasses=sources)
(root/'docs/bellebeille/toits.json').write_text(json.dumps(summary,ensure_ascii=False,indent=1)+'\n')
print(metrics,flush=True)
