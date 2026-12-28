"""Lecture des corrections dans la chaîne d’export, sans altérer la source IGN."""
import base64,struct
from pathlib import Path
src=Path(__file__).resolve().parents[2]
def all_patches():
 s=(src/'app/src/main/assets/atlas/corrections-blender.js').read_text()
 buf=base64.b64decode(s.split("'")[1])
 offset=0
 while offset<len(buf):
  i,n,t=struct.unpack_from('<IHH',buf,offset)
  offset+=8
  end=offset+(6*(n+t)if n else 3*t)
  yield i,(n,t,buf[offset:end])
  offset=end
 assert offset==len(buf)
patches=dict(all_patches())
def correction(i,row):
 if i not in patches:return row
 x,y,g,nv,nf,raw=row
 n,t,body=patches[i]
 if n:return x,y,g,n,t,body
 temp=bytearray(raw)
 for j,d in struct.iter_unpack('<Hb',body):
  assert j<nv
  off=j*6+4
  struct.pack_into('<h',temp,off,struct.unpack_from('<h',temp,off)[0]+d)
 return x,y,g,nv,nf,bytes(temp)
