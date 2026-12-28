"""Neuf plaques de matière à l'échelle. Blender 4.3, Python, NumPy.
blender -b -t 2 -noaudio --factory-startup --python-exit-code 1 -P outils/ardoise/parements.py
"""
from pathlib import Path
import base64, json, struct, zlib
import bpy
import numpy as np

base = Path(__file__).parent.resolve()
atlas = base.parents[1] / 'app/src/main/assets/atlas'
gallery = base.parents[1] / 'docs/ardoise'
gallery.mkdir(exist_ok=True)
textures = base / 'textures'
textures.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
palette = {
    'ardoise': 0x506383, 'tuile': 0xbd7452, 'zinc': 0xa0adb3,
    'tuffeau': 0xedd9b9, 'enduit': 0xf3e8d6, 'schiste': 0x818698,
    'bardage': 0xb2bcc0, 'bois': 0xd4a374, 'enrobe': 0x84939f,
}

def png(path, g):
    def chunk(name, data):
        return struct.pack('>I', len(data)) + name + data + struct.pack('>I', zlib.crc32(name+data))
    h, w = g.shape
    path.write_bytes(b'\x89PNG\r\n\x1a\n' +
                     chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) +
                     chunk(b'IDAT', zlib.compress(b''.join(b'\0'+row.tobytes() for row in g), 9)) +
                     chunk(b'IEND', b''))

def smooth(g, rx, ry):
    for axis, n in [(0, ry), (1, rx)]:
        for i in range(n):
            g = (np.roll(g, 1, axis)+2*g+np.roll(g, -1, axis))*.25
    return g

def relief(key, n):
    # Coordonnées périodiques. Les hauteurs des matériaux sont en millimètres.
    rng = np.random.default_rng(list(palette).index(key)+715)
    v, u = (np.indices((n,n))+.5)/n
    noise = rng.normal(size=(n,n))
    def grain(rx, ry):
        g = smooth(noise, rx, ry)
        return g/g.std()
    pi = np.pi
    if key in ('tuffeau','schiste','ardoise','tuile'):
        nx, ny = {'tuffeau':(5,8),'schiste':(7,14),'ardoise':(11,16),'tuile':(12,10)}[key]
        row = np.floor(v*ny).astype(int)
        # Les ardoises décalent un joint sur deux, les tuiles s'emboîtent.
        off = (row%2)*.5 if key != 'tuile' else 0
        if key == 'schiste':
            off = rng.uniform(-.45,.45,ny)[row] + grain(7, 9)*.053
        col = np.floor(u*nx+off).astype(int)
        val = rng.normal(0,1,(ny,nx))[row,col%nx]
        a = (u*nx+off)%1
        b = (v*ny)%1
        q = np.minimum(np.minimum(a, 1-a)/nx, np.minimum(b, 1-b)/ny)
        bevel = np.minimum(1, q*96)
        if key == 'tuile':
            roll = .5+.5*np.cos((a-.34)*2*pi)
            z = 27*roll+14*b
            l = 3.4*val + roll*6 - 13*(a<.10) - 7*(b<.10)
        elif key == 'ardoise':
            z = 13*b+1.1*val+grain(3,3)*.65
            l = 4.6*val+3*b-8*(a<.092)-10*(b<.12)
        else:
            z = (10+val*1.1)*bevel
            l = (5 if key == 'schiste' else 3.7)*val+grain(3,2)*1.3-24*(1-bevel)
    elif key == 'zinc':
        # Les joints debout se distinguent des lames plus serrées de façade.
        x = (u*6)%1
        z = 23*np.maximum(0,1-np.minimum(x,1-x)*15)
        l = 2*np.cos(2*pi*u*6)+grain(2,32)*1.2 - 9*(v<.009)
    elif key == 'bardage':
        x = (u*12)%1
        z = 17*np.minimum(1,np.maximum(0,(np.abs(x-.5)-.11)*6))
        l = (z/17-.5)*8 + 3*np.sin(2*pi*u*3) - 12*(v<.014)
    elif key == 'bois':
        x = (u*16)%1
        z = 13*np.minimum(1,np.minimum(x,1-x)*8)
        l = grain(0,24)*2.1 + rng.normal(0,4.5,16)[(u*16).astype(int)]-11*(x<.127)
    elif key == 'enrobe':
        z = grain(1,1)*1.85+noise*.68
        l = grain(15,15)*3 + grain(3,3)*3.1 + noise*5.2
    else:
        z = .98*grain(1,1)+.52*grain(12,12)
        l = grain(4,4)*2+grain(21,21)*1.96+noise*1.48
    return z/1000, l

def panneau(key, width, n, z, ink, idx):
    # Une bordure fantôme de chaque côté de la maille répétée évite de
    # scinder les normales dupliquées le long du raccord de deux plaques.
    y,x = np.indices((n+3,n+3))
    top = np.pad(z, ((1,2),(1,2)), mode='wrap')
    pts = np.stack([(x-1)*width/n,(1-y)*width/n,top], axis=-1).reshape(-1,3)
    a = (y*(n+3)+x)[:-1,:-1].ravel()
    faces = np.stack([a,a+n+3,a+n+4,a+1], axis=-1)
    mesh = bpy.data.meshes.new(key)
    mesh.from_pydata(pts.tolist(),[],faces.tolist())
    mesh.update()
    assert not mesh.validate(), key
    normal = np.empty((len(pts),3), dtype=np.float32)
    mesh.vertices.foreach_get('normal', normal.ravel())
    use = normal.reshape(n+3,n+3,3)[1:-1,1:-1]
    assert np.allclose(use[0],use[-1],atol=2e-5)
    assert np.allclose(use[:,0],use[:,-1],atol=2e-5)
    nx,ny,nz = use[:-1,:-1].transpose(2,0,1)
    # Cuisson du contraste local par les normales Blender et l'occlusion
    # des lèvres (relief borné pour préserver la couleur d'orthophoto).
    AO = np.minimum(0, z-smooth(z, 2, 2))
    lig = ink+(-nx*.63+ny*.53+nz-1)*112+AO*780
    lig = smooth(lig,1,1)*.25+lig*.75
    lim = 25 if key == 'enrobe' else 30
    for _ in range(5):
        lig = np.clip(lig-lig.mean(),-lim,lim)
    g = np.rint(lig+128).astype('u1')
    assert abs(g.mean()-128)<.15 and g.std()>2
    # Section éditable exacte, sans les deux bandes de garde du calcul.
    mesh.clear_geometry()
    i,j = np.indices((n+1,n+1))
    a = (i*(n+1)+j)[:-1,:-1].ravel()
    faces = np.stack([a,a+n+1,a+n+2,a+1], axis=-1)
    pts = pts.reshape(n+3,n+3,3)[1:-1,1:-1].reshape(-1,3)
    mesh.from_pydata(pts.tolist(),[],faces.tolist())
    mesh.update()
    assert not mesh.validate(), key
    inks = np.pad(g,((0,1),(0,1)),mode='wrap').ravel()
    attr = mesh.attributes.new('variation', 'FLOAT', 'POINT')
    attr.data.foreach_set('value', inks.astype('f')/128)
    clr = palette[key]
    material = bpy.data.materials.new(key)
    material.diffuse_color = [((clr>>j&255)/255)**2.2 for j in (16,8,0)]+[1]
    mesh.materials.append(material)
    obj = bpy.data.objects.new(key,mesh)
    obj.location = (idx%3*3.47, -(idx//3)*3.47,0)
    if idx==8:
        obj.location = (11,0,0)
    obj['pas_metres'] = width
    scene.collection.objects.link(obj)
    return g

sheets = {}
for i,key in enumerate(palette):
    width, size = (12.,256) if key=='enrobe' else (3.2,128)
    g = panneau(key,width,size,*relief(key,size),i)
    png(textures/(key+'.png'),g)
    sheets[key] = base64.b64encode(g.tobytes()).decode('ascii')
    print(key, g.shape, g.min(), g.max(), round(g.mean(),3), round(g.std(),1))
(atlas/'reliefs-blender.js').write_text('// Généré par outils/ardoise/parements.py. Niveaux 8 bits, neutre 128.\nexport const plaques='+json.dumps(sheets,separators=(',',':'))+'\n')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            s = area.spaces.active
            s.shading.color_type = 'MATERIAL'
            s.overlay.show_floor = False
            s.region_3d.view_distance = 13
            s.region_3d.view_location = (6,-4,0)
bpy.ops.wm.save_as_mainfile(filepath=str(gallery/'Parements.blend'),compress=True)
