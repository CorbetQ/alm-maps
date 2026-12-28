"""Contrôle après réouverture de toutes les scènes créées par metropole.py."""
import bpy, sys, json
from pathlib import Path
import numpy as np
out=Path(sys.argv[sys.argv.index('--')+1])
stats=json.loads((out/'bilan.json').read_text())
features=json.loads((out/'dimensions.json').read_text())
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'aquavita'/'volumes'))
from lecture_volumes import estimes
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'ardoisieres'))
from finition import verifier
coins=0
ecart=0.
ids=set()
inference=set()
nv=nf=0
for serial,(name,_) in enumerate(stats['secteurs'],1):
    bpy.ops.wm.open_mainfile(filepath=str((out/name).resolve()),load_ui=False)
    for obj in bpy.context.scene.objects:
        mesh=obj.data
        n,erreur=verifier(mesh)
        coins+=n
        ecart=max(ecart,erreur)
        v=np.empty(len(mesh.vertices)*3,dtype='f')
        mesh.vertices.foreach_get('co',v)
        assert np.isfinite(v).all()
        ns=np.empty(len(mesh.polygons),dtype='i')
        mesh.attributes['bdtopo'].data.foreach_get('value',ns)
        flags=np.empty(len(ns),dtype=np.bool_)
        mesh.attributes['toit_estime'].data.foreach_get('value',flags)
        tagged=set(np.unique(ns[flags]).tolist())
        assert not tagged.intersection(np.unique(ns[~flags]).tolist())
        inference.update(tagged)
        current=set(np.unique(ns).tolist())
        assert not ids.intersection(current)
        assert all(features[str(i)][2]==serial for i in current)
        ids.update(current)
        nv+=len(mesh.vertices);nf+=len(mesh.polygons)
    print(name,len(ids),nv,nf,flush=True)
assert len(ids)==len(features)==165383
assert nv==stats['sommets'] and nf==stats['faces']
assert len(inference)==stats['estimes']==7714 and inference==set(estimes)

assert coins==stats['coins_uv'] and coins>=3*nf
print('Relus',coins,'coins UV, écart d’arête maximal en mm',ecart*1000)
