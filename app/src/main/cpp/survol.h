#pragma once
#include <stddef.h>
#include <stdint.h>

// Chaque contexte appartient à un seul fil et se détruit après le dernier appel.
extern "C" {
void* survol_create();
void survol_destroy(void* kernel);
size_t survol_bytes(const void* packet, size_t n);
bool survol_draw(void* kernel, const void* packet, size_t n, void* out, size_t outBytes);

// Noyau compute Vulkan 1.0, deux SSBO (lecture / écriture) et 64 octets de
// constantes optionnelles. source=nullptr et size=0 réutilisent la dernière entrée.
void* survol_kernel(const uint32_t* spirv, size_t bytes);
bool survol_dispatch(void* kernel, const void* source, size_t size,
                     void* out, size_t outBytes, uint32_t groupsX, uint32_t groupsY,
                     const void* constants=nullptr);
}
