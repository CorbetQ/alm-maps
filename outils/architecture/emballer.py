"""Archive des scènes Blender, séparée des ressources Android."""
import sys,json,hashlib,zipfile
from pathlib import Path
src=Path(sys.argv[1])
output=Path(sys.argv[2])
root=Path(__file__).resolve().parents[2]
stats=json.loads((src/'bilan.json').read_text())
assert stats['lidar']==157628 and stats['bdtopo']==7755 and stats['tuiles']==290
with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_STORED) as target:
    for name,length in stats['secteurs']:
        f=src/name
        assert f.stat().st_size==length and length>1000000
        target.write(f,name)
    for file in ("monuments.blend","tours.md","glace.md","controle/README.md","controle/inventaire.csv.gz","controle/bilan.json"):
        target.write(root/"docs/saint-aubin"/file,"Saint-Aubin/"+file)
    for file in ("variantes.blend","variantes.csv","variantes-rue.csv","variantes.md","volumes.md","volumes.csv.gz","ouvrages.md","terrain.md","terrain.json","voirie.md","comparer.html"):
        target.write(root/"docs/aquavita"/file,"AquaVita/"+file)
    target.write(src/'Versants.blend','Ardoisieres/Versants.blend')
    for file in ('Clocher.blend','Lavoir.md','Lavoir-2.7.0.jpg','Lavoir-2.8.0.jpg'):
        target.write(root/'versions/controles/Ardoisieres'/file,'Ardoisieres/'+file)
    for file in ('README.md','communes.csv','voirie.csv','voirie.md'):
        target.write(root/'docs/ardoisieres'/file,'Ardoisieres/'+file)
    for file in ('Parements.blend','Parements.png','README.md'):
        target.write(root/'docs/ardoise'/file,'Ardoisieres/Matieres/'+file)
    for file in sorted((root/'outils/ardoise/textures').glob('*.png')):
        target.write(file,'textures/'+file.name)
    for file in sorted((root/'docs/mail').iterdir()):
        if file.is_file() and file.suffix in ('.gz','.md','.csv'):
            target.write(file,'Mail/'+file.name,compress_type=zipfile.ZIP_DEFLATED)
    for name in ('styles-01.png','styles-26.png'):
        target.write(root/'versions/controles/Mail'/name,'Mail/'+name)
    target.write(src/'bilan.json','bilan.json')
    target.write(src/'dimensions.json','dimensions.json',compress_type=zipfile.ZIP_DEFLATED)
    for file in ('Facades.blend','pans.json','toits.json','README.md','comparateur.html'):
        target.write(root/'docs/bellebeille'/file,'Belle-Beille/'+file)
    for name in ['docs/architecture/Angers-50-styles.blend','docs/architecture/README.md','docs/architecture/comparateur.html',
                 'docs/reperes/reperes.blend','outils/architecture/styles.json']:
        target.write(root/name,Path(name).name)
with zipfile.ZipFile(output) as target:
    assert target.testzip() is None
with output.open('rb') as f:
    digest=hashlib.file_digest(f,'sha256').hexdigest()
output.with_suffix('.zip.sha256').write_text(f'{digest}  {output.name}\n')
print(output.name,output.stat().st_size,digest)
