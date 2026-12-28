"""Comparer les pixels d’une pose de promenade et conserver les résultats bruts.

Exemple : python3 tests/vk_webgl_compare.py REPERTOIRE/iceparc iceparc-swift.rgba
Ajouter --chronos iceparc-swift.json pour les séries de tests mesurées.
"""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image

def comparer(path,vulkan,chronos):
    reference=json.loads((path/'webgl.json').read_text())
    w,h=reference['w'],reference['h']
    sky=Image.open(path/'sky.png').convert('RGBA')
    assert sky.size==(w,h)
    def lire(file,name):
        raw=file.read_bytes()
        assert len(raw)==w*h*4
        # Les deux moteurs transmettent des couleurs prémultipliées, y
        # compris sur les franges semi-transparentes de l’anticrénelage.
        img=Image.frombytes('RGBa',(w,h),raw).convert('RGBA')
        full=Image.alpha_composite(sky,img).convert('RGB')
        full.save(path/(name+'.png'))
        return np.frombuffer(raw,np.uint8).reshape((h,w,4)),np.array(full)
    a,aa=lire(path/'webgl.rgba','webgl')
    b,bb=lire(vulkan,'vulkan')
    def mesurer(left,right):
        errors=np.abs(left.astype(np.int16)-right)
        maximum=errors.max(axis=2)
        return dict(mae=float(errors.mean()),exact_pct=100*float((maximum==0).mean()),
                    over12_pct=100*float((maximum>12).mean()),worst=int(maximum.max()))
    report=dict(site=reference['site'],width=w,height=h,rgba=mesurer(a,b),rgb=mesurer(aa,bb))
    if chronos:
        vk=json.loads(chronos.read_text())
        assert (vk['width'],vk['height'],vk['samples'])==(w,h,reference['samples'])
        assert len(reference['frames'])==vk['count']==len(vk['frame_ms'])==48
        assert len(reference['warmup'])==vk['warmup']==8
        keys=['mean_ms','p50','p95','fps']
        report.update(webgl={k:reference[k] for k in keys},vulkan={k:vk[k] for k in keys})
    (path/'comparaison.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(report,ensure_ascii=False))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dossier',type=Path)
    parser.add_argument('vulkan',type=Path)
    parser.add_argument('--chronos',type=Path)
    args=parser.parse_args()
    comparer(args.dossier,args.vulkan,args.chronos)
