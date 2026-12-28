#pragma once
#include <stddef.h>

// All calls on a given object are serialized by the owner. Pass little-endian
// bytes. No input pointers are retained. A failed Vulkan call may invalidate
// the context. Switch to WebGL and release this object on any failure.
extern "C" {
void* promenade_create();
void promenade_destroy(void* engine);
// uint32: static vertex bytes, glass vertex bytes, 6 x (width,height).
// Then the two vertex arrays (9 float32 per vertex, triangles) followed by
// six tightly packed RGBA8 textures, top row first. Dimensions 0,0 give black.
// On a revision UINT32_MAX means reuse that buffer, or MAX,MAX that map.
// For the static vertex block only, bit 31 marks a byte count of patches
// (never on the initial scene). Patch: uint32 float offset, then RGB and
// texture coordinates (6 float32) for each of the 6 vertices of one wall.
bool promenade_scene(void* engine, const void* input, size_t bytes);
// float32: width,height,eye.xyz,night,axis.xyzw,focal.xy,vent.xy,centre.xy,
// placage.xy,beam.xyzw,8 lights.xyz; optional dynamic triangles. The returned
// RGBA8 buffer has premultiplied alpha, top row first, with no row padding.
bool promenade_draw(void* engine, const void* input, size_t bytes, void* rgba, size_t rgbaBytes);
const char* promenade_device(void* engine);
int promenade_samples(void* engine);
}

// Android only. The renderer acquires its own ANativeWindow reference.
// Call with nullptr before disposing the Surface. The owner must serialize
// attach/detach with scene/draw/present and destruction.
extern "C" bool promenade_surface(void* engine, void* window);
// Same input as promenade_draw. True means the queue accepted presentation,
// not that a physical screen refresh has occurred. No RGBA returned to CPU.
extern "C" bool promenade_present(void* engine, const void* input, size_t bytes);
