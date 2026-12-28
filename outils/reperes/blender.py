"""Blender 4, sans extension ni dépendance réseau. Modèles et export du moteur ALM."""
from pathlib import Path
import math
import sys
import json
import struct
import gzip

import bpy
from mathutils import Matrix

BASE = Path(__file__).resolve().parent
ATLAS = BASE.parents[1] / "app/src/main/assets/atlas"
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
sin, cos, tau = math.sin, math.cos, math.tau
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
catalogue = bpy.data.collections.new("Bibliothèque • modules paramétriques")
scene.collection.children.link(catalogue)
meshes = {}
library = {}
paints = {}

# Couleurs du nuancier commun de l'atlas (RVB sRGB).
slate, zinc, glass, sky = 0x38485c, 0x94a4a8, 0x487487, 0x99cad0
chalk, stone, pearl, dark = 0xe9d7b6, 0xc3b192, 0xf6f3e7, 0x28394a
water, brass, fir, trunk = 0x4ab3c2, 0xe2a348, 0x487644, 0x77583e


def linear(byte):
    a = byte/255
    return a/12.92 if a < .04045 else ((a+.055)/1.055)**2.4


def paint(k):
    if k not in paints:
        m = bpy.data.materials.new(f"ALM #{k:06x}")
        m.diffuse_color = [linear((k >> i) & 255) for i in [16,8,0]] + [1]
        paints[k] = m
    return paints[k]


def shaded(k, normal):
    # Éclairage diffus du nord-ouest. Conserver les volumes concaves lisibles.
    f = .89 + normal.z*.08 - normal.x*.07 - normal.y*.084
    return sum(min(255,round(((k >> i) & 255)*f)) << i for i in (0,8,16))


class Part:
    def __init__(self):
        self.v, self.f, self.cols = [], [], []

    def face(self, indices, color):
        self.f.append(tuple(indices))
        self.cols.append(color)

    def skin(self, rings, colors, close=True):
        """Recoudre les niveaux. Une boucle fermée permet aussi un trou central."""
        n = len(rings[0])
        base = len(self.v)
        for ring in rings:
            assert len(ring) == n
            self.v.extend(ring)
        if close:
            self.face(range(base+n-1,base-1,-1), colors[0])
        for i,k in enumerate(colors):
            a, b = base+i*n, base+(i+1)%len(rings)*n
            for j in range(n):
                t = (j+1)%n
                self.face([a+j,a+t,b+t,b+j], k if type(k)==int else k[j%len(k)])
        if close:
            top = base+(len(rings)-1)*n
            self.face(range(top,top+n), colors[-1] if type(colors[-1])==int else colors[-1][0])

    def lathe(self, x, y, profile, colors, count=12, close=True, angle=0, wobble=0):
        rings = []
        for i,(r,h) in enumerate(profile):
            ring=[]
            for j in range(count):
                a = angle+tau*j/count
                s = r*(1+wobble*sin(3*a+i*.35)*cos(a*5))
                ring.append((x+s*cos(a), y+s*sin(a), h))
            rings.append(ring)
        self.skin(rings, colors, close)

    def steps(self, x, y, profile, colors, a=0):
        rings = [[(x+w*i*cos(a)-d*j*sin(a),y+w*i*sin(a)+d*j*cos(a),z)
                  for i,j in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]] for w,d,z in profile]
        self.skin(rings, colors)

    def box(self,x,y,z,w,d,h,k,a=0):
        self.steps(x,y,[(w,d,z),(w,d,z+h)],[k],a)

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        assert not mesh.validate(), name
        colors = list(dict.fromkeys(self.cols))
        for k in colors:
            mesh.materials.append(paint(k))
        for face,k in zip(mesh.polygons,self.cols):
            face.material_index = colors.index(k)
        mesh.update()
        mesh.calc_loop_triangles()
        xyz = [round(c*10000) for v in mesh.vertices for c in v.co]
        triangles = []
        for face in mesh.loop_triangles:
            assert face.area > 1e-10, name
            triangles.extend([*face.vertices,shaded(colors[face.material_index],face.normal)])
        meshes[name] = [xyz,triangles]
        ob = bpy.data.objects.new(name,mesh)
        catalogue.objects.link(ob)
        ob.location = (len(meshes)%6*1.6,len(meshes)//6*1.6,0)
        library[name] = mesh


def roofs():
    for name,palette,slope in [
        ("lanterneau",[slate,zinc,pearl,sky],.72),
        ("solaire",[zinc,pearl,slate,0x344c6a],.94),
        ("verriere",[zinc,pearl,glass,sky],.045),
    ]:
        m = Part()
        m.steps(0,0,[(1,1,-.28),(1,1,.34),(.94,.88,.4),(.93,.87,.49),
                     (.88,slope,1)],palette)
        if name=="verriere":
            for j in [-1,0,1]:
                m.steps(j*.2325,0,[(.014,.91,.44),(.014,.06,1.05)],[pearl])
        if name=="solaire":
            m.box(0,0,1,.011,.94,.06,zinc)
        m.finish(name)
    m = Part()
    m.steps(0,0,[(1,1,-.34),(1,.89,.45),(1,.36,1)],[slate,zinc])
    m.finish("zinc")

    for name,profile,colors in [
        ("corniche",[(1,.64,0),(1,.74,.28),(1,.68,.39),(1,.98,.79),(1,1,1)],
         [stone,chalk,stone,pearl]),
        ("acrotere",[(1,.64,0),(1,.64,.65),(1,1,.75),(1,1,1)],[slate,zinc,pearl]),
        ("membrane",[(1,.58,0),(1,1,.33),(1,.98,.58),(1,.64,.92),(1,.91,1)],
         [zinc,pearl,0xe3e6e3,pearl]),
        ("etage",[(1,.73,0),(1,.94,.46),(1,1,1)],[dark,0xd1d2c8]),
    ]:
        m = Part()
        m.steps(0,0,profile,colors)
        m.finish(name)


def domes():
    for theatre in [True,False]:
        m = Part()
        rim = .5 if theatre else .81
        n = 24
        m.lathe(0,0,[(.49,-.13),(.5,.04),(.5,.085),(.49,.11),(.436,rim*.56),
                     (.34,rim*.82),(.21,rim),(.09,rim*1.06)],
                [slate,zinc,pearl,[slate,0x526581],[0x4a556d,0x606f81],0x75889a,zinc],n)
        for j in range(12):
            a = tau*j/12
            rings=[]
            for r,h in [(.495,.08),(.44,rim*.56),(.344,rim*.82),(.21,rim),(.085,rim*1.06)]:
                rings.append([((r+u)*cos(a)-v*sin(a),(r+u)*sin(a)+v*cos(a),h)
                              for u,v in [(-.011,-.0045),(.009,-.0045),(.009,.0045),(-.011,.0045)]])
            m.skin(rings,[zinc]*4)
        if theatre:
            m.lathe(0,0,[(.15,.496),(.15,.55),(.103,.57),(.099,.73),(.119,.75),
                         (.112,.79),(.021,.901),(.013,.983),(.006,1)],
                    [slate,pearl,[glass,sky],chalk,zinc,slate,brass,brass],12)
            for i in range(8):
                a=tau*i/8
                m.lathe(.099*cos(a),.099*sin(a),[(.007,.552),(.007,.75)],[chalk],5)
        else:
            m.lathe(0,0,[(.086,.81),(.086,.89),(.03,.93),(.013,1)],[pearl,zinc,brass],12)
        m.finish("lanternon" if theatre else "cupule")

    m = Part()
    m.lathe(0,0,[(.49,-.06),(.49,.58),(.5,.64),(.5,.75),(.445,.75),(.445,-.06)],
            [stone,chalk,pearl,pearl,slate,slate],28,False)
    for i in range(24):
        a=tau*i/24
        m.box(.47*cos(a),.47*sin(a),.75,.008,.009,.24,slate,a)
    m.lathe(0,0,[(.475,.955),(.475,1),(.466,1),(.466,.955)],
            [pearl,pearl,slate,slate],24,False)
    m.finish("rampe")

    for name,k in [("auto",pearl),("autoBleue",0x436d92),("autoRouge",0xb44243)]:
        m = Part()
        m.steps(0,0,[(.96,.97,.08),(1,1,.26),(.97,.98,.56),(.72,.93,.58),
                     (.53,.82,.945),(.48,.8,1)],[dark,k,k,glass,k])
        for j in [-1,1]:
            for i in [-1,1]:
                m.box(.331*j,.448*i,-.028,.14,.12,.33,dark)
                m.box(.497*j,.32*i,.31,.016,.25,.108,0xf6ce6b if j<0 else 0xc34045)
        m.finish(name)


def porch():
    for parking in [True,False]:
        m = Part()
        m.box(0,.27,.823,1,.552,.115,slate)
        m.box(0,.27,.934,1,.56,.066,pearl)
        for side in (-1,1):
            m.box(side*.45,.45,-.08,.031,.061,.935,zinc)
            m.box(side*.45,.45,-.08,.038,.071,.18,dark)
            m.box(side*.455,.035,-.08,.077,.142,.946,dark)
            if parking:
                m.box(side*.236,.05,.083,.05,.07,.217,brass)
            else:
                m.box(side*.215,.017,.024,.428,.071,.812,glass)
                m.box(side*.215,.035,.092,.408,.051,.365,slate)
                m.box(side*.217,.081,.532,.414,.018,.024,sky)
                m.box(side*.023,.096,.2,.012,.018,.196,pearl)
        if parking:
            m.box(0,0,.796,.91,.107,.041,brass)
        else:
            m.box(0,.062,.015,.013,.047,.814,zinc)
        m.finish("abri" if parking else "portique")


def garden():
    for name,k,count in [("fastigie",0x598749,7),("etale",0x719e48,8),("rond",0x62994f,7)]:
        m = Part()
        m.lathe(0,0,[(.058,-.044),(.045,.15),(.032,.42),(.021,.63)],
                [trunk,0x855e46,0x7d5842],6)
        start = .24 if name=="fastigie" else .45 if name=="etale" else .34
        m.lathe(0,0,[(.19,start),(.472,start+.126),(.455,.734),(.308,.92),(.12,1)],
                [fir,k,k,k+0x0b0d01],count,True,.33,.082)
        for j in range(3):
            a=tau*j/3
            x,y=.273*cos(a),.273*sin(a)
            rise=start+.075+.044*sin(a)
            m.lathe(x,y,[(.12,rise-.028),(.239,rise+.079),(.197,rise+.188),(.08,rise+.274)],
                    [fir,k-0x040200,k+0x0c0904],5,True,a,.083)
            u,v=x*.66,y*.66
            m.skin([[(.021*cos(t*tau/4),.021*sin(t*tau/4),start-.135) for t in range(4)],
                    [(u+.015*cos(t*tau/4),v+.015*sin(t*tau/4),rise+.041) for t in range(4)]],[trunk])
        m.finish(name)
    m = Part()
    for i in range(4):
        a=tau*i/4
        m.box(.464*cos(a),.464*sin(a),-.13,.069,.978,.59,fir,a)
        m.box(.464*cos(a),.464*sin(a),.411,.063,.982,.11,0x719343,a)
        x,y=.293*cos(a)+.293*sin(a),.293*sin(a)-.293*cos(a)
        m.lathe(x,y,[(.1,-.1),(.135,.18),(.104,.31)],[fir,0xbe6e57],8)
    m.lathe(0,0,[(.205,-.1),(.205,.27),(.153,.32),(.102,.55),(.09,.87),(.055,1)],
            [stone,chalk,fir,fir,0x75a149],12)
    m.finish("broderie")
    m = Part()
    m.lathe(0,0,[(.02,-.08),(.02,.84)],[stone],6)
    m.lathe(0,0,[(.212,.32),(.212,.36)],[chalk],8)
    m.lathe(0,0,[(.5,.85),(.5,.91),(.053,1)],[0xc94035,[0xd84432,0xc13829]],8)
    m.finish("terrasse")


def pool():
    for wide in [True,False]:
        m = Part()
        m.box(0,0,-.39,1,1,.56,stone)
        m.box(0,0,.16,.99,.97,.083,water if wide else 0x59a1ae)
        for j in (-1,1):
            m.box(0,j*.488,.16,1,.024,.16,pearl)
            m.box(j*.495,0,.16,.01,.97,.16,pearl)
        if wide:
            for i in range(8):
                v=(i-3.5)*.12
                m.box(0,v,.243,.923,.008,.009,glass)
                for j in [-1,1]:
                    m.box(j*.492,v,.31,.012,.027,.69,sky)
                    m.box(j*.492,v,.95,.016,.032,.06,0x306692)
                    m.box(j*.46,v,.247,.004,.046,.006,glass)
            for i in range(-3,4):
                for j in [-1,1]:
                    m.box(j*.443,i*.12,.25,.092,.006,.111,0xd96d51)
                    m.box(j*.196,i*.12,.25,.402,.006,.111,pearl if i else 0xebc94b)
        else:
            for i in range(-3,4):
                m.lathe(i*.14,0,[(.016,.235),(.012,.311),(.006,.92+.08*cos(i*4))],
                        [sky,0xd4eff2],6)
        m.finish("bassin" if wide else "miroir")


def landmarks():
    # Haie-Joulain. Le donjon est sur le tertre sud, à l'écart de la basse-cour.
    timber,wood=0x6a5246,0xa38970
    m=Part()
    m.steps(0,0,[(.62,.62,-.058),(.63,.63,.39),(.88,.88,.462),(.88,.88,.756)],
            [wood,timber,0xab9b82])
    for j in range(4):
        a=tau*j/4
        for side in range(-4,5):
            for d,z,h in [(.311,0,.4),(.443,.47,.29)]:
                t=side*d*.24
                m.box(d*cos(a)-t*sin(a),d*sin(a)+t*cos(a),z,.024,.021,h,timber,a)
        m.box(.337*cos(a),.337*sin(a),.338,.065,.187,.072,dark,a)
        for t in [-.22,0,.22]:
            m.box(.42*cos(a)-t*sin(a),.42*sin(a)+t*cos(a),.41,.077,.037,.067,timber,a)
        m.box(.446*cos(a),.446*sin(a),.56,.014,.073,.095,0x382e27,a)
    m.steps(0,0,[(1,1,.75),(1,1,.771),(.55,.55,.88),(.035,.035,.994)],[timber,0x796457,0x6b5b4e])
    m.lathe(0,0,[(.016,.964),(.011,1.043)],[brass],6)
    m.finish("donjon")
    # Couloirs latéraux et table irrégulière de la Pierre Césée.
    m=Part()
    for x,y,r,h in [(-.39,-.27,.116,.724),(-.39,.264,.14,.735),(-.041,-.34,.1,.753),
                    (.14,.33,.109,.74),(.391,.19,.143,.75),(.381,-.2,.104,.729)]:
        m.lathe(x,y,[(r,-.15),(r*.99,.28),(r*1.08,h*.82),(r*.81,h)],
                [0x776e59,0x847e69,0x958c77],7,True,x+y,.21)
    m.lathe(0,0,[(.447,.706),(.499,.788),(.481,.899),(.34,1)],
            [0x655f54,0x887f71,0x989685],11,True,.11,.14)
    m.finish("dolmen")
    # Moulin cavier d'Avrillé. La photo montre le moyeu et le cordage.
    m=Part()
    m.lathe(0,0,[(.401,-.085),(.369,.19),(.204,.353),(.204,.424),(.22,.435)],
            [0x948875,stone,0x6f6556,0x685946],15)
    m.box(0,0,.434,.91,.72,.298,0x94877a)
    for i in [-1,1]:
        for j in range(-6,7):
            m.box(j*.067,i*.36,.44,.056,.021,.286,0xb7ac9a if j%3 else 0xa39a90)
        m.box(i*.452,0,.43,.037,.742,.33,0x9b8e7c)
    m.steps(0,0,[(1,1,.724),(.997,1,.752),(.477,.072,.984),(.466,.062,1)],
            [0x333035,slate,zinc])
    m.box(0,.39,.721,.16,.154,.117,wood)
    m.box(0,.536,.78,.073,.3,.04,timber)
    m.box(.015,.67,.462,.009,.009,.331,dark)
    m.finish("moulin")
    m=Part()
    m.box(0,0,-.17,.92,.79,.298,slate)
    for x in [-.21,.21]:
        m.lathe(x,0,[(.171,.082),(.135,.82),(.185,.85),(.185,1)],[dark,zinc,slate],8)
    m.finish("bitte")
    # Les abris des petites gares reprennent leur longueur et leur cap de gares.js.
    m=Part()
    m.box(0,0,.913,1,1,.05,dark)
    m.steps(0,0,[(1,1,.96),(.994,.99,1)],[pearl])
    m.box(0,.45,.325,.94,.04,.55,sky)
    m.box(0,.432,.569,.94,.023,.024,pearl)
    m.box(0,.432,.502,.94,.023,.014,pearl)
    for i in [-1,1]:
        m.box(i*.465,.43,-.04,.032,.069,.97,dark)
        m.box(i*.27,0,0,.026,.162,.179,dark)
        m.box(i*.453,.205,.835,.034,.51,.069,zinc)
        m.box(i*.45,.265,.321,.022,.314,.49,glass)
    for j in [-1,0,1]:
        m.box(j*.23,0,.154,.215,.23,.041,wood)
    for t in [.266,.321]:
        m.box(0,.09,t,.713,.041,.046,wood)
    m.finish("halte")

landmarks()
roofs()
domes()
porch()
garden()
pool()

survey = json.loads((BASE/"releves.json").read_text(encoding="utf-8"))
houses, grounds = survey["houses"], survey["grounds"]
for row in houses.values():
    for k,x,y,w,d,h,z,a,u,v in row["marks"]:
        assert k in meshes and min(w,d,h)>0
for k,x,y,w,d,h,a in grounds:
    assert k in meshes and min(w,d,h)>0
result = ["// Généré par outils/reperes/blender.py • IGN BD ORTHO, LiDAR HD et contributeurs OpenStreetMap"]
for name,data in [("modules",meshes),("batiments",houses),("abords",grounds)]:
    result.append("export const "+name+"="+json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False))
(ATLAS/"volumes-reperes.js").write_text("\n".join(result)+"\n",encoding="utf-8")
print("Modules Blender",len(meshes),"Triangulation",sum(len(f)//4 for v,f in meshes.values()))


def collection(title,parent=None):
    child=bpy.data.collections.new(title)
    (parent or scene.collection).children.link(child)
    return child


sys.path.insert(0,str(BASE.parent/"bellebeille"))
from lecture import correction

def surfaces():
    # Même chargement des entiers en décimètres que maillages.js.
    roofs={}
    for folder in ("mns","toits"):
        base=ATLAS/"data"/folder
        for key in json.loads((base/"index.json").read_text()):
            buf=gzip.decompress((base/(key+".bin")).read_bytes())
            count=struct.unpack_from("<I",buf,0)[0]
            offset=4
            for i in range(count):
                bid,x,y,z,n,m=struct.unpack_from("<IiihHH",buf,offset)
                offset+=18
                if str(bid) in houses:
                    _,_,_,nv,nt,raw=correction(bid,(x,y,z,n,m,buf[offset:offset+6*(n+m)]))
                    points=[((x+u)*.1,(y+v)*.1,t*.1) for u,v,t in struct.iter_unpack("<hhh",raw[:6*nv])]
                    faces=list(struct.iter_unpack("<HHH",raw[6*nv:]))
                    roofs[str(bid)]=(z*.1,points,faces)
                offset+=6*(n+m)
            assert offset==len(buf)
    return roofs


def heights():
    import numpy as np
    root=ATLAS/"data"/"terrain"
    grids=json.loads((root/"terrain.json").read_text())
    cache={}
    def at(x,y):
        for name in ["centre","angers","metro"]:
            g=grids[name]
            u,v=(x-g["x"])/g["step"],(y-g["y"])/g["step"]
            if not (0<=u<g["width"]-1 and 0<=v<g["height"]-1):
                continue
            j,k=int(u)//g["cw"],int(v)//g["ch"]
            a,b=j*g["cw"],k*g["ch"]
            key=name+"-"+str(k*g["nx"]+j)
            if key not in cache:
                raw=gzip.decompress((root/(key+".bin")).read_bytes())
                cache[key]=np.frombuffer(raw,dtype="<i2").reshape(-1,min(g["width"]-a,g["cw"]+1)).cumsum(axis=0)
            val=cache[key]
            x0,y0=int(u)-a,int(v)-b
            dx,dy=u-int(u),v-int(v)
            return sum(val[y0+iy,x0+ix]*t*s*.1 for iy,t in enumerate([1-dy,dy]) for ix,s in enumerate([1-dx,dx]))
        raise ValueError((x,y))
    return at


def parts(title,group,items,origin):
    """Assembler les modules par bâti. Le cisaillement respecte chaque pan."""
    ox,oy,oz=origin
    m=Part()
    for k,x,y,w,d,h,z,a,u,v in items:
        s,c=sin(a),cos(a)
        n=len(m.v)
        src=library[k]
        for vertex in src.vertices:
            dx,dy,t=vertex.co
            dx*=w
            dy*=d
            m.v.append((x-ox+dx*c-dy*s,oy-y-dx*s-dy*c,z-oz+t*h+u*dx+v*dy))
        for f in src.polygons:
            m.face([i+n for i in reversed(f.vertices[:])],int(src.materials[f.material_index].name[5:11],16))
    apply(m,title,group,origin)


def apply(m,title,group,origin):
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(m.v,[],m.f)
    palette=list(dict.fromkeys(m.cols))
    for k in palette:
        mesh.materials.append(paint(k))
    mesh.polygons.foreach_set('material_index',[palette.index(k) for k in m.cols])
    mesh.update()
    ob=bpy.data.objects.new(title,mesh)
    ob.location=(origin[0],-origin[1],origin[2])
    group.objects.link(ob)
    return ob


def shell(group,bid,b,z,points,faces):
    ox=sum(x for x,y,h in points)/len(points)
    oy=sum(y for x,y,h in points)/len(points)
    m=Part()
    m.v=[(x-ox,oy-y,t-z) for x,y,t in points]
    edges={}
    for a,c,d in faces:
        x,y,h=m.v[a]
        u,v,w=m.v[c]
        p,q,r=m.v[d]
        if (u-x)*(q-y)-(v-y)*(p-x)<0:
            c,d=d,c
        m.face([a,c,d],slate if b["look"] in ["tuffeau","sculpte"] else zinc)
        for i,j in [(a,c),(c,d),(d,a)]:
            if (j,i) in edges:
                del edges[j,i]
            else:
                edges[i,j]=True
    for i,j in edges:
        a,c=m.v[i],m.v[j]
        n=len(m.v)
        m.v.extend([(a[0],a[1],0),(c[0],c[1],0)])
        m.face([j,i,n,n+1],chalk if b["look"]=="tuffeau" else 0xd5d3c7)
    base=(ox,oy,z)
    ob=apply(m,"MNS • "+bid,group,base)
    ob["identifiant_BD_TOPO"]=bid
    ob["lieu"]=b["site"]
    return base


def assembly():
    from mathutils import Vector
    atlas=collection("01 • Surfaces LiDAR et équipements")
    surfaces_by_id=surfaces()
    terrain=heights()
    assert len(surfaces_by_id)==sum("alt" in b for b in houses.values())
    catalogue.hide_render=catalogue.hide_viewport=True
    groups={}
    for bid,b in houses.items():
        name=b["site"]
        if name not in groups:
            groups[name]=collection(name,atlas)
        group=groups[name]
        details=b["marks"].copy()
        if bid in surfaces_by_id:
            base=shell(group,bid,b,*surfaces_by_id[bid])
        else:
            assert not b["marks"]
            base=None
        if "entree" in b:
            label,line,x,y,nx,ny,L,source=b["entree"]
            parking=b["look"]=="etages"
            z=terrain(x,y)
            w=min(L*.91,6.7 if parking else 9.2 if b.get("depot") else 7.6)
            d=3.5 if parking else min(4.5,w*.66)
            details.append(["abri" if parking else "portique",x,y,w,d,2.75 if parking else 3.85,z,math.atan2(-nx,ny),0,0])
            base=base or (x,y,z)
        if details:
            parts("Détails • "+bid,group,details,base)
    ext=collection("02 • Places et loisirs")
    for k,x,y,w,d,h,a in grounds:
        z=terrain(x,y)
        parts(k,ext,[(k,x,y,w,d,h,z,a,0,0)],(x,y,z))
    tree_group=collection("03 • Couronnes MNS")
    trees=(ATLAS/"jardins.js").read_text().split("const gardens=")[1].splitlines()[0]
    for key,bb,areas,items,rows in json.loads(trees):
        if not rows:
            continue
        forest=collection(key,tree_group)
        for x,y,h,r in rows:
            if (key=="jardin-plantes" and abs(x-805.1)<.25) or (key=="parc-prieure" and abs(x+5929.4)<.25):
                r*=.47
            kind="fastigie" if h/r>4 else "etale" if h/r<2.25 else "rond"
            ob=bpy.data.objects.new(kind,library[kind])
            ob.location=(x,-y,terrain(x,y))
            ob.scale=(2*r,-2*r,h)
            ob.rotation_euler[2]=-abs(sin(x*11+y*7))*11-.5
            forest.objects.link(ob)
    scene["XY"]="Mercator réduit à 47,47°N, origine 0,555°O, 47,47°N. X est, Y nord."
    scene["Z"]="NGF-IGN69, mètres. Jupes verticales indicatives, voir docs/reperes."
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.shading.color_type='MATERIAL'
                view.shading.show_cavity=True
                view.region_3d.view_distance=72
                view.region_3d.view_location=(204,106,52)
                view.region_3d.view_rotation=Vector((.4,.74,.72)).to_track_quat('Z','Y')
                view.clip_end=70000
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(BASE.parents[1]/"docs/reperes/reperes.blend"),compress=True)


if "--scene" in argv:
    assembly()
