"""Comparer le même lot de triangles sur V8, C++ et, sur demande, Vulkan.

Depuis la racine, avec Node 22.12+, g++, les en-têtes et le chargeur Vulkan
    python3 tests/vk_survol_capture.py ./mesures       # facultatif
    python3 tests/vk_survol_cpu.py ./mesures --gpu
Les mesures incluent la validation et la lecture GPU. Le pont Android, la
construction des scènes, les légendes et le rendu des sols sont exclus.
"""
import argparse
import ctypes as c
import json
from pathlib import Path
import statistics
import struct
import subprocess
from time import perf_counter_ns

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("sortie", type=Path)
parser.add_argument("--gpu", action="store_true", help="Mesurer aussi Vulkan Compute")
parser.add_argument("--runs", type=int, default=13)
parser.add_argument("--library", type=Path, help="Bibliothèque Linux de survol déjà compilée")
args = parser.parse_args()
assert args.runs > 0
base = Path(__file__).resolve().parents[1]
folder = args.sortie.resolve()
folder.mkdir(exist_ok=True, parents=True)
if not args.library:
    args.library = folder / "survol-cpu.so"
    subprocess.run(["g++", "-std=c++17", "-O3", "-Wall", "-Wextra", "-Werror",
                    "-fno-exceptions", "-fPIC", "-shared", str(base/"app/src/main/cpp/survol.cpp"),
                    "-lvulkan", "-o", str(args.library)], check=True)
subprocess.run(["node", str(base/"tests/vk_survol.mjs"), str(folder), str(args.runs)], check=True)
lib = c.CDLL(str(args.library.resolve()))
ptr, size = c.c_void_p, c.c_size_t
lib.survol_create.restype = ptr
lib.survol_draw.argtypes = [ptr, ptr, size, ptr, size]
lib.survol_draw.restype = c.c_bool
lib.survol_cpu.argtypes = [ptr, size, ptr, size]
lib.survol_cpu.restype = c.c_bool
lib.survol_destroy.argtypes = [ptr]
ctx = lib.survol_create() if args.gpu else None
assert ctx or not args.gpu, "Vulkan Compute indisponible"


def large():
    """65 792 tuiles actives. Exerce le second axe de dispatch de Vulkan 1.0."""
    w, h = 2048, 1028
    n = w*h
    length = 32 + 12*n + 2*72
    raw = bytearray(length)
    struct.pack_into("<8I", raw, 0, 0x31564C41, w, h, 2, 0, 0, 0, length//4)
    for i, xy in enumerate([(0, 0, w, 0, 0, h), (w, 0, 0, h, w, h)]):
        a, b, d, e, f, g = xy
        struct.pack_into("<18f", raw, 32+12*n+i*72,
                         a, b, 3, d, e, 3, f, g, 3, 0x4A8695, 42, 0, 0, 0, 0, 0, 0, 0)
    packet = (c.c_uint8 * length).from_buffer(raw)
    output = c.create_string_buffer(12*n)
    assert lib.survol_cpu(packet, length, output, len(output))
    expected = output.raw
    assert expected[:4*n] == bytes.fromhex("4a8695ff") * n
    assert expected[4*n:8*n] == struct.pack("<I", 42) * n
    assert expected[8*n:] == struct.pack("<f", 3.) * n
    if ctx:
        c.memset(output, 0, len(output))
        assert lib.survol_draw(ctx, packet, length, output, len(output))
        assert output.raw == expected


def validate(model, expected):
    n, length = len(model), len(expected)
    target = c.create_string_buffer(length+1)
    out = c.byref(target, 1)
    # Une entrée mal alignée doit aussi fonctionner sur ARM.
    source = c.create_string_buffer(n+1)
    packet = c.byref(source, 1)
    c.memmove(packet, model, n)
    assert not lib.survol_cpu(packet, n-4, out, length)
    assert not lib.survol_cpu(packet, n, out, length-4)
    assert not lib.survol_cpu(packet, n, packet, length)
    assert lib.survol_cpu(packet, n, out, length)
    assert target.raw[1:] == expected
    assert source.raw[1:] == model
    assert lib.survol_cpu(packet, n, c.byref(source, 33), length)
    assert source.raw[33:33+length] == expected
    assert source.raw[33+length:] == model[32+length:]
    assert source.raw[:33] == b"\x00"+model[:32]


def compare(path):
    model = path.read_bytes()
    target = path.with_suffix(".result").read_bytes()
    info = json.loads(path.with_suffix(".json").read_text())
    validate(model, target)
    n, length = len(model), len(target)
    if path.stem == "vitrine":
        bad = c.create_string_buffer(length)
        for offset, value in [(0, 0), (4, 0xffffffff), (16, 0xfffffff), (24, 0x7fc00000),
                              (32+length+44, 0x40000000), (32+length+6*72+8, 0xff)]:
            malformed = bytearray(model)
            struct.pack_into("<I", malformed, offset, value)
            assert not lib.survol_cpu(bytes(malformed), n, bad, length)
    packet = c.create_string_buffer(model, n)
    output = c.byref(packet, 32)
    original = model[32:32+length]
    cpu, vk = [], []
    for i in range(-3, args.runs):
        # Comme le tableau V8, les plans sont remis à zéro hors chronomètre.
        c.memmove(output, original, length)
        start = perf_counter_ns()
        assert lib.survol_cpu(packet, n, output, length)
        if i >= 0:
            cpu.append((perf_counter_ns()-start)/1e6)
    assert c.string_at(output, length) == target
    if ctx:
        buf = c.create_string_buffer(length)
        for i in range(-3, args.runs):
            start = perf_counter_ns()
            assert lib.survol_draw(ctx, model, n, buf, length)
            if i >= 0:
                vk.append((perf_counter_ns()-start)/1e6)
        # Vérifier la fidélité des identifiants. Le test vk_survol.py mesure
        # aussi la distance des couleurs, la profondeur et le masque.
        k = 4*info["W"]*info["H"]
        assert buf.raw[k:2*k] == target[k:2*k]
        assert buf.raw[3*k:] == target[3*k:]
        info.update(vk=vk, vk_ms=statistics.median(vk))
    info.update(cpu=cpu, cpu_ms=statistics.median(cpu), js_ms=statistics.median(info["js"]),
                verified_bytes=length, input_bytes=n)
    print({k: v for k, v in info.items() if not isinstance(v, list)}, flush=True)
    return info


try:
    records = [compare(p) for p in sorted(folder.glob("*.model"))]
    large()
    (folder/"survol-cpu.json").write_text(json.dumps(records, indent=2))
finally:
    if ctx:
        lib.survol_destroy(ctx)
