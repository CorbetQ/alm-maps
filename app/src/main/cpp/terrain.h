#pragma once
#include <stddef.h>

extern "C" {
void* terrain_create();
void terrain_destroy(void* terrain);
// ALC relief packet, little endian. One controller per serial map worker.
// Result contains W*T Float32 elevations before roads, structures and trees.
size_t terrain_bytes(const void* packet, size_t n);
bool terrain_draw(void* terrain, const void* input, size_t n, void* out, size_t outBytes);
}
