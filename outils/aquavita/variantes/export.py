"""Depuis la racine du dépôt, Blender 4.3 en mode arrière-plan.
blender -b --factory-startup --python-exit-code 1 --python outils/aquavita/variantes/export.py -- /tmp/variantes
Le dernier argument est le dossier de décompression et de sortie Blender.
"""
import base64,bpy,json,math,struct,sys,zipfile
from pathlib import Path
from mathutils import Vector

d=Path(sys.argv[-1]).resolve()
d.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile('versions/controles/Saint-Aubin-2.3.0-complements.zip') as archive:
    for f in ('OSM/complements.blend','OSM/Contours.json','BD-TOPO/toitures.blend'):
        archive.extract(f,d)
osm={i:(r,h,p[0]) for i,r,h,p in json.load(open(d/'OSM/Contours.json'))}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='Aquavita • 67 variantes implantées'
sc.unit_settings.system='METRIC'
sc['Origine']='47,47° N, 0,555° O · X est, Y nord · m, IGN69'
sc['Sources']='© IGN BD TOPO, LiDAR HD et BD ORTHO • Licence Ouverte 2.0 • © contributeurs OpenStreetMap ODbL 1.0'
for key,file in [('IGN','BD-TOPO/toitures.blend'),('OSM','OSM/complements.blend')]:
    with bpy.data.libraries.load(str(d/file)) as (src,dst):
        dst.scenes=[n for n in src.scenes if key=='OSM' or n.startswith('02')]
    scene=dst.scenes[0]
    for c in scene.collection.children:
        sc.collection.children.link(c)
    bpy.data.scenes.remove(scene)
bpy.context.view_layer.update()
assert len(sc.objects)==67
# Les anneaux réutilisent les implantations et les équipements des maquettes originales.
def corriger(ob,i,ring):
    me=ob.data
    V=[v.co.copy() for v in me.vertices]
    F=[tuple(p.vertices) for p in me.polygons]
    K=[p.material_index for p in me.polygons]
    def face(ids,k):
        F.append(tuple(ids))
        K.append(k)
    def box(p,d,w,t,h,k):
        r=len(V)
        x,y,z=p
        for dz in [0,h]:
            for delta in [d*(a*w+b*t*1j)*.5 for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]:
                V.append(Vector((x+delta.real,y+delta.imag,z+dz)))
        for j in range(4):
            a,b=r+j,r+(j+1)%4
            face((a,b,b+4,a+4),k)
        face(range(r+3,r-1,-1),k)
        face(range(r+4,r+8),k)
    def rev(profiles,n=64):
        for j,(radius,height,k) in enumerate(profiles):
            a=len(V)
            V.extend(Vector((radius*math.cos(m*math.tau/n),radius*math.sin(m*math.tau/n),height)) for m in range(n))
            if j:
                for m in range(n):
                    p,q=a+m,a+(m+1)%n
                    face((p-n,q-n,q,p),k)
    if 'bdtopo' in ob:
        if ob['hypothèse']=='Serres et tunnels':
            return
        H=ob['hauteur_bdtopo']
        outline=max((q for q,k in zip(F,K) if k==11),key=len)
        rim=[complex(V[j].x,V[j].y) for j in reversed(outline)]
        def material(name,c):
            m=bpy.data.materials.new(name)
            m.diffuse_color=tuple((a/255)**2.2 for a in c)+(1,)
            me.materials.append(m)
            return len(me.materials)-1
        if i==4:
            orange=material('Terre cuite',(199,94,58))
            ambre=material('Ambre',(238,149,72))
        for a,b in zip(rim,rim[1:]+rim[:1]):
            l=abs(b-a)
            if l<1:continue
            u=(b-a)/l
            def bande(t,width,z,height,k,shift=.044):
                v=a+u*(t-1j*shift)
                box((v.real,v.imag,z),u,width,.094,height,k)
            # Les détails de bardage sont graphiques sauf les façades signalées
            # dans le carnet de contrôle. Les traits suivent chaque paroi réelle.
            bande(l*.5,l,.03,.51,11)
            bande(l*.5,l,H-.28,.22,6)
            centre=ob.matrix_world@Vector(((a.real+b.real)/2,(a.imag+b.imag)/2,0))
            count=max(1,round(l/3.3))
            if i==4 and centre.x<4915 and -centre.y>-1347:
                for j in range(count):
                    t=l*(j+.5)/count
                    bande(t,l/count-.05,2.95,3.8,ambre if j%3==1 else orange,.11)
                    bande(t,1.30,3.64,1.83,5,.19)
            elif i==6:
                bande(l*.5,l,.53,H*.42,7)
                bande(l*.5,l,H*.42+.54,H*.55,3)
                for j in range(1,count):
                    t=l*j/count
                    bande(t,.12,.63,H*.42-.16,6,.108)
                    if j%2==1:bande(t,2.4,H*.63,1.04,5,.124)
            else:
                for j in range(1,count):
                    t=l*j/count
                    bande(t,.105,.52,H-.8,6)
                if i in (4,18,32):
                    bande(l*.5,l,.55,H-.90,7,.01)
    elif i in (38,42,51,61):
        # Côté parc de stationnement, la coque claire descend presque jusqu'au sol.
        # Les vitrines restent tournées vers la galerie périphérique.
        n=4*len(ring)
        dx,dy=ob.location.x+5418,ob.location.y-1646
        def dehors(pt):
            return pt.x*dx+pt.y*dy>math.hypot(pt.x,pt.y)*math.hypot(dx,dy)*.22
        level=ob['P50']
        for j in range(n):
            x,y,_=V[4*n+j]
            if dehors(V[4*n+j]):
                continue
            for z,(s,h) in enumerate([(.935,0),(.95,.26),(.994,level*.48),(1.,level*.68),(.977,level*.86),(.905,level+.06)]):
                V[z*n+j]=Vector((s*x,s*y,h))
            for z in range(1,5):
                K[1+z*n+j]=0
        # Fins joints de panneaux sur la coque tournée vers les voitures.
        panels=[]
        for j in range(1,n,2):
            if dehors(V[j]):continue
            for b in range(1,5):
                p=V[n*b+j];q=V[n*(b+1)+j]
                r=len(V)
                for a in (p,q):
                    u=complex(a.x,a.y)
                    u=u/abs(u)
                    for w in (-.03,.03):
                        d=u*(.025+1j*w)
                        V.append(Vector((a.x+d.real,a.y+d.imag,a.z)))
                panels.append((r,r+1,r+3,r+2))
        # Supprimer les traverses et montants déplacés sous la coque.
        keep=[j for j,q in enumerate(F) if min(q)<8*n or dehors(V[q[0]]) or min(V[k].z for k in q)>level-.4]
        F=[F[j] for j in keep];K=[K[j] for j in keep]
        for ids in panels:face(ids,6)
    elif i in (404,474,427,433,434,435,439,446,102,103,104,105):
        h=ob['P50']
        # Pieds, fûts et cuves ont des largeurs différentes sur les vues de contrôle.
        r=math.hypot(*V[4*64][:2]);e=V[4*64].z+.22
        if i==474:
            R=14.05
            prof=[(6.48,0,4),(7.22,5,4),(8.2,11,4),(9.72,17,4),(11.58,23,4),(R-.14,e-.32,4)]
        elif i==404:
            R=6.9
            prof=[(3.21,0,4),(3.30,h*.77,4),(3.50,h*.80,4),(4.33,h*.84,4),(5.76,h*.90,4),(R-.12,e-.33,4)]
        elif i<200:
            R=10.4
            prof=[(6.98,0,4),(6.98,16.75,4),(R-.14,19.5,4),(R-.14,e-.36,4)]
        else:
            R=11.2
            # Décroissance radiale du MNS vers la corniche, voisine de 59,6 m NGF.
            e=59.6-ob['Sol estimé']
            prof=[(6.6,0,4),(6.6,e*.55,4),(R-.18,e*.75,4),(R-.18,e-.3,4)]
        # Les dix anneaux de la maquette d'origine se terminent en lanterneau.
        assert abs(V[4*64].z-(h-max(.16,(ob['P90']-h)*.45)-.22))<.01
        for v in V[4*64:]:
            v.x*=R/r;v.y*=R/r
        for j,up in enumerate([-.22,.11,.11,-.04]):
            for v in V[(4+j)*64:(5+j)*64]:v.z=e+up
        if i in (427,433,434,435,439,446):
            for v in V[10*64:]:v.z-=1.1
        keep=[j for j,q in enumerate(F) if min(q)>=4*64]
        F=[F[j] for j in keep];K=[K[j] for j in keep]
        rev(prof+[(R,e-.22,6)])
        if i==474:
            # Fentes verticales du fût évasé, dessin indicatif d'après les vues de rue.
            for j in range(12):
                for b in (1,2,3,4):
                    angle=math.tau*(j%12)/12
                    r,z,_=prof[b]
                    box((r*math.cos(angle),r*math.sin(angle),z-.38),complex(math.cos(angle),math.sin(angle)),.15,.18,.72,5)
        if i==404:
            d=complex(.655,.756)
            for z in (8,15.7,23.2,29.3):
                box((2.1,2.52,z),d,.17,.63,1.52,6)
                for k in range(6):box((2.15,2.58,z+.15+k*.226),d,.08,.42,.13,5)
            box((2.11,2.47,0),d,.23,1.7,2.52,5)
        if i in (102,103,104,105):
            for j in range(12):
                a=j*math.tau/12
                box((6.98*math.cos(a),6.98*math.sin(a),10.85),complex(math.cos(a),math.sin(a)),.12,.52,1.38,5)
            if i in (102,104,105):
                # Les antennes sont figurées, sans les confondre avec la cote du toit.
                box((0.,0.,ob['P90']+.32),1,.22,.21,9.1,5)
                for j in range(4):
                    a=j*math.pi/2
                    box((.35*math.cos(a),.35*math.sin(a),ob['P90']+5.4),1,.16,.17,2.1,4)
    else:return
    new=bpy.data.meshes.new('Aquavita '+str(i))
    new.from_pydata(V,[],F)
    for m in me.materials:new.materials.append(m)
    new.polygons.foreach_set('material_index',K)
    new.update()
    assert not new.validate(),i
    ob.data=new

for ob in sc.objects:
    if 'OSM' in ob:
        i=ob['Indice']
        corriger(ob,i,osm[i][2])
    else:
        corriger(ob,ob['index_ortho'],None)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            a=area.spaces.active
            a.clip_end=100000;a.shading.color_type='MATERIAL';a.overlay.show_overlays=False
            a.region_3d.view_location=(-5420,1650,48);a.region_3d.view_distance=350
bpy.context.preferences.filepaths.save_version=0
path=str(d/'variantes.blend')
bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
bpy.ops.wm.open_mainfile(filepath=path)
sc=bpy.context.scene
assert len(sc.objects)==67
rows=[];nt=0
for ob in sc.objects:
    me=ob.data
    me.calc_loop_triangles()
    x,y,a=ob.location
    if 'OSM' in ob:
        i=ob['Indice'];r,h,ring=osm[i]
        bid=int(r[1].split('/')[1])
        kind=ob.users_collection[0].name
        meta=dict(osm=r[1],h=round(ob['P90'],2),m2=r[4],ring=ring)
        key='o'+str(i)
    else:
        bid=ob['bdtopo'];kind=ob['hypothèse'];meta={}
        key='g'+str(ob['index_ortho'])
    palette=[int(''.join(f'{round(c**(1/2.2)*255):02x}' for c in m.diffuse_color[:3]),16) for m in me.materials]
    M=ob.matrix_world.to_3x3()
    lut={};points=[];faces=[]
    for t in me.loop_triangles:
        q=[M@me.vertices[j].co for j in t.vertices]
        norm=(q[1]-q[0]).cross(q[2]-q[0]);area=norm.length*.5
        if area<.000002 or max(p.z for p in q)<.005:continue
        norm.normalize()
        k=t.material_index
        # Lumière diffuse du nord-ouest conservée dans les deux caméras.
        light=min(1.05,.82+.16*norm.z-.12*norm.x+.12*norm.y)
        inds=[]
        for p in q:
            v=(round(p.x*100),round(-p.y*100),round(p.z*100))
            if v not in lut:
                lut[v]=len(lut);points.extend(v)
            inds.append(lut[v])
        if len(set(inds))<3:continue
        small=area<.17 or key[0]=='g' and ((k==9 and norm.z>.05) or (k==6 and norm.z<.10))
        code=k+16*round(100*light)+2048*small+4096*(norm.z>.055)
        faces.extend([*inds,code])
    assert len(lut)<32767 and len(faces)>0 and len(palette)<=16
    data=[len(lut),*points,*faces]
    payload=base64.b64encode(struct.pack('<%dh'%len(data),*data)).decode()
    top=ob.get('P90',max(points[2::3])/100)
    meta.update(id=bid,key=key,kind=kind,x=round(x,3),y=round(-y,3),z=round(a,2),peak=round(a+top,2),palette=palette,mesh=payload)
    rows.append(meta);nt+=len(faces)//4
assert len(set(o['id']for o in rows))==67
rows.sort(key=lambda o:o['id'])
Path('app/src/main/assets/atlas/variantes-blender.js').write_text('// Généré par outils/aquavita/variantes/export.py • © IGN LO 2.0, © contributeurs OpenStreetMap ODbL 1.0\nexport const modeles=[\n'+',\n'.join(json.dumps(o,separators=(',',':'),ensure_ascii=False) for o in rows)+'\n]\n',encoding='utf8')
print(len(rows),'maquettes',nt,'triangles')
