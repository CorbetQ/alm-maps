"""Recompiler le shader de déplacement de la carte 2D et 3D."""
import struct, subprocess, tempfile
from pathlib import Path
src=Path(__file__).with_suffix('.comp')
with tempfile.TemporaryDirectory() as d:
    f=Path(d)/'carte.spv'
    subprocess.run(['glslangValidator','-V','--target-env','vulkan1.0','-o',str(f),str(src)],check=True)
    words=['0x%08x'%w for w, in struct.iter_unpack('<I',f.read_bytes())]
    (src.parents[2]/'app/src/main/cpp/carte_shader.inc').write_text(
        '// Généré par outils/vulkan/carte.py\n'+
        ''.join(','.join(words[i:i+8])+',\n' for i in range(0,len(words),8)))
