"""Lot de données attaché aux versions 1.1. Les chemins sont relatifs à assets/."""
import hashlib, sys, zipfile
from pathlib import Path
src=Path(__file__).resolve().parents[1]/'app/src/main/assets'
archive=Path(sys.argv[1]).resolve()
files=[]
for mask in ('*.bin','atlas/*.pdf','atlas/data/**/*','atlas/images/**/*','atlas/apercus/**/*','carte/angers.mbtiles'):
    files.extend(f for f in src.glob(mask) if f.is_file())
assert len(files)>3900 and len(set(files))==len(files)
assert all(f.suffix.lower() not in ('.p12','.pem','.jks','.env','.keystore','.key') and not f.is_symlink() for f in files)
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in sorted(files):
        z.write(f,f.relative_to(src).as_posix())
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
with archive.open('rb') as f:
    fingerprint=hashlib.file_digest(f,'sha256').hexdigest()
archive.with_suffix('.zip.sha256').write_text(f'{fingerprint}  {archive.name}\n')
print(f'{len(files)} fichiers, {archive.stat().st_size} octets, {fingerprint}')
