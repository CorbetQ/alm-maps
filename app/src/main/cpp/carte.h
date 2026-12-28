#pragma once
#include <stddef.h>
#include <stdint.h>

// Une instance par WebView. Un seul thread possède les ressources et les files.
struct Carte {
    void *relief=nullptr,*plan=nullptr,*aerien=nullptr,*rue=nullptr;
    void* window=nullptr;
    bool bound=false;
    uint32_t width=0, height=0;
    // Réutilisé par les commandes caméra (64, 80 ou 184 octets)
    // et les petites mises à jour de la scène animée.
    alignas(16) uint8_t small[4096];
    uint8_t* input=nullptr;
    Carte() = default;
    Carte(const Carte&)=delete;
    Carte& operator=(const Carte&)=delete;
    size_t cursor=0,total=0;
    uint32_t action=0,id=0;
    ~Carte();
    void reset();
    bool reserve(uint32_t op,uint32_t ticket,size_t bytes);
    size_t outputSize() const;
    bool execute(void*,size_t);
};
