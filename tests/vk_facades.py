"""Comparer une retouche de façades et un nouveau chargement intégral de la scène."""
import ctypes as c
import json
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
from vk_promenade import Engine

root = Path(sys.argv[1])
pose = (root/'frame00.bin').read_bytes()
scene = bytearray((root/'scene.bin').read_bytes())
with tempfile.TemporaryDirectory() as work:
    target = Path(work)
    report = json.loads(subprocess.check_output([
        'node', Path(__file__).with_suffix('.mjs'), root, target]))
    mesh = (target/'mesh.bin').read_bytes()
    edit = (target/'partial.bin').read_bytes()

with Engine() as engine:
    def render(packet):
        if isinstance(packet, bytearray):
            packet = bytes(packet)
        assert engine.scene(engine.ctx, packet, len(packet))
        out = c.create_string_buffer(720*450*4)
        assert engine.draw(engine.ctx, pose, len(pose), out, len(out))
        return np.frombuffer(out.raw, np.uint8).reshape((720*450,4))

    before = render(scene)
    partial = render(edit)
    scene[56:56+len(mesh)] = mesh
    full = render(scene)
    report.update(pilote=engine.device(engine.ctx).decode(), pixels=len(full),
                  modifies=int(np.sum((before != partial).any(axis=1))),
                  ecarts=int(np.sum((partial != full).any(axis=1))))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    assert report['modifies'] > 0 and report['ecarts'] == 0
