"""Reconditionner avant signature, sans modifier le DEX ni remplacer les ressources."""
from zipfile import ZipFile,ZIP_STORED
import sys,json,hashlib
with ZipFile(sys.argv[1],metadata_encoding="utf-8") as src, ZipFile(sys.argv[2],"w") as dst:
    files={'assets/atlas/'+path:(sha,n) for path,sha,n,ids in json.loads(src.read('assets/packs.json'))['tiles']}
    assert len(files)==707
    for info in src.infolist():
        data=src.read(info)
        if info.filename in files:
            assert files.pop(info.filename)==(hashlib.sha256(data).hexdigest(),len(data))
        else:
            dst.writestr(info.filename,data,compress_type=info.compress_type,compresslevel=5 if info.compress_type!=ZIP_STORED else None)
    assert not files
    dst.writestr('assets/edition-legere',b'3')
