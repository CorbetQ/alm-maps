"""Blender 4.3. Les objets de la scène sont groupés par tuile, avec une clé IGN par face.
Usage : blender -b -t 3 --factory-startup --python-exit-code 1 -P outils/architecture/metropole.py -- repertoire
"""
import bpy
import gzip, json, math, struct, sys
from pathlib import Path
from collections import Counter
import numpy as np
from mathutils.geometry import tessellate_polygon
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
data=Path(__file__).resolve().parents[2]/'app/src/main/assets/atlas/data'
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'bellebeille'))
from lecture import correction
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'saint-aubin'/'controle'))
from lecture_mns import ajuster_mns
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'aquavita'/'volumes'))
from lecture_volumes import estimes,lire_volume
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'ardoisieres'))
from finition import SURFACES, habiller, axe, placage

def tile(file):
    raw=gzip.open(file,'rb').read()
    (n,)=struct.unpack_from('<I',raw)
    offset=4
    for _ in range(n):
        i,x,y,g,nv,nf=struct.unpack_from('<Iii h HH',raw,offset)
        offset+=18
        yield i, ajuster_mns(i,correction(i,(x,y,g,nv,nf,raw[offset:offset+6*(nv+nf)])))
        offset+=6*(nv+nf)
    assert len(raw)==offset

def palette(name,hexcolor):
    m=bpy.data.materials.new(name)
    m.diffuse_color=[(int(hexcolor[k:k+2],16)/255)**2.2 for k in (0,2,4)]+[1]
    return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.scene.unit_settings.system='METRIC'
    palette_locale=[palette(*p) for p in (('Tuffeau','EDD9B9'),('Ardoise','506383'),('Schiste','818698'),('Tuile','BD7452'),('Enduit','F3E8D6'),('Bardage','B2BCC0'),('Couverture claire','A0ADB3'),('Bois','BC936D'))]
    for mat,name in zip(palette_locale,SURFACES,strict=True):
        habiller(mat,name)
    return palette_locale

central={k:v for t in (data/'toits').glob('*/*.bin') for k,v in tile(t)}
# Les tuiles MNS ne suivent pas la même subdivision que les empreintes MVT.
lidar={k:v for t in (data/'mns').glob('*/*.bin') for k,v in tile(t)}
assert len(central)==6724 and len(lidar)==150904 and not (central.keys() & lidar.keys())
mats=reset()
summary=Counter()
index={}
batch=0
used=0
saved=[]
def save():
    global batch
    batch+=1
    scene=bpy.context.scene
    scene['Source']='IGN BD TOPO et LiDAR HD · Licence Ouverte 2.0 · Angers Loire Carte'
    scene['Provenance']='Attribut de face toit_estime pour les volumes déduits. Forme indicative, hors relevé LiDAR.'
    scene['Projection']='Mercator locale, origine 47.47 N, 0.555 O. X est, Y nord. Altitudes IGN69.'
    scene['Textures']='Matériaux intégrés. Période 3,20 m sur les murs et en projection horizontale des toits.'
    scene['Modele']='Enveloppes de surface sans plancher. Attribut de face bdtopo pour la sélection.'
    for scr in bpy.data.screens:
        for a in scr.areas:
            if a.type=='VIEW_3D':
                s=a.spaces.active
                s.shading.color_type='MATERIAL'
                s.clip_end=160000
                s.region_3d.view_distance=3800
                s.region_3d.view_location=origin
                s.overlay.show_floor=False
    fn='Angers-bati-%02d.blend'%batch
    bpy.ops.wm.save_as_mainfile(filepath=str(out/fn),compress=True)
    saved.append((fn,(out/fn).stat().st_size))
    print('enregistrement',saved[-1],dict(summary),flush=True)

for lineno,line in enumerate(gzip.open(out/'tuiles.gz')):
    key,rows=json.loads(line)
    points=[];faces=[];codes=[];materials=[];axes=[]
    for i,p,d,roof,rings in rows:
        rec=central.get(i) or lidar.get(i)
        start=len(points)
        first=len(faces)
        ground=p.get('a',0)
        if rec:
            X,Y,G,nv,nf,raw=rec
            ground=G/10
            pp=[((x+X)/10,-(y+Y)/10,max(ground+.28,z/10)) for x,y,z in struct.iter_unpack('<hhh',raw[:6*nv])]
            tris=struct.iter_unpack('<HHH',raw[6*nv:])
            summary['lidar']+=1
        elif i in estimes:
            ground,pp,tris=lire_volume(i)
            summary['estimes']+=1
            summary['bdtopo']+=1
        else:
            pp=[];tris=[];group=[]
            def tessellate():
                base=len(pp)-sum(map(len,group))
                for a,b,c in tessellate_polygon(group):
                    tris.append((a+base,b+base,c+base))
            for r in rings:
                if group and sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:]+r[:1]))>0:
                    tessellate()
                    group=[]
                group.append([Vector((x,-y,0)) for x,y in r])
                pp.extend((x,-y,ground+max(.55,p['h'])) for x,y in r)
            if i==20718243:
                # Décomposition contrainte de cette seule enveloppe de référence.
                # La triangulation Blender propose un triangle nul (10,1,9)
                # à Y commun. Garder les 12 sommets et les 10 faces valides.
                assert len(pp)==12 and pp[10][1]==pp[1][1]==pp[9][1]
                tris=[(5,11,10),(10,9,8),(8,7,6),(5,4,3),(0,2,1),
                      (11,5,0),(5,8,6),(2,5,3),(8,5,10),(2,0,5)]
                summary['enveloppe_retriangulee']+=1
            else:
                tessellate()
            summary['bdtopo']+=1
        points.extend(pp)
        rim={}
        for a,b,c in tris:
            x,y,_=pp[a];u,v,_=pp[b];s,t,_=pp[c]
            det=(u-x)*(t-y)-(v-y)*(s-x)
            if abs(det)<.00001:
                summary['degeneres']+=1
                continue
            if det<0:b,c=c,b
            faces.append((start+a,start+b,start+c))
            for j,k in ((a,b),(b,c),(c,a)):
                if rim.pop((k,j),None) is None:rim[j,k]=1
        assert first<len(faces), (i,'sans surface')
        roofend=len(faces)
        color=SURFACES.index(p['dessus'])
        materials.extend([color]*(roofend-first))
        base={}
        # Les décrochements entre deux surfaces sont fermés entre les deux
        # niveaux, sans doubler une paroi intérieure jusqu'au sol.
        if i in estimes:
            contour={}
            for a,b in rim:
                opposite=contour.pop((pp[b][:2],pp[a][:2]),None)
                if opposite is None:
                    contour[pp[a][:2],pp[b][:2]]=a,b
                else:
                    c,d=opposite
                    wall=list(dict.fromkeys([start+b,start+a,start+d,start+c]))
                    if len(wall)>=3:faces.append(tuple(wall))
            rim=contour.values()
        for a,b in rim:
            for j in (a,b):
                if j not in base:
                    base[j]=len(points)
                    points.append((*pp[j][:2],ground-.30))
            faces.append((start+b,start+a,base[a],base[b]))
        end=len(faces)
        codes.extend([i]*(end-first))
        materials.extend([SURFACES.index(p['mur'])]*(end-roofend))
        axes.extend([axe(rings)]*(end-first))
        assert i not in index and base
        index[i]=(key,start,len(pp),ground,tuple(base),first,end)
    # Blender construit les arêtes, les faces et le repère des normales. La fiche
    # de hauteur est relue depuis les sommets du maillage réellement créé.
    name='IGN '+key
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    assert not mesh.validate(), key
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    if not used:origin=points[len(points)//2]
    for mat in mats:mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',np.array(materials,dtype='i'))
    layer=mesh.attributes.new('bdtopo','INT','FACE')
    layer.data.foreach_set('value',np.array(codes,dtype='i'))
    flag=mesh.attributes.new('toit_estime','BOOLEAN','FACE')
    flag.data.foreach_set('value',np.fromiter((i in estimes for i in codes),dtype=np.bool_,count=len(codes)))
    coords=np.empty(3*len(points),dtype='f')
    mesh.vertices.foreach_get('co',coords)
    summary['coins_uv']+=placage(mesh,coords,materials,axes)
    zz=coords[2::3].tolist()
    for i,p,d,roof,rings in rows:
        ky,start,count,g,base,first,end=index[i]
        hs=sorted(zz[start+j]-g for j in base)
        top=sorted(zz[start:start+count])
        # Ignore les pics isolés tout en gardant les faîtages.
        h=hs[len(hs)//5]; peak=top[int((count-1)*.92)]-g
        index[i]=[round(h,2),round(max(0,peak-h),2),batch+1]
    summary['sommets']+=len(points)
    summary['faces']+=len(faces)
    summary['tuiles']+=1
    used+=len(points)
    if used>=1080000:
        save()
        mats=reset()
        used=0
    if lineno%20==0:print(lineno,dict(summary),flush=True)
if used:save()
assert len(index)==165383 and summary['lidar']==157628
assert summary['estimes']==7714 and summary['bdtopo']==7755
assert summary['degeneres']==0 and summary['enveloppe_retriangulee']==1
(out/'dimensions.json').write_text(json.dumps(index,separators=(',',':')))
(out/'bilan.json').write_text(json.dumps(dict(summary,secteurs=saved)))
print(dict(summary),flush=True)
