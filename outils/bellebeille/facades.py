"""Blender en mode arrière-plan. Les coordonnées sur chaque pan sont en mètres.
L'origine d'une façade est le milieu du bord BD TOPO, l'axe Y pointe vers la rue.
Une ombre sur l'image ne constitue pas un relevé de menuiserie : voir docs/observations.
"""
import json, math, bpy, base64, struct, bmesh
from pathlib import Path
src=Path(__file__).resolve().parent
root=src.parents[1]
out=root/'docs/bellebeille'
pans=json.load(open(src/'pans.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
white=0xf5edda; limestone=0xe0c99e; slate=0x465573; shadow=0x263e50
steel=0x83969e; pane=0x497689; pale=0x9ebac2; copper=0xb36a40; red=0xcc3045
grey=0xc6cecc; blue=0x135e8d; gold=0xc7a569
C={};Buildings={};stats=[]
# Each section is separately editable in Blender, even for buildings with several wings.
def start(id,edge,nom,replace=True):
 global V,F,M,L,X,Y,nx,ny,names,I,N,signs
 X,Y,nx,ny,L,observed=pans[f'{id}-{edge}']
 I=id;N=nom
 V=[];F=[];M=[];signs=[]
 Buildings.setdefault(id,[replace,[]])
def add(points,faces,col):
 p=len(V)
 V.extend(points)
 for f in faces:
  F.append(tuple(k+p for k in f));M.append(col)
def slab(front,y,d,col):
 n=len(front)
 add([(a,t,b) for t in (y-d/2,y+d/2) for a,b in front],
  [list(range(n)),list(range(2*n-1,n-1,-1))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],col)
def box(x,y,z,w,d,h,c):
 slab([(x-w/2,z),(x+w/2,z),(x+w/2,z+h),(x-w/2,z+h)],y,d,c)
def beam(x,z,X,Z,y,w,d,col):
 a=math.atan2(Z-z,X-x);u=-math.sin(a)*w/2;v=math.cos(a)*w/2
 slab([(x+u,z+v),(X+u,Z+v),(X-u,Z-v),(x-u,z-v)],y,d,col)
def disk(x,y,z,r,d,col):
 slab([(x+math.cos(i*math.pi/12)*r,z+math.sin(i*math.pi/12)*r)for i in range(24)],y,d,col)
def drum(x,y,z,r,R,h,n,c):
 pts=[(x+t*math.cos(i*math.tau/n),y+t*math.sin(i*math.tau/n),Z) for t,Z in ((r,z),(R,z+h)) for i in range(n)]
 add(pts,[list(range(n)),list(range(n,n*2))]+[[i,(i+1)%n,(i+1)%n+n,n+i] for i in range(n)],c)
def titre(x,y,z,w,h,nom,ink=white,bg=shadow):
 box(x,y,z,w,.135,h,bg)
 signs.append([x,round(y+.079,3),z,w,h,nom,ink,bg])
def finish():
 mesh=bpy.data.meshes.new(N)
 # Local right × avant points down in the map frame and up in Blender.
 mesh.from_pydata(V,[],F)
 assert not mesh.validate(),N
 for k in dict.fromkeys(M):
  if k not in C:
   cm=bpy.data.materials.new('%06X'%k)
   cm.diffuse_color=[((k>>b&255)/255)**2.2 for b in [16,8,0]]+[1];C[k]=cm
  mesh.materials.append(C[k])
 slots={k:i for i,k in enumerate(dict.fromkeys(M))}
 for f,c in zip(mesh.polygons,M):f.material_index=slots[c]
 bm=bmesh.new();bm.from_mesh(mesh)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 assert not any(e for e in bm.edges if not e.is_manifold)
 bm.to_mesh(mesh);bm.free();mesh.update();mesh.calc_loop_triangles()
 obj=bpy.data.objects.new(N,mesh)
 sc.collection.objects.link(obj)
 obj['IGN']=I;obj['Hauteur relative']=True;obj['Enseignes']=json.dumps(signs,ensure_ascii=False)
 obj.location=(X,-Y,0);obj.rotation_euler.z=math.atan2(nx,ny)
 coords=[round(x*100) for p in mesh.vertices for x in p.co]
 b=bytearray(struct.pack('<H',len(mesh.vertices)))+struct.pack('<%dh'%len(coords),*coords)
 cols=list(slots)
 for t in mesh.loop_triangles:
  assert t.area>.000001,(N,t.area)
  col=cols[t.material_index]
  # Bake consistent cartoon shading into spans. No per-frame material processing.
  a,bn,c=t.normal
  light=min(1.09,.92+.16*c+.10*(bn*ny+a*nx)-.045*(a*ny+bn*nx))
  b+=struct.pack('<HHHBBB',*t.vertices,*(min(255,round((col>>i&255)*light)) for i in (16,8,0)))
 Buildings[I][1].append([X,Y,nx,ny,round(L,1),base64.b64encode(b).decode(),signs])
 stats.append([I,N,len(mesh.vertices),len(mesh.loop_triangles)])
def vitrage(x,y,z,w,h,n,c=shadow):
 box(x,y,z,w,.15,h,pane)
 for k in range(n+1):box(x+w*(k/n-.5),y+.08,z,.103,.15,h,c)
 box(x,y+.08,z+h*.66,w,.12,.104,c)
def pignon(x,y,z,w,h,d,c):
 slab([(x-w/2,z),(x+w/2,z),(x,z+h)],y,d,c)
 for j in [-1,1]:beam(x+j*(w/2+.12),z-.07,x,z+h+.04,y,.15,d+.2,white)
 box(x,y,z-.1,w+.19,d+.18,.155,white)
def logis(w,h,n,c,shutters=False):
 box(0,.044,-.37,w,.49,h+.37,c)
 for t in [0,.48,.96]:box(0,.31,t*h,w+.14,.29,.19,white)
 for i in range(n):
  x=(i-(n-1)/2)*w/n
  for j in range(2):
   door=i==n//2 and not j
   z=h*(j*.48+(.004 if door else .098))
   H=h*(.386 if door else .299);W=min(1.65,w/n*.41)
   box(x,.34,z-.083,W+.29,.178,H+.26,white)
   box(x,.44,z,W,.067,H,shadow if door else pane)
   box(x,.483,z,.068,.07,H,white)
   box(x,.483,z+.67*H,W,.07,.07,white)
   box(x,.46,z+H+.14,W+.44,.23,.13,white)
   if shutters and not door:
    for s in [-1,1]:box(x+s*W*.82,.33,z,.414*W,.13,H,0x829394)
def lucarne(x,z):
 box(x,-.64,z-.48,1.52,1.78,1.83,limestone)
 box(x,.305,z-.1,1.07,.15,1.3,shadow)
 box(x,.43,z-.1,.096,.1,1.32,white)
 pignon(x,-.53,z+1.4,1.97,.91,1.96,white)
def tour(x,y,z,r,h,n):
 drum(x,y,-.4,r,r,z+.4,n,0xc3b294)
 drum(x,y,z-.89,r+.07,r+.29,.6,n,white)
 drum(x,y,z-.32,r+.35,r+.35,.35,n,limestone)
 drum(x,y,z,r+.42,.059,h,n,slate)
 drum(x,y,z+h-.03,.062,.025,.79,8,gold)
def arc(x,z,w,d,h,c,glass=False):
 # Convex surface made up of short, tangent chords.
 for k in range(12):
  def pt(i):
   t=i/6-1
   return (x+t*w*.5,.34+d*(1-t*t))
  a,b=pt(k);u,v=pt(k+1)
  add([(X,Y+j,Z)for Z in [z,z+h]for X,Y in [(a,b),(u,v)]for j in [0,-.32]],
      [(0,1,3,2),(4,6,7,5),(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6)],c)
  if glass:box(a,b+.038,z,.099,.172,h,steel)
start(44187948,5,'Bauné • horloge et trois travées')
logis(7.43,7.19,3,0xe3c4a4,True)
pignon(0,.068,7.24,6.2,2.1,1.09,limestone)
disk(0,.717,8.05,.63,.18,slate);disk(0,.836,8.05,.51,.094,white)
beam(0,8.05,-.28,8.25,.913,.065,.09,shadow);beam(0,8.05,.087,8.46,.913,.054,.09,shadow)
titre(0,.56,3.196,2.27,.41,'MAIRIE',slate,white);finish()
start(44145511,5,'Pruillé • sas vitré')
box(2.45,.059,-.31,15.79,.355,3.12,0xefe1c5)
vitrage(2.55,1.51,-.14,3.57,2.62,4,white)
for i in [-1,1]:box(2.55+i*1.82,.74,-.14,.176,1.69,2.68,white)
pignon(2.55,.61,2.52,4.22,1.38,2.32,limestone)
for i in [-3.1,-.82,5.97,8.72]:vitrage(i,.325,.12 if i>0 else .7,1.74,2.29 if i>0 else 1.7,2,white)
titre(2.55,1.857,2.75,1.75,.39,'MAIRIE',shadow,white);finish()
start(44620846,26,'Mûrs-Érigné • aile civique')
box(0,.11,-.31,8.22,.51,6.77,white)
for z in [.45,3.91]:vitrage(0,.471,z,7.73,1.59,8,copper)
for i in [-3,0,3]:box(i,.63,-.26,.165,.31,6.67,copper)
pignon(0,.26,6.43,8.31,1.04,1.27,white)
titre(0,1.037,6.55,3.77,.44,'HÔTEL DE VILLE',slate,white);finish()
start(44592132,15,'Berthière • logis et colombier')
logis(6.36,5.76,3,0xcabc9e);tour(-5,-1.92,6.55,1.87,3.59,18)
box(1.78,-3.04,5.28,1.11,.86,5.29,copper);box(1.78,-3.04,10.36,1.41,1.1,.38,limestone);finish()
start(44958427,13,'La Perrière • travées sur le parc')
logis(20.91,8.23,7,0xe3cdac)
for x in [-8.9,-4.45,0,4.45,8.9]:lucarne(x,8.24)
for x in [-7,7]:
 box(x,-3.1,7.4,1.06,.92,6.95,0xb37459);box(x,-3.1,14.24,1.34,1.18,.4,white)
finish()
start(21319457,14,'La Thibaudière • tourelle et pavillon')
logis(19.2,11.31,5,0xd4c19e)
for x in [-6,-3,3,6]:lucarne(x,11.53)
tour(-10.22,-.78,13,2.06,6.42,8)
box(0,-2.14,10.4,5.3,5.57,4.13,limestone)
drum(0,-2.14,14.53,4.13,.14,6.14,4,slate)
lucarne(0,13.4);finish()
start(44381994,62,'Montriou • ailes en retour et tourelle')
logis(12.59,10.84,5,0xc9b99a)
for x in [-4.6,0,4.6]:lucarne(x,11.12)
tour(7.7,2.49,12.7,2.16,5.74,8)
for i in range(12):
 for x in [6.18,9.21]:box(x,4.01,i+.36,.34,.27,.68,white if i%2 else 0x8c8277)
finish()
start(44268637,68,'Musée du Génie • mur courbe ocre')
arc(-1,-.37,10.55,1.62,5.61,0xcd9257)
for i in [-1,0,1]:
 x=i*2.85
 beam(x-2.06,1.55,x+.06,1.55,1.99-abs(i)*.27,.61,.41,shadow)
arc(4.54,-.27,3.55,.98,5.72,white)
titre(4.54,1.451,2.68,3.9,.61,'MUSÉE DU GÉNIE',shadow,white);finish()
start(44268637,69,'Musée du Génie • pans nervurés')
box(0,.16,-.33,30.77,.44,8.99,0x344965)
for i in range(-24,25):box(i*.62,.44,.03,.096,.178,8.68,steel)
finish()
def hall(w,h,c=grey):
 box(0,.084,-.51,w,.516,h+.49,c)
 for j in range(1,int(w/1.53)):
  box((j-int(w/1.53)/2)*1.53,.39,.39,.092,.146,h-.54,0xabb7bb)
 box(0,.332,-.46,w+.044,.41,1.14,steel)
 box(0,.29,h-.23,w+.17,.52,.33,white)
start(44601797,10,'Framatome • hall à pignon bas')
hall(41.8,7.88,0xe2e4df);pignon(0,.064,7.86,41.85,1.56,1.02,grey)
box(9,.492,-.16,6.43,.25,5.75,shadow)
for j in range(8):box(9,.65,.25+j*.592,6.17,.071,.061,steel)
titre(1.46,.577,4.52,6.34,1.24,'FRAMATOME',blue,white);finish()
start(12256756,18,'Giffard Sirops • feuillage en résille')
hall(36.75,12.88,0x9ca8a7)
box(0,.517,4.44,36.59,.41,8.35,white)
for i in range(-9,10):
 x=i*1.892
 box(x,.74,4.53,1.55,.107,8.16,0x35b09d)
 for j in range(3):
  u=(1 if (i+j)%2 else -1)
  t=4.72+j*2.46+.33*math.sin(i)
  slab([(x-.68*u,t),(x+.16*u,t+.26),(x+.71*u,t+1.02),(x+.68*u,t+2.34),(x-.26*u,t+1.84),(x-.71*u,t+1.02)],.833,.063,0xd4eddb if j%2 else 0x167974)
  beam(x-.68*u,t,x+.55*u,t+1.85,.89,.06,.044,white)
vitrage(0,.636,-.18,7.1,4.57,6,white)
titre(0,.98,5.14,8.16,1.87,'GIFFARD',0x144b55,white);finish()
start(44646039,18,'Hitachi • pan sud',False)
hall(202.4,6.97,0xd3dadb)
titre(17,.64,3.54,16.3,2.52,'HITACHI',shadow,white);finish()
start(44259147,35,'Bull • signal et mâts',False)
box(0,1.61,-.58,2.2,.72,6.47,blue)
titre(0,2.018,3.92,2.15,1.62,'Bull',white,blue)
for i,c in enumerate([blue,white,red]):
 x=4.3+i*2.44
 drum(x,1.21,-.37,.094,.051,8.89,8,steel)
 box(x+.81,1.21,6.81,1.68,.041,1.34,c)
finish()
start(44293956,3,'Inovalys • angle courbe')
box(0,.12,-.29,47.08,.54,4.56,0xe2b66a)
vitrage(-7,.467,1.02,31.95,1.39,16)
arc(15,0,10.45,2.34,6.16,pane,True)
arc(15,2.84,10.63,2.43,.226,steel)
arc(15,6.09,11.55,2.87,.47,white)
titre(4,.59,2.89,5.88,1.05,'Inovalys',blue,white);finish()
start(44961745,31,'Hyper U • verrière nervurée')
vitrage(0,.47,-.32,38,5.74,28)
for k in range(-10,10):
 a=k*1.91;b=a+1.91;z=7.73-.0069*a*a;h=7.73-.0069*b*b
 beam(a,z,b,h,1.94,.26,5.92,pale)
 beam(a,z,b,h,4.932,.355,.27,white)
 box(a,1.98,z+.047,.144,6.05,.26,white)
 if k%4==0:box(a,4.77,-.32,.21,.23,z+.45,white)
box(19.1,4.77,-.32,.21,.23,5.71,white)
disk(0,5.09,6.53,1.87,.37,white);disk(0,5.31,6.53,1.67,.26,red)
titre(0,5.484,5.33,2.07,2.38,'U',white,red);finish()
start(44182193,28,'Super U • fronton sur parvis')
vitrage(0,.45,-.33,14.96,5.55,10)
pignon(0,1.58,5.2,15.38,4.34,3.88,pane)
for i in range(-5,6):
 h=4.35-.76*abs(i)
 box(i*1.37,3.61,5.22,.19,.16,h,white)
 if i%2:box(i*1.37,3.56,-.39,.24,.31,5.67,white)
disk(0,3.79,7,1.4,.28,red)
titre(0,4.013,5.97,1.67,2.01,'U',white,red);finish()
start(44961894,5,'Électro Dépôt • bardage et double sas')
hall(37.72,6.56,0x98a7af)
for x in [6.8,12.4]:vitrage(x,.632,-.37,5.2,3.56,4)
for x in [-15,-11,-7,-3,1]:vitrage(x,.56,1.16,2.94,1.54,2)
box(9.58,1.235,3.07,12.4,2.78,.26,shadow)
titre(9.58,.65,4.25,15.12,2.03,'ÉLECTRO DÉPÔT',0x222933,0xffac20)
titre(9.58,.65,3.46,15.12,.77,'ÉLECTROMÉNAGER   MULTIMÉDIA',white,shadow);finish()
# Façades composées de plusieurs emprises IGN. L’ancrage des trois
# décors est sur le parement extérieur (44257626/2, 44268640/5,
# 44259280/15) du bâtiment nommé, jamais sur sa séparation intérieure.
start(44257627,33,'ADEME • embrasure vermillon',False)
box(0,.11,-.34,13.16,.52,13.58,0x899597)
for j in range(3):
 vitrage(.24,.574,3.34+2.99*j,11.76,2.51,12,steel)
 box(.24,.52,5.86+2.99*j,11.76,.37,.45,white)
box(-6.19,1.02,3.04,.81,2.87,10.36,0xd63121)
box(0,1.05,12.29,12.87,2.79,.74,0xc53723)
box(0,2.55,12.84,13.29,.21,.58,steel)
box(0,1.21,2.86,13.23,2.98,.53,steel)
box(6.23,1.12,3,.68,2.97,10.42,steel)
box(-6.19,2.52,3,.83,.21,10.42,steel)
finish()
for id,edge,w,h,rise in [(44142460,2,28.22,5.11,2.77),(44142461,5,20.14,5.84,2.3),(12257389,2,20.08,7.13,2.42)]:
 start(id,edge,'Rousseau • pignon sur cour '+str(id),False)
 box(0,.15,-.36,w,.495,h+.37,0xe4ddbb)
 pignon(0,.19,h,w,rise,.83,0xdedbc3)
 x=w*.18
 box(x,.52,-.22,w*.33,.37,h*.87,shadow)
 box(x,.78,h*.83,w*.37,.8,.24,steel)
 for a in [-1,1]:
  box(x+a*w*.168,.69,-.24,.15,.22,h*.88,steel)
 finish()
# On the remaining unconfirmed sites infer only a structural rhythm from measured spans.
for id,edge,w,h,nom in [
 (44144097,11,35.18,6.1,'Bouvet'),(44960564,8,39.76,6.42,'Giffard • Avrillé'),
 (44142457,7,27.75,5.55,'Rousseau'),(44257627,21,36,10.14,'ADEME'),
 (44259278,5,32.2,9.97,'Belle-Beille • Lettres'),(44800628,1,54.44,4.28,'CESAME'),
 (44960591,3,33,5.75,'Carrefour Market'),(14404326,2,191.75,12.41,'Logistique • quais est'),
 (44279820,14,18.86,19.65,'Saint-Serge • aile est'),(44648699,11,24.45,16,'Saint-Léonard • aile nord')]:
 start(id,edge,nom,id in (44960591,44960564))
 end=w/2
 if id==14404326:
  box(0,.22,-.44,w,.51,12.98,0x444c5b)
  box(0,.45,h-.18,w,.38,.31,steel)
  # Les séries de portes et les numéros verts sont indicatifs.
  for group in [-2,-1,0,1,2]:
   for i in [-2,-1,0,1,2]:
    x=group*36+i*5.52
    box(x,.61,.16,4.27,.55,4.33,shadow)
    box(x,.85,.41,3.69,.136,3.88,steel)
    box(x,.947,3.16,2.98,.082,.48,shadow)
    box(x,.55,6.38,1.01,.22,4.52,pale)
    box(x,.66,7.88,1.01,.14,.12,white)
    box(x,.68,4.76,.94,.18,1.36,0x9aca5d)
   if group<2:
    box(group*36+18,.56,6.43,8.2,.36,4.74,shadow)
    vitrage(group*36+18,.87,6.77,7.77,4.13,9,steel)
 elif id==44960591:
  box(0,.15,-.43,32.96,.575,6.21,0x919ca5)
  vitrage(0,.59,.03,14.4,5.25,12,steel)
  vitrage(0,.78,-.13,7.6,2.79,4,steel)
  box(0,1.21,5.21,17.33,2.98,.32,grey)
  box(-10.2,.75,.01,.21,.23,5.02,steel)
  titre(-10.2,.96,4.34,4.87,1.18,'Carrefour',blue,white)
  titre(-10.2,.96,3.59,4.87,.74,'market',white,red)
  for j in [-5,-3,3,5]:drum(j,2.6,-.26,.11,.11,1.28,8,steel)
 elif id==44960564:
  mint=0x8bc4b8
  box(0,.12,-.33,8.27,.55,4.52,shadow)
  vitrage(0,.585,-.27,8.05,3.54,6,mint)
  box(0,1.31,3.29,8.46,3.08,.67,mint)
  for side in [-1,1]:
   box(side*3.99,1.44,-.25,.182,2.52,3.55,pane)
   box(side*3.99,2.69,-.25,.184,.22,3.61,mint)
   box(side*.23,.815,.9,.052,.098,.61,steel)
  titre(0,.774,1.66,3.07,.42,'L’espace Menthe-Pastille',white,pane)
  box(0,1.65,-.194,8.49,3.67,.24,limestone)
 elif id in [44144097,44142457]:
  for s in [-1,1]:
   box(s*(end-.21),.205,-.13,.37,.57,h+.17,steel)
   box(s*end*.68,.16,.01,.25,.35,h,grey)
  box(0,.27,h-.29,w,.55,.31,grey)
  if id==44142457:pignon(0,.25,h,w,2.59,1.02,0xc0ad90)
 else:
  n=round(w/3.2);m=round(h/3.55)
  for j in range(m):
   box(0,.153,h*(j+.925)/m,w,.661,.174,grey)
  for k in range(n+1):
   box(w*(k/n-.5),.129,-.35,.119,.44,h+.35,0x97abb2)
 finish()
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  s=a.spaces.active;s.shading.color_type='MATERIAL';s.clip_end=160000
  s.region_3d.view_location=(17773,3149,4);s.region_3d.view_distance=16
  s.overlay.show_floor=False
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Facades.blend'),compress=True)
(out/'pans.json').write_text(json.dumps(stats,ensure_ascii=False,indent=1)+'\n')
(root/'app/src/main/assets/atlas/facades-blender.js').write_text('// Blender · attributs et repères des pans en mètres\nexport const pans='+json.dumps(Buildings,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(Buildings),len(stats),sum(a[3] for a in stats))
