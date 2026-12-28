#pragma once
#include <cstddef>
#include <cstdint>
#include <vector>

namespace alc::routes {
// RTE1 : les tronçons ont deux arcs orientés. Un seul graphe et un espace
// de travail privé par Routes, sans adresse conservée au-delà de l'appel.
struct Query {
    int mode,style,options,start,end;
    double pace,from,to,x,y;
};
// Un chemin vide signifie qu'aucune solution n'est autorisée. Une entrée
// invalide lève une exception interceptée côté JNI, pour reprise en Kotlin.
std::vector<int> find(const void* data,size_t bytes,void* scratch,size_t capacity,
                      const Query& query,const uint8_t* closed,size_t count);

struct Position { int segment; double latitude,longitude,along; };
Position project(const void* line,size_t bytes,double lat,double lon,double scale,
                 double previous,double permitted);
}
