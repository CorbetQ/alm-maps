"""Préparer les 29 témoins pour Android, à partir de recadrages documentaires IGN."""
import sys,json,subprocess
from pathlib import Path
racine=Path(__file__).resolve().parents[2]
photos=Path(sys.argv[1])
cible=racine/'app/src/main/assets/chrono/bourgs1925'
cible.mkdir(exist_ok=True)
data=json.loads((racine/'versions/controles/Epoques/Temoins1925.json').read_text())
assert len(set(i['code'] for i in data))==len(data)==29
for t in data:
    f=photos/t.pop('image')
    assert f.exists()
    subprocess.run(['convert',str(f),'-thumbnail','850x850>','-quality','85',str(cible/(t['code']+'.webp'))],check=True)
(cible/'index.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
