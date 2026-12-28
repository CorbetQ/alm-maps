"""Reprend les requêtes d’origine. Refuse une grille différente pour une reproduction à l’identique."""
import hashlib,json,sys
from pathlib import Path
from urllib.request import urlopen
docs=Path(__file__).resolve().parents[3]/'docs/saint-aubin/controle'
dossier=Path(sys.argv[1])
dossier.mkdir(parents=True,exist_ok=True)
for nom,(url,sha) in json.loads((docs/'rasters.json').read_text()).items():
 fichier=dossier/(nom+'.tif')
 if fichier.exists():
  donnees=fichier.read_bytes()
 else:
  assert url.startswith('https://data.geopf.fr/wms-r/wms?')
  with urlopen(url,timeout=120) as page:donnees=page.read()
 if hashlib.sha256(donnees).hexdigest()!=sha:
  raise ValueError(f'La source {nom} diffère de la version utilisée pour ce contrôle')
 if not fichier.exists():fichier.write_bytes(donnees)
 fichier.with_suffix('.url').write_text(url)
