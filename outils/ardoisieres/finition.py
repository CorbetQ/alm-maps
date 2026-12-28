"""Textures embarquées et projection métrique des enveloppes de la métropole."""
from pathlib import Path
import bpy
import numpy as np

SURFACES = ('tuffeau', 'ardoise', 'schiste', 'tuile', 'enduit', 'bardage', 'zinc', 'bois')
ROOFS = [1, 3, 6]
PERIOD = 3.2
LAYER = 'Parement 3.20 m'


def habiller(mat, name):
    """Les cartes de relief sont linéaires. À 128 le pigment est inchangé."""
    src = Path(__file__).resolve().parents[1]/'ardoise'/'textures'/(name+'.png')
    image = bpy.data.images.load(str(src))
    image.colorspace_settings.name = 'Non-Color'
    assert tuple(image.size) == (128, 128)
    image.pack()
    image.filepath = '//textures/'+src.name
    mat.use_nodes = True
    mat['Matière'] = name
    mat['Période (m)'] = PERIOD
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    def node(t, x, y):
        n = nodes.new('ShaderNode'+t)
        n.location = x, y
        return n
    surface = nodes.get('Principled BSDF')
    surface.inputs['Roughness'].default_value = .52 if name in ('bardage','zinc') else .81
    uv = node('UVMap', -1150, 0)
    uv.uv_map = LAYER
    texture = node('TexImage', -930, 0)
    texture.image = image
    texture.extension = 'REPEAT'
    link(uv.outputs[0], texture.inputs[0])
    mix = node('MixRGB', -490, 180)
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1.
    mix.inputs[1].default_value = [v*255/128 for v in mat.diffuse_color[:3]]+[1.]
    link(texture.outputs['Color'], mix.inputs[2])
    link(mix.outputs[0], surface.inputs['Base Color'])
    bump = node('Bump', -490, -90)
    bump.inputs['Strength'].default_value = .27
    bump.inputs['Distance'].default_value = .012
    link(texture.outputs['Color'], bump.inputs['Height'])
    link(bump.outputs['Normal'], surface.inputs['Normal'])


def axe(rings):
    """Le plus long côté fixe le sens de pose de tous les pans d’une emprise."""
    r = rings[0]
    (x, y), (a, b) = max(zip(r, r[1:]+r[:1]),
                          key=lambda ab:(ab[0][0]-ab[1][0])**2+(ab[0][1]-ab[1][1])**2)
    d = ((a-x)**2+(b-y)**2)**.5
    assert d > 0
    return (x, -y, (a-x)/d, (y-b)/d)


def indices(mesh):
    starts = np.empty(len(mesh.polygons), dtype='i')
    mesh.polygons.foreach_get('loop_start', starts)
    ids = np.empty(len(mesh.loops),dtype='i')
    mesh.loops.foreach_get('vertex_index', ids)
    return starts, ids, np.repeat(np.arange(len(starts)),np.diff(np.append(starts,len(ids))))


def placage(mesh, coords, mats, axes):
    # Coordonnées locales avant conversion en float32 pour garder la précision
    # au bord de l'agglomération. Le toit conserve la phase entre triangles.
    starts, ids, face = indices(mesh)
    co = coords.reshape((-1, 3)).astype('d')
    x0, y0, u, v = np.array(axes,dtype='d').T
    walls = ~np.isin(mats, ROOFS)
    i = starts[walls]
    delta = co[ids[i+1], :2]-co[ids[i], :2]
    d = np.linalg.norm(delta,axis=1)
    assert (d>0).all(),mesh.name
    u[walls], v[walls] = (delta/d[:,None]).T
    x, y, z = co[ids].T
    x -= x0[face]
    y -= y0[face]
    uv = np.vstack((x*u[face]+y*v[face],np.where(walls[face],z,y*u[face]-x*v[face]))).T
    assert np.isfinite(uv).all()
    layer = mesh.uv_layers.new(name=LAYER, do_init=False)
    layer.data.foreach_set('uv',np.ascontiguousarray(uv/PERIOD,dtype='f').ravel())
    return len(uv)


def verifier(mesh):
    """Relire les UV et les matériaux des .blend enregistrés, pas le générateur."""
    for m, name in zip(mesh.materials,SURFACES,strict=True):
        assert m['Matière']==name and m['Période (m)']==PERIOD
        image = next(n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
        assert image.packed_file and tuple(image.size)==(128,128)
        assert image.name==name+'.png'
    layer = mesh.uv_layers[LAYER]
    assert len(layer.data)==len(mesh.loops)
    uv = np.empty(len(mesh.loops)*2,dtype='f')
    layer.data.foreach_get('uv',uv)
    assert np.isfinite(uv).all()
    uv = uv.reshape((-1,2)).astype('d')*PERIOD
    starts, ids, face = indices(mesh)
    mats = np.empty(len(starts),dtype='i')
    mesh.polygons.foreach_get('material_index',mats)
    assert mats.min()>=0 and mats.max()<len(SURFACES)
    # Contrôler toutes les arêtes. Les parois sont en vraie grandeur,
    # les couvertures en projection horizontale continue.
    verts = np.empty(len(mesh.vertices)*3,dtype='f')
    mesh.vertices.foreach_get('co',verts)
    co = verts.reshape((-1,3))[ids].astype('d')
    coord = np.arange(len(uv))+1
    coord[np.append(starts[1:],len(uv))-1]=starts
    delta = co[coord]-co
    delta[np.isin(mats,ROOFS)[face],2]=0
    err = np.abs(np.linalg.norm(delta,axis=1)-np.linalg.norm(uv[coord]-uv,axis=1))
    assert err.max()<.002,(mesh.name,err.max())
    return len(uv),float(err.max())
