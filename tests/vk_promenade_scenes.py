"""Small executable Vulkan integration tests. See vk_promenade.py to build the library."""
import ctypes as c
import struct
import unittest
from vk_promenade import Engine

KEEP = 0xffffffff


def tri(color, z=0., x=0., distance=1., u=.5, v=.5):
    # A textured face uses nondegenerate UVs like the actual scene. This also
    # avoids undefined anisotropic sampling for a zero-area texture footprint.
    du = .35 if z > 0 else 0.
    return b''.join(struct.pack('<9f', px+x, -distance, py, *color, u+px*du, v+py*du, z)
                    for px, py in [(-1., -1.), (1., -1.), (0., 1.)])


def scene(mesh=b'', glass=b'', maps=None):
    if maps is None:
        maps = [(0, 0, b'')] * 6
    fields = [len(buf) if buf is not None else KEEP for buf in (mesh, glass)]
    fields += [x for item in maps for x in (item[:2] if item is not None else (KEEP, KEEP))]
    return struct.pack('<14I', *fields) + (mesh or b'') + (glass or b'') + b''.join(item[2] for item in maps if item)


def revisions(mesh, *offsets):
    raw = b''
    for i in offsets:
        raw += struct.pack('<I', i)
        for j in range(6):
            pos = (i+j*9+3)*4
            raw += mesh[pos:pos+24]
    return struct.pack('<14I', 0x80000000 | len(raw), *([KEEP]*13)) + raw


def frame(width=64, height=64, extra=b'', night=0., vent=(0, 0)):
    nums = [width, height, 0, 0, 0, night, 1, 0, 1, 0, 1, 1, *vent, .5, .5, 0, 0, 0, 0, 0, 0]
    return struct.pack('<46f', *nums, *([1000.] * 24)) + extra


class TestPromenade(unittest.TestCase):
    def setUp(self):
        self.vk = Engine()
        self.addCleanup(self.vk.destroy, self.vk.ctx)
        self.assertEqual(self.vk.samples(self.vk.ctx), 4)

    def upload(self, packet):
        return self.vk.scene(self.vk.ctx, packet, len(packet))

    def center(self, w=64, h=64, **options):
        inputs = frame(w, h, **options)
        pixels = c.create_string_buffer(w*h*4)
        self.assertTrue(self.vk.draw(self.vk.ctx, inputs, len(inputs), pixels, len(pixels)))
        offset = 4*((h//2)*w + w//2)
        return tuple(pixels.raw[offset:offset+4])

    def test_texture_revisions_and_reuse(self):
        maps = [(0, 0, b'')] * 6
        maps[3] = (2, 2, bytes((255, 0, 0, 255))*4)
        self.assertTrue(self.upload(scene(tri((1, 1, 1), z=4.), maps=maps)))
        self.assertEqual(self.center(), (255, 0, 0, 255))
        update = [None] * 6
        update[3] = (3, 5, bytes((0, 0, 255, 255))*15)
        self.assertTrue(self.upload(scene(None, None, update)))
        self.assertEqual(self.center(), (0, 0, 255, 255))
        self.assertTrue(self.upload(scene(None, None, [None]*6)))
        self.assertEqual(self.center(128, 64), (0, 0, 255, 255))
        self.assertTrue(self.upload(scene(tri((0, 1, 0)), None, [None]*6)))
        self.assertEqual(self.center(), (0, 255, 0, 255))

    def test_depth_glass_motion_and_night(self):
        mesh = tri((1, 0, 0), x=5.)*24 + tri((0, 1, 0))
        glass = tri((0, 0, 1), z=-.5, distance=.5)
        self.assertTrue(self.upload(scene(mesh, glass)))
        still = self.center()
        self.assertEqual(still[0], 0)
        self.assertTrue(127 <= still[1] <= 128 and 127 <= still[2] <= 128)
        self.assertEqual(still[3], 255)
        self.assertEqual(self.center(extra=tri((1, 0, 0), distance=.25)), (255, 0, 0, 255))
        self.assertEqual(self.center(extra=tri((1, 0, 0), distance=2)), still)
        self.assertNotEqual(self.center(night=1.), still)
        # Entire batch begins outside the frustum, then sways back into view.
        self.assertTrue(self.upload(scene(tri((1, 1, 0), x=-2.08, u=-4., v=0.))))
        self.assertEqual(self.center(), (0, 0, 0, 0))
        self.assertEqual(self.center(vent=(.7, .65)), (255, 255, 0, 255))

    def test_wall_edits_equal_full_upload(self):
        def pixels():
            pose = frame()
            image = c.create_string_buffer(64*64*4)
            self.assertTrue(self.vk.draw(self.vk.ctx, pose, len(pose), image, len(image)))
            return image.raw
        start = tri((1, 0, 0), x=5.)*23
        before = start + tri((1, 0, 0))*2
        after = start + tri((1, 1, 1), z=4.)*2
        maps = [(0, 0, b'')] * 6
        maps[3] = (2, 2, bytes((0, 15, 255, 255))*4)
        self.assertTrue(self.upload(scene(before, maps=maps)))
        red = pixels()
        edits = revisions(after, 23*27)
        self.assertEqual(len(edits), 56+148)
        self.assertTrue(self.upload(edits))
        blue = pixels()
        self.assertNotEqual(red, blue)
        self.assertTrue(self.upload(scene(after, maps=maps)))
        self.assertEqual(blue, pixels())
        self.assertTrue(self.upload(revisions(before, 23*27)))
        self.assertEqual(red, pixels())

    def test_bad_wall_offset(self):
        mesh = tri((1, 0, 0))*2
        self.assertTrue(self.upload(scene(mesh)))
        edits = bytearray(revisions(mesh, 0))
        struct.pack_into('<I', edits, 56, 27)
        self.assertFalse(self.upload(bytes(edits)))

    def test_overlapping_wall_edits(self):
        mesh = tri((1, 0, 0))*4
        self.assertTrue(self.upload(scene(mesh)))
        self.assertFalse(self.upload(revisions(mesh, 0, 27)))

    def test_partial_before_full(self):
        self.assertFalse(self.upload(scene(None, None, [None]*6)))

    def test_short_texture(self):
        maps = [(0, 0, b'')] * 5 + [(1024, 1024, b'')]
        self.assertFalse(self.upload(scene(tri((0, 0, 0)), maps=maps)))

    def test_short_output(self):
        self.assertTrue(self.upload(scene(tri((1, 0, 0)))))
        pose = frame()
        pixels = c.create_string_buffer(8)
        self.assertFalse(self.vk.draw(self.vk.ctx, pose, len(pose), pixels, len(pixels)))
        self.assertEqual(pixels.raw, bytes(8))

    def test_invalid_camera(self):
        self.assertTrue(self.upload(scene(tri((1, 0, 0)))))
        pose = frame(width=float('nan'))
        pixels = c.create_string_buffer(64*64*4)
        self.assertFalse(self.vk.draw(self.vk.ctx, pose, len(pose), pixels, len(pixels)))


if __name__ == '__main__':
    unittest.main()
