"""Relecture des plaques éditables après leur sauvegarde. Exécution dans Blender."""
from pathlib import Path
import bpy
import numpy as np

source = Path(__file__).resolve().parents[1] / 'docs/ardoise/Parements.blend'
bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False)
plaques = bpy.context.scene.objects
assert set(plaques.keys()) == {
    'ardoise','tuile','zinc','tuffeau','enduit','schiste','bardage','bois','enrobe'
}
for objet in plaques:
    n, periode = (256,12) if objet.name=='enrobe' else (128,3.2)
    mesh = objet.data
    assert len(mesh.polygons)==n*n and len(mesh.vertices)==(n+1)**2
    assert abs(objet.dimensions[0]-periode)<1e-5 and abs(objet.dimensions[1]-periode)<1e-5
    for layer,key,axis in [(mesh.vertices,'co',3),(mesh.attributes['variation'].data,'value',1)]:
        ar = np.empty(len(mesh.vertices)*axis,dtype='f')
        layer.foreach_get(key,ar)
        h = ar.reshape(n+1,n+1,axis)[:,:,-1]
        assert np.isfinite(h).all() and h.min()<h.max()
        assert np.array_equal(h[0],h[-1]) and np.array_equal(h[:,0],h[:,-1])
    print(objet.name,len(mesh.polygons),round(objet.dimensions[2]*1000,1),'mm')
