"""Generate actual IGN tile packets with Node and replay them through Vulkan.

g++ -std=c++17 -O3 -fPIC -shared app/src/main/cpp/{survol,terrain}.cpp -lvulkan -o terrain.so
python3 tests/vk_terrain.py ./terrain.so
"""
import ctypes as c
import json
import math
from pathlib import Path
import struct
import subprocess
import sys
import time


def measure(values):
    seq = sorted(values)
    return dict(mean=sum(values)/len(values), p50=seq[math.ceil(.5*len(seq))-1], p95=seq[math.ceil(.95*len(seq))-1])


def main(path):
    dll = c.CDLL(str(Path(path).resolve()))
    dll.terrain_create.restype = c.c_void_p
    dll.terrain_destroy.argtypes = [c.c_void_p]
    dll.terrain_bytes.argtypes = [c.c_void_p, c.c_size_t]
    dll.terrain_bytes.restype = c.c_size_t
    dll.terrain_draw.argtypes = [c.c_void_p, c.c_void_p, c.c_size_t, c.c_void_p, c.c_size_t]
    dll.terrain_draw.restype = c.c_bool
    ctx = dll.terrain_create()
    assert ctx, 'Vulkan non disponible'
    count, samples = 0, 0
    bench = []
    node = subprocess.Popen(['node', str(Path(__file__).with_suffix('.mjs')), '--export'], stdout=subprocess.PIPE)
    try:
        while True:
            size = node.stdout.read(4)
            if not size:
                break
            info = json.loads(node.stdout.read(struct.unpack('<I', size)[0]))
            packet = node.stdout.read(info['size'])
            expected = node.stdout.read(info['n']*4)
            n = dll.terrain_bytes(packet, len(packet))
            assert n == len(expected) == info['n']*4
            out = c.create_string_buffer(n)
            start = time.perf_counter_ns()
            assert dll.terrain_draw(ctx, packet, len(packet), out, n), info['name']
            elapsed = (time.perf_counter_ns()-start)/1e6
            actual = out.raw
            if actual != expected:
                differences = [(i, f, g) for i, ((f,), (g,)) in enumerate(zip(
                    struct.iter_unpack('<f', actual), struct.iter_unpack('<f', expected))) if f != g]
                raise AssertionError((info['name'], len(differences), differences[:5]))
            count += 1
            samples += info['n']
            if info['times']:
                bench.append((info, packet, elapsed, expected))
        assert node.wait() == 0
        assert count == 72
        print(json.dumps(dict(cases=count, samples=samples, mismatches=0)), flush=True)
        for info, packet, elapsed, expected in bench:
            out = c.create_string_buffer(len(expected))
            assert dll.terrain_draw(ctx, packet, len(packet), out, len(expected))
            header = bytearray(packet[:80])
            struct.pack_into('<II', header, 24, 1, 20)
            raw = bytes(header)
            times = []
            for i in range(56):
                start = time.perf_counter_ns()
                ok = dll.terrain_draw(ctx, raw, len(raw), out, len(expected))
                ms = (time.perf_counter_ns()-start)/1e6
                assert ok
                if i >= 8:
                    times.append(ms)
            assert out.raw == expected
            print(json.dumps(dict(name=info['name'], grids=info['grids'], bytes=info['size'],
                                  cold_ms=elapsed, js_ms=measure([t[0] for t in info['times']]),
                                  packet_ms=measure([t[1] for t in info['times']]),
                                  cached_ms=measure([t[2] for t in info['times']]),
                                  native_ms=measure(times)), ensure_ascii=False), flush=True)
        stale = bytearray(raw)
        struct.pack_into('<I', stale, 20, info['id']+1)
        assert not dll.terrain_draw(ctx, bytes(stale), 80, out, len(expected))
        assert not dll.terrain_draw(ctx, packet, len(packet)-4, out, len(expected))
        assert not dll.terrain_draw(ctx, packet, len(packet), out, len(expected)-1)
        for offset in (0, 4, 8, 12, 16, 24, 28, 88, 92, 96, 100):
            bad = bytearray(packet)
            struct.pack_into('<I', bad, offset, 0xffffffff)
            assert not dll.terrain_draw(ctx, bytes(bad), len(bad), out, len(expected)), offset
    finally:
        if node.poll() is None:
            node.terminate()
            node.wait()
        dll.terrain_destroy(ctx)


if __name__ == '__main__':
    main(sys.argv[1])
