"""Construit les maquettes éditables et extrait leurs modules en repère local.
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/atelier.py
"""
from pathlib import Path
import math,json,sys
import bpy
from mathutils import Matrix, Vector
root=Path(__file__).resolve().parents[2]
atlas=root/'app/src/main/assets/atlas'
gallery=root/'docs/architecture'
styles=json.loads(Path(__file__).with_name('styles.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
materials={}
def mat(k):
    if k not in materials:
        m=bpy.data.materials.new('#%06x'%k)
        m.diffuse_color=[((k>>a&255)/255)**2.2 for a in (16,8,0)]+[1]
        materials[k]=m
    return materials[k]
def tone(k,f):
    return sum(min(255,round((k>>s&255)*f))<<s for s in (16,8,0))
def mesh(name,parts):
    verts=[];faces=[];slots=[]
    for k,vs,fs in parts:
        n=len(verts)
        verts.extend(vs)
        for f in fs:
            faces.append([n+j for j in f]);slots.append(k)
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    assert not m.validate(),name
    indices={}
    for k in slots:
        if k not in indices:
            indices[k]=len(indices)
            m.materials.append(mat(k))
    m.polygons.foreach_set('material_index',[indices[c] for c in slots])
    return m
def add(m,x=0,y=0,z=0,a=0):
    o=bpy.data.objects.new(m.name,m)
    group.objects.link(o)
    o.location=(x+X,y+Y,z)
    o.rotation_euler.z=a
    return o
def box(x,y,z,w,d,h,k,tilt=0):
    vs=[]
    for l in (-.5,.5):
        for i,j in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
            dx=i*w;dz=l*h
            vs.append((x+dx*math.cos(tilt)-dz*math.sin(tilt),y+d*j,z+dx*math.sin(tilt)+dz*math.cos(tilt)))
    batch.append((k,vs,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]))
def ridge(x,y,z,w,d,h,k,hip=0):
    vs=[(x+i*w/2,y+j*d/2,z) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    vs.extend([(x-w/2+hip,y,z+h),(x+w/2-hip,y,z+h)])
    batch.append((k,vs,[(0,3,2,1),(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)]))
def gable(x,y,z,w,d,h,k):
    vs=[(x+i*w/2,y+j*d/2,z) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    vs.extend([(x,y-d/2,z+h),(x,y+d/2,z+h)])
    batch.append((k,vs,[(0,3,2,1),(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)]))
def strip(x,z,w,h,k,dep=.05,y=.04):box(x,-y,z,w,dep,h,k)
def glass(x,z,w,h):
    strip(x,z,w,h,0x243b51,.08,.063)
    strip(x,z+h*.185,w-.10,h*.54,0x7595a2,.033,.105)
    strip(x,z-h*.245,w-.10,h*.39,0x3c6075,.033,.105)
    strip(x,z+h*.03,w,.05,frame,.025,.13)
    strip(x,z,.048,h,frame,.025,.13)
def make(kind):
    global batch
    batch=[]
    if kind=='lucarne':
        box(0,.96,.54,1.32,1.98,1.56,wall)
        gable(0,.97,1.30,1.54,2.18,.5,roof)
        glass(0,.69,.84,1.05)
        for d in (-1,1):box(.36*d,-.145,1.55,.94,.13,.083,frame,-d*.58)
        strip(0,.124,1.43,.107,frame,.23,.118)
    elif kind=='balcon':
        deep=.99 if modern else .63
        w=3.19 if i in (23,24,32,35,43) else 2.45 if modern else 1.94
        box(0,-deep*.5,.095,w,deep,.16,frame)
        box(0,-deep+.07,1.13,w-.06,.064,.071,0x243e48)
        if modern:box(0,-deep+.07,.573,w-.10,.075,.736,accent)
        for j in range(4 if modern else 9):
            x=(w-.14)*(j/(3 if modern else 8)-.5)
            box(x,-deep+.07,.636,.038,.045,1,0x344957)
        for q in (-1,1):box(q*(w/2-.07),-deep*.5,1.12,.06,deep,.068,0x334955)
    elif kind=='boutique':
        strip(0,1.52,3.2,3.02,accent,.07)
        glass(0,1.27,2.88,2.25)
        strip(0,2.78,3.18,.62,accent,.095,.135)
        strip(0,2.55,3.18,.048,frame,.083,.162)
        strip(0,3.058,3.2,.056,frame,.088,.162)
        if i in (41,44,45,49,50):
            box(0,-.52,2.48,3.2,1,.109,frame)
            box(0,-.996,2.43,3.2,.058,.158,accent)
    elif kind=='garage':
        strip(0,1.23,2.89,2.44,frame,.1)
        strip(0,1.2,2.67,2.30,accent,.09,.092)
        for j in range(6):strip(0,.22+j*.38,2.64,.033,tone(accent,.68),.04,.14)
        strip(.89,1.07,.23,.056,frame,.042,.154)
    elif kind=='porte':
        strip(0,1.34,1.66,2.68,frame,.09)
        strip(0,1.276,1.32,2.55,accent,.115,.09)
        strip(0,2.21,1.1,.45,0x25445c,.025,.156)
        strip(0,2.21,.039,.45,frame,.019,.174)
        for q in (-1,1):strip(.291*q,1.01,.51,1.65,tone(accent,.78),.018,.157)
        strip(.47,1.12,.08,.28,0xffdb8a,.09,.203)
        strip(0,.05,1.72,.10,0x9a927f,.33,.15)
    else:
        w=2.61 if i in (28,32,42) else 1.94 if modern else 1.40 if i in (1,2,3,27,29,41) else 1.24
        z=1.63 if not modern else 1.71
        h=2.02 if modern or i in (1,2,3,27) else 1.78
        if i in (20,39):
            strip(0,.12,3.2,.22,accent,.21)
            for q in (-1,1):
                strip(q*1.52,1.62,.155,3.14,accent,.19)
                box(q*1.14,-.066,1.56,.116,.16,2.91,accent,q*.206)
        if i in (23,30,31,34,36,37):
            strip(0,.46,3.18,.59,accent,.056)
        if i in (7,28,32,34,36,37):
            for q in (-1,1):strip(q*1.49,1.6,.139,3.197,frame,.29,.135)
        strip(0,z,w+.27,h+.30,frame,.066)
        glass(0,z,w,h)
        strip(0,z-h*.5-.101,w+.438,.132,frame,.29,.119)
        if s['volets']:
            for q in (-1,1):
                xx=q*(w*.5+.407)
                strip(xx,z,.504,h,accent,.091,.09)
                for k in range(7):strip(xx,z-h*.36+k*h*.12,.425,.033,tone(accent,.74),.052,.137)
        if i in (2,15,17,18,27,29):
            for q in (-1,1):
                for k in range(4):strip(q*(w*.5+.106),z-.768+.527*k,.265,.238,frame,.135,.097)
            strip(0,z+h*.5+.17,.284,.297,tone(frame,.86),.196,.147)
    return mesh(f'{i:02} · {kind}',batch)
def packed(m):
    # Coordonnées en centimètres, Y dirigé vers la rue. Teintes sRGB.
    vs=[int(round(v.co[j]*100))*(-1 if j==1 else 1) for v in m.vertices for j in range(3)]
    fs=[[int(m.materials[p.material_index].name[1:],16),*p.vertices] for p in m.polygons]
    return [vs,fs]

modules={}
for s in styles:
    i=s['id']
    modern=s['couverture']=='terrasse' or i in (6,7,9,11,12,13,26)
    wall,roof,accent,frame=[int(s[k][1:],16) for k in ('mur','toit','accent','cadre')]
    X=(i-1)%5*54;Y=(i-1)//5*42
    group=bpy.data.collections.new(f"{i:02} · {s['nom']}")
    scene.collection.children.link(group)
    n=s['travees'];floors=s['niveaux'];w=n*3.2;d=9.6 if i<21 else 12.8 if i<47 else 19.2
    h=floors*3.2
    names=['baie','porte']
    if i>=39:names.append('boutique')
    if s['balcons']:names.append('balcon')
    if s['lucarnes']:names.append('lucarne')
    if i in (5,13):names.append('garage')
    kit={k:make(k) for k in names}
    modules[i]={k:packed(v) for k,v in kit.items()}
    for back in (False,True):
        for j in range(floors):
            for t in range(n):
                xx=(t+.5-n*.5)*3.2
                a=math.pi*int(back)
                kind='baie'
                if not j and not back:
                    kind='porte' if t==(0 if i%2 else n//2) else 'boutique' if i>=39 else 'garage' if t==n-1 and i in (5,13) else 'baie'
                add(kit[kind],xx,int(back)*d,j*3.2,a)
                if j and s['balcons']:add(kit['balcon'],xx,int(back)*d,j*3.2,a)
    batch=[]
    box(0,d/2,h/2,w,d,h,wall)
    box(0,d/2,h-.112,w+.3,d+.3,.23,frame)
    if s['bandeaux']:
        for j in range(1,floors):box(0,d/2,j*3.2,w+.24,d+.24,.14,frame)
    box(0,d/2,.132,w+.08,d+.08,.264,tone(wall,.71))
    if s['couverture']=='terrasse':
        box(0,d/2,h+.075,w+.15,d+.15,.15,roof)
        for xx in (-1,1):box(xx*w*.5,d/2,h+.201,.18,d+.18,.35,frame)
        for yy in (0,d):box(0,yy,h+.201,w,.18,.35,frame)
        box(w*.2,d*.6,h+.56,w*.19,2.9,.85,tone(roof,1.31))
    else:
        rise=min(4,d*.35)
        if s['pignon']:
            gable(0,d/2,h,w,d,rise,wall)
            tilt=math.atan2(rise,w/2)
            for q in (-1,1):box(q*w*.25,d*.5,h+rise*.5,math.hypot(w*.5,rise)+.45,d+.46,.22,roof,-q*tilt)
            glass(0,h+1,.98,1.37)
        elif s['couverture']=='mansarde':
            for q in (0,1):
                y=q*d;oy=1.41 if q==0 else -1.41
                batch.append((roof,[(-w/2,y,h),(w/2,y,h),(w/2,y+oy,h+2.55),(-w/2,y+oy,h+2.55)],[(0,1,2,3) if q==0 else (3,2,1,0)]))
            for q in (-1,1):
                x=q*w*.5
                batch.append((wall,[(x,0,h),(x,d,h),(x,d-1.41,h+2.55),(x,1.41,h+2.55)],[(0,1,2,3) if q==1 else (3,2,1,0)]))
            ridge(0,d*.5,h+2.55,w+.05,d-2.8,1.08,roof)
        else:
            ridge(0,d*.5,h,w+.28,d+.26,rise,roof,min(w*.27,d*.35) if s['couverture']=='croupe' else 0)
        if s['lucarnes'] and not s['pignon']:
            for t in range(n):
                if (i==18 and t!=n//2) or (i!=18 and n>3 and t%2!=1):continue
                add(kit['lucarne'],(t+.5-n*.5)*3.2,.21,h+.03)
        if i in (1,2,3,4,8,10,14,15,16,17,18,19,20,25,27,29,39,41,43,44):
            box(-w*.26,d*.435,h+rise*.78,.62,.94,2.38,0x995d48)
            box(-w*.26,d*.435,h+rise*.78+1.23,.8,1.12,.15,frame)
    body=add(mesh('Corps '+str(i),batch))
    body['Type']=s['nom'];body['Lieu']=s['secteur'];body['Photos']='\n'.join(s['refs'])
    for side in (-1,1):
        for floor in range(floors):
            for j in range(1,round(d/3.2)):
                add(kit['baie'],side*w*.5,j*3.2,floor*3.2,side*math.pi/2)
for scr in bpy.data.screens:
    for a in scr.areas:
        if a.type=='VIEW_3D':
            v=a.spaces.active
            v.shading.color_type='MATERIAL'
            v.region_3d.view_distance=323
            v.region_3d.view_location=(104,176,4)
            v.overlay.show_floor=False
scene['Licence']='Maquettes types Angers Loire Carte · voir les observations dans outils/architecture/styles.json'
bpy.ops.wm.save_as_mainfile(filepath=str(gallery/'Angers-50-styles.blend'),compress=True)
(atlas/'modules-angers.js').write_text('// Géométries exportées par atelier.py depuis les maillages Blender.\nexport const modules='+json.dumps(modules,separators=(',',':'))+'\n')
print(len(modules),'styles',len(scene.objects),'objets',len(bpy.data.meshes),'maillages')
