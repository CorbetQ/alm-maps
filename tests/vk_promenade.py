#!/usr/bin/env python3
"""Replay existing JS scene / camera packets using the Android C++ code on Linux.

g++ -std=c++17 -O3 -fPIC -shared app/src/main/cpp/promenade.cpp -lvulkan -o ./promenade.so
python3 tests/vk_promenade.py scene.bin 'frame%02d.bin' out.rgba 48
"""
import argparse
import ctypes as c
import json
import math
import os
from pathlib import Path
import struct
from time import perf_counter_ns


class Engine:
    def __init__(self):
        dll = c.CDLL(os.path.abspath(os.environ.get('PROMENADE_SO', 'promenade.so')))
        ptr, size = c.c_void_p, c.c_size_t

        def api(name, result, *args):
            fn = getattr(dll, 'promenade_'+name)
            fn.argtypes = args
            fn.restype = result
            return fn

        self.dll = dll
        self.scene = api('scene', c.c_bool, ptr, ptr, size)
        self.draw = api('draw', c.c_bool, ptr, ptr, size, ptr, size)
        self.destroy = api('destroy', None, ptr)
        self.device = api('device', c.c_char_p, ptr)
        self.samples = api('samples', c.c_int, ptr)
        start = perf_counter_ns()
        self.ctx = api('create', ptr)()
        self.startup = (perf_counter_ns()-start)/1e6
        if not self.ctx:
            raise RuntimeError("No compatible Vulkan 1.0 graphics device with 4x MSAA")

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.destroy(self.ctx)


def bench(args):
    packets = [Path(args.frame % i if '%' in args.frame else args.frame).read_bytes() for i in range(args.count)]
    w, h = map(int, struct.unpack_from('<ff', packets[0]))
    assert 0 < w*h <= 2400000
    out = c.create_string_buffer(w*h*4)
    raw = Path(args.scene).read_bytes()
    with Engine() as vk:
        start = perf_counter_ns()
        if not vk.scene(vk.ctx, raw, len(raw)):
            raise ValueError('scene')
        upload = (perf_counter_ns()-start)/1e6
        cmd = [(vk.ctx, p, len(p), out, len(out)) for p in packets]
        for i in range(args.warmup):
            if not vk.draw(*cmd[i % args.count]):
                raise ValueError('warmup')
        times = []
        for call in cmd:
            start = perf_counter_ns()
            if not vk.draw(*call):
                raise ValueError('render')
            times.append((perf_counter_ns()-start)/1e6)
        if not vk.draw(*cmd[0]):
            raise ValueError('capture')
        Path(args.output).write_bytes(out.raw)
        order = sorted(times)
        result = dict(device=vk.device(vk.ctx).decode(), samples=vk.samples(vk.ctx), width=w, height=h,
                      startup_ms=vk.startup, upload_ms=upload, warmup=args.warmup, count=len(times),
                      frame_ms=times, mean_ms=sum(times)/len(times), fps=1000*len(times)/sum(times),
                      p50=order[math.ceil(.50*len(times))-1], p95=order[math.ceil(.95*len(times))-1],
                      p99=order[math.ceil(.99*len(times))-1])
        print(json.dumps(result))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene")
    parser.add_argument("frame")
    parser.add_argument("output")
    parser.add_argument("count", type=int, nargs='?', default=48)
    parser.add_argument("--warmup", type=int, default=8)
    bench(parser.parse_args())
