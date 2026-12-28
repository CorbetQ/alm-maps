"""Planche orthographique depuis Angers-50-styles.blend. Blender Workbench."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parents[2]/'docs/architecture/vues'
out.mkdir(exist_ok=True)
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=640
scene.render.resolution_y=480
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=.61
sh=scene.display.shading
sh.color_type='MATERIAL'
sh.light='STUDIO'
sh.show_cavity=True
sh.cavity_type='WORLD'
sh.cavity_ridge_factor=1.2
sh.cavity_valley_factor=1.5
scene.display.render_aa='8'
cam=bpy.data.cameras.new('Vue des façades')
cam.type='ORTHO'
cam.clip_end=350
camera=bpy.data.objects.new('Objectif',cam)
scene.collection.objects.link(camera)
scene.camera=camera
direction=Vector((.56,-1,.49)).normalized()
camera.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
R=camera.rotation_euler.to_matrix()
groups=list(scene.collection.children)
for g in groups:g.hide_render=True
bpy.context.view_layer.update()
for k,g in enumerate(groups,1):
    if '--' in sys.argv and str(k) not in sys.argv[sys.argv.index('--')+1:]:continue
    g.hide_render=False
    corners=[R.transposed()@(o.matrix_world@Vector(v)) for o in g.objects for v in o.bound_box]
    lo=Vector([min(c[j] for c in corners) for j in range(3)])
    hi=Vector([max(c[j] for c in corners) for j in range(3)])
    camera.location=R@((lo+hi)*.5)+direction*110
    cam.ortho_scale=max(hi.x-lo.x,(hi.y-lo.y)*4/3)*1.13
    scene.render.filepath=str(out/('%02d.png'%k))
    bpy.ops.render.render(write_still=True)
    g.hide_render=True
