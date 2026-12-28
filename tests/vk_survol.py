"""Comparer les passes de détail d’un même survol JS/Vulkan sur machine Linux.

python3 tests/vk_survol_capture.py <sortie>       # facultatif, vues de la carte
python3 tests/vk_survol.py <sortie>               # avec ou sans les vues réelles
Dépendances : Node.js >= 22.12, NumPy, Pillow, g++ et Vulkan 1.0.
"""
import argparse
import ctypes as c
import json
from pathlib import Path
import statistics
import struct
import subprocess
from time import perf_counter_ns

import numpy as np
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("sortie", type=Path)
parser.add_argument("--runs", type=int, default=8)
parser.add_argument("--library", type=Path)
args = parser.parse_args()
assert args.runs > 0
base = Path(__file__).resolve().parents[1]
folder = args.sortie.resolve()
folder.mkdir(exist_ok=True, parents=True)
if not args.library:
    args.library = folder / "survol.so"
    subprocess.run(["g++", "-std=c++17", "-O3", "-Wall", "-Wextra", "-Werror",
                    "-fno-exceptions", "-fPIC", "-shared", str(base/"app/src/main/cpp/survol.cpp"),
                    "-lvulkan", "-o", str(args.library)], check=True)
subprocess.run(["node", str(base/"tests/vk_survol.mjs"), str(folder), str(args.runs)], check=True)

lib = c.CDLL(str(args.library.resolve()))
ptr, size = c.c_void_p, c.c_size_t
lib.survol_create.restype = ptr
lib.survol_draw.argtypes = [ptr, ptr, size, ptr, size]
lib.survol_draw.restype = c.c_bool
lib.survol_bytes.argtypes = [ptr, size]
lib.survol_bytes.restype = size
lib.survol_destroy.argtypes = [ptr]
ctx = lib.survol_create()
assert ctx, "Vulkan Compute indisponible"


def compare(src):
    model = src.read_bytes()
    target = src.with_suffix(".result").read_bytes()
    meta = json.loads(src.with_suffix(".json").read_text())
    w, h = meta["W"], meta["H"]
    n = w*h
    dest = c.create_string_buffer(len(target))
    assert lib.survol_bytes(model, len(model)) == len(target)
    assert lib.survol_bytes(model, len(model)-4) == 0
    assert not lib.survol_draw(ctx, model, len(model), dest, len(dest)-4)
    if src.stem == "vitrine":
        for offset, value in [(0, 0), (4, 0xffffffff), (16, 0xfffffff), (24, 0x7fc00000),
                              (32+len(target)+44, 0x40000000), (32+len(target)+6*72+8, 0xff)]:
            malformed = bytearray(model)
            struct.pack_into("<I", malformed, offset, value)
            assert not lib.survol_draw(ctx, bytes(malformed), len(model), dest, len(dest))
    times = []
    cmd = (ctx, model, len(model), dest, len(dest))
    for i in range(-3, args.runs):
        t = perf_counter_ns()
        assert lib.survol_draw(*cmd), src.stem
        if i >= 0:
            times.append((perf_counter_ns()-t)/1e6)
    if src.stem in ("vide", "hors-champ"):
        assert dest.raw == target == model[32:32+len(target)]
    src.with_suffix(".vk").write_bytes(dest.raw)

    def decode(buf, suffix):
        a = np.frombuffer(buf, dtype=np.uint8)
        rgb = a[:n*4].reshape((h, w, 4))
        Image.fromarray(rgb[:, :, :3]).save(src.with_suffix(suffix+".png"))
        return rgb, a[n*4:n*8].view("<u4"), a[n*8:n*12].view("<f4"), np.unpackbits(a[n*12:])

    rgb, ids, z, mask = decode(target, ".js")
    rgb2, ids2, z2, mask2 = decode(dest.raw, ".vk")
    diff = np.abs(rgb.astype(float)-rgb2)
    meta.update(vk=times, mae=float(diff.mean()), pixels=int(np.count_nonzero(diff.any(axis=2))),
                picking=int(np.count_nonzero(ids!=ids2)), silhouette=int(np.count_nonzero(mask!=mask2)),
                depth=int(np.count_nonzero(np.abs(z-z2)>.01)),
                js_ms=statistics.median(meta["js"]), vk_ms=statistics.median(times))
    print({k: v for k, v in meta.items() if not isinstance(v,list)}, flush=True)
    assert np.isfinite(z2).all()
    assert meta["mae"] < .05 and meta["pixels"] < n*.003
    assert meta["picking"] + meta["silhouette"] + meta["depth"] < max(1,n*.0005)
    return meta


try:
    records = [compare(p) for p in sorted(folder.glob("*.model"))]
    (folder/"survol.json").write_text(json.dumps(records, indent=2))
finally:
    lib.survol_destroy(ctx)
