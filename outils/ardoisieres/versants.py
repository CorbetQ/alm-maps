"""Maquette Blender des versants ajustés. Une sélection par commune."""
import bpy, math, sys
from pathlib import Path
from collections import defaultdict
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from controle import inventaire, lignes, ROOT
from finition import SURFACES, habiller, placage, verifier, axe

base = Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Origine']='WGS84 47.47, -0.555 · X est, Y nord · Z IGN69'
scene['Sources']='IGN · BD TOPO, LiDAR HD · licence ouverte 2.0. Détails illustrés.'
scene['Usage']='Variantes des toits seuls. Masquer les faces de couverture de même bdtopo dans les enveloppes avant juxtaposition.'
mats=[]
for name, pigment in zip(SURFACES,('edd9b9','506383','818698','bd7452','f3e8d6','b2bcc0','a0adb3','bc936d')):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=[(v/255.)**2.2 for v in bytes.fromhex(pigment)]+[1.]
    habiller(mat,name)
    mats.append(mat)
cities=inventaire()
groups=defaultdict(list)
coverage={}
for i,v,q,edges in lignes(base/'versants.gz'):
    assert i not in coverage
    groups[cities[i]].append((i,v,q,edges))
    coverage[i]=None
for key,rows in lignes(base/'tuiles.gz'):
    for i,p,_,_,rings in rows:
        if i in coverage:
            coverage[i]=SURFACES.index(p['dessus']),axe(rings)
import json
names={k:row['commune'] for k,row in json.loads((ROOT/'outils/ardoisieres/cadrages.json').read_text()).items()}
assert len(groups)==29
caps=0
for code,roofs in groups.items():
    # Décaler localement l'objet de la commune pour garder la précision des petites rives.
    ox,oy=roofs[0][1][0]/10,-roofs[0][1][1]/10
    points=[];faces=[];codes=[];materials=[];axes=[];flags=[]
    for i,v,q,edges in roofs:
        material,(x0,y0,u,w)=coverage[i]
        start=len(points)
        first=len(faces)
        points.extend((x/10-ox,-y/10-oy,z/10) for x,y,z in zip(v[::3],v[1::3],v[2::3]))
        for a,b,c in zip(q[::3],q[1::3],q[2::3]):
            faces.append((start+a,start+c,start+b))
            flags.append(False)
        for j,k in edges:
            A=points[start+j]
            B=points[start+k]
            dx,dy=B[0]-A[0],B[1]-A[1]
            length=math.hypot(dx,dy)
            if length<.34:
                continue
            width=.135 if abs(A[2]-B[2])<.03 else .097
            l=len(points)
            for s in (-1,0,1):
                for x,y,z in [A,B]:
                    points.append((x+s*width*dy/length,y-s*width*dx/length,z+(-1.45*width if s else .105)))
            faces.extend(((l,l+2,l+3,l+1),(l+2,l+4,l+5,l+3)))
            flags.extend((True,True))
            caps+=1
        n=len(faces)-first
        axes.extend([(x0-ox,y0-oy,u,w)]*n)
        materials.extend([material]*n)
        codes.extend([i]*n)
    mesh=bpy.data.meshes.new(code+' '+names[code])
    mesh.from_pydata(points,[],faces)
    assert not mesh.validate(),code
    obj=bpy.data.objects.new(mesh.name,mesh)
    obj.location=(ox,oy,0)
    scene.collection.objects.link(obj)
    for m in mats: mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',np.array(materials,dtype='i'))
    mesh.attributes.new('bdtopo','INT','FACE').data.foreach_set('value',np.array(codes,dtype='i'))
    mesh.attributes.new('coiffe','BOOLEAN','FACE').data.foreach_set('value',np.array(flags,dtype=np.bool_))
    placage(mesh,np.array(points,dtype='f'),materials,axes)
    assert all(f.normal.z>0 for f in mesh.polygons)
assert caps==5798
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type=='VIEW_3D':
            s=area.spaces.active
            s.shading.color_type='MATERIAL'
            s.clip_end=160000
            s.region_3d.view_distance=180
            anchor=next(obj for obj in scene.objects if obj.name.startswith('49007'))
            s.region_3d.view_location=anchor.location+anchor.data.vertices[0].co
            s.overlay.show_floor=False
target=str(base/'Versants.blend')
bpy.ops.wm.save_as_mainfile(filepath=target,compress=True)
bpy.ops.wm.open_mainfile(filepath=target,load_ui=False)
seen=set()
for obj in bpy.context.scene.objects:
    verifier(obj.data)
    ns=np.empty(len(obj.data.polygons),dtype='i')
    obj.data.attributes['bdtopo'].data.foreach_get('value',ns)
    seen.update(set(ns))
    assert {cities[i] for i in ns}=={obj.name[:5]}
assert seen==coverage.keys()
print(len(seen),'couvertures et',caps,'coiffes revérifiées')
