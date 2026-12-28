"""Lecture Blender des mêmes sommets que l'application. XY mm, Z relatif en cm."""
import base64,json,struct
from pathlib import Path
src=Path(__file__).resolve().parents[3]/'app/src/main/assets/atlas/profils-estimes.js'
estimes={int(i):s for i,s in json.loads(src.read_text().split('export const profils=')[1]).items()}
assert len(estimes)==7714
def lire_volume(i):
    raw=base64.b64decode(estimes[i],validate=True)
    sol,n,m=struct.unpack_from('<hHH',raw)
    assert len(raw)==6+10*n+6*m
    pp=[(x/1000,-y/1000,(z+sol)/100) for x,y,z in struct.iter_unpack('<iih',raw[6:6+10*n])]
    return sol/100,pp,struct.iter_unpack('<HHH',raw[6+10*n:])
