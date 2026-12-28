"""Contrôle après réouverture de toutes les scènes créées par metropole.py."""
import bpy, sys, json
from pathlib import Path
import numpy as np
out=Path(sys.argv[sys.argv.index('--')+1])
stats=json.loads((out/'bilan.json').read_text())
features=json.loads((out/'dimensions.json').read_text())
ids=set()
nv=nf=0
for serial,(name,_) in enumerate(stats['secteurs'],1):
    bpy.ops.wm.open_mainfile(filepath=str((out/name).resolve()),load_ui=False)
    for obj in bpy.context.scene.objects:
        mesh=obj.data
        v=np.empty(len(mesh.vertices)*3,dtype='f')
        mesh.vertices.foreach_get('co',v)
        assert np.isfinite(v).all()
        ns=np.empty(len(mesh.polygons),dtype='i')
        mesh.attributes['bdtopo'].data.foreach_get('value',ns)
        current=set(np.unique(ns).tolist())
        assert not ids.intersection(current)
        assert all(features[str(i)][2]==serial for i in current)
        ids.update(current)
        nv+=len(mesh.vertices);nf+=len(mesh.polygons)
    print(name,len(ids),nv,nf,flush=True)
assert len(ids)==len(features)==165383
assert nv==stats['sommets'] and nf==stats['faces']
