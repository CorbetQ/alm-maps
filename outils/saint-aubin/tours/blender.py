"""Construit des objets Blender indépendants dans le repère local de la carte."""
from pathlib import Path
import bpy, gzip, json, sys
from array import array
source, target = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Origine WGS84'] = '47.47, -0.555'
scene['Axes'] = 'X est, Y nord, Z altitude IGN69 en mètres'
scene['Projection'] = 'EPSG 3857 centré, facteur cos(47.47°)'
material = bpy.data.materials.new('Angers • Teintes de la carte')
material.use_nodes = True
nodes = material.node_tree.nodes
attr = nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'Teintes'
attr.location = (-480, 200)
material.node_tree.links.new(attr.outputs['Color'], nodes.get('Principled BSDF').inputs['Base Color'])
def linear(v):
    c = v / 255
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
lut = [linear(v) for v in range(256)]
with gzip.open(source, 'rt') as stream:
    sites = json.load(stream)
for site in sites:
    mesh = bpy.data.meshes.new(site['name'])
    mesh.from_pydata(site['vertices'], [], site['triangles'])
    mesh.update()
    colors = mesh.color_attributes.new(name='Teintes', type='BYTE_COLOR', domain='CORNER')
    rgba = array('f')
    for rgb in site['colors']:
        rgba.extend(([lut[c] for c in rgb]+[1.])*3)
    colors.data.foreach_set('color', rgba)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(site['name'], mesh)
    obj['Emprises'] = ', '.join(map(str, site['ids']))
    obj.location = site['origin']
    scene.collection.objects.link(obj)
    obj.select_set(True)
    print(obj.name,len(mesh.polygons),obj.location[:])
    assert len(mesh.polygons) == len(site['triangles']) and len(mesh.polygons) > 200
bpy.context.view_layer.objects.active = scene.objects['Métamorphose']
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.shading.color_type = 'VERTEX'
            space.clip_end = 20000
            space.region_3d.view_location = (540,1034,35)
            space.region_3d.view_distance = 195
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(target).resolve()), compress=True)
bpy.ops.wm.open_mainfile(filepath=str(Path(target).resolve()))
check = {o.name: len(o.data.polygons) for o in bpy.context.scene.objects
         if o.type == 'MESH' and o.data.color_attributes.get('Teintes')}
assert check == {s['name']: len(s['triangles']) for s in sites}
print('Contrôle après réouverture', check, sum(check.values()))
