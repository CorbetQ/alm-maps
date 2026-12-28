"""Lecture de la même surcouche verticale que WebView pour Blender."""
import gzip,struct
from pathlib import Path
src=Path(__file__).resolve().parents[3]/'app/src/main/assets/atlas'
def ajustements():
    raw=gzip.decompress((src/'hauteurs-mns.bin').read_bytes())
    nb,=struct.unpack_from('<I',raw)
    offset=4
    for _ in range(nb):
        i,n=struct.unpack_from('<IH',raw,offset)
        offset+=6
        yield i,raw[offset:offset+3*n]
        offset+=3*n
    assert offset==len(raw)
patch=dict(ajustements())
def ajuster_mns(i,rec):
    if i not in patch:return rec
    x,y,g,nv,nf,raw=rec
    data=bytearray(raw)
    dernier=-1
    for j,dz in struct.iter_unpack('<Hb',patch[i]):
        assert dernier<j<nv and 2<=abs(dz)<=9
        dernier=j
        off=6*j+4
        struct.pack_into('<h',data,off,struct.unpack_from('<h',data,off)[0]+dz)
    return x,y,g,nv,nf,bytes(data)
