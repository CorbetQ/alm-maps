"""Compilation SPIR-V, version 1.0, à relancer après modification de survol.comp."""
from pathlib import Path
import tempfile
import struct
import subprocess

base=Path(__file__).resolve()
with tempfile.TemporaryDirectory() as tmp:
    spv=Path(tmp)/"survol.spv"
    subprocess.run(["glslangValidator","-V","--target-env","vulkan1.0","-o",str(spv),str(base.with_suffix(".comp"))],check=True)
    words=[f"0x{v:08x}" for (v,) in struct.iter_unpack("<I",spv.read_bytes())]
    header="// Généré par outils/vulkan/survol.py\nstatic constexpr uint32_t survolShader[] = {\n"
    header+="".join("    "+",".join(words[i:i+8])+",\n" for i in range(0,len(words),8))+"};\n"
    (base.parents[2]/"app/src/main/cpp/survol_spv.h").write_text(header)
