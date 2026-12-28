// Recherche Irigo. Le tampon direct appartient à un seul calcul Kotlin, en
// ordre natif. Aucun pointeur JNI n'est conservé entre deux appels.
#include <jni.h>
#include <algorithm>
#include <cstdint>
#include <limits>
#include <memory>
#include <new>

namespace {
constexpr jint inf = std::numeric_limits<jint>::max();
struct Label {
    jint at = inf, walk = 0;
    // Trois prises au maximum. Indices de la course, montée, descente.
    jint rides[9]{};
    bool improves(jint time, jint walking) const {
        return time < at || (time == at && walking < walk);
    }
};
template<class T>
std::unique_ptr<T[]> storage(jint count) {
    return std::unique_ptr<T[]>(new (std::nothrow) T[count]());
}
bool validSeconds(jint s) { return s >= 0 && s <= 1000000; }

jintArray choose(JNIEnv* env, const jint* p, const jint* end) {
    // Nombre de quais, nombre de courses, heure, marges de montée et de
    // correspondance, horizon de recherche et sentinelle des accès fermés.
    const jint n=p[0], count=p[1], now=p[2], board=p[3], change=p[4], horizon=p[5], blocked=p[6];
    p += 7;
    if (n <= 0 || n > 65535 || count <= 0 || count > 100000 ||
        now < 0 || now >= 86400 || !validSeconds(board) || !validSeconds(change) ||
        !validSeconds(horizon) || !validSeconds(blocked) || !blocked) return nullptr;

    auto links=storage<const jint*>(n);
    auto trips=storage<const jint*>(count);
    auto ready=storage<Label>(n);
    auto reached=storage<Label>(n);
    if (!links || !trips || !ready || !reached) return nullptr;
    for (jint i=0; i<n; ++i) {
        if (end-p < 3 || !validSeconds(p[0]) || !validSeconds(p[1]) ||
            p[2]<0 || p[2]>(end-p-3)/2) return nullptr;
        links[i]=p;
        if (p[0] < blocked) {
            ready[i].at=now+p[0]+board;
            ready[i].walk=p[0];
        }
        const jint degree=p[2];
        p+=3;
        for (jint k=0; k<degree; ++k,p+=2) {
            if (p[0]<0 || p[0]>=n || !validSeconds(p[1])) return nullptr;
        }
    }
    for (jint i=0; i<count; ++i) {
        if (p==end || p[0]<=0 || p[0]>(end-p-1)/4) return nullptr;
        trips[i]=p;
        const jint length=*p++;
        for (jint j=0; j<length; ++j,p+=4) {
            if (p[0]<0 || p[0]>=n || p[1]<0 || p[1]>255 ||
                p[2]<-86400 || p[2]>500000 || p[3]<-86400 || p[3]>500000) return nullptr;
        }
    }
    if (p!=end) return nullptr;

    jint best=inf, length=0;
    Label result{};
    for (jint round=0; round<3; ++round) {
        std::fill_n(reached.get(), n, Label{});
        const jint slot=3*round;
        for (jint r=0; r<count; ++r) {
            const jint* stop=trips[r]+1;
            const Label* aboard=nullptr;
            jint from=0;
            for (jint i=0; i<trips[r][0]; ++i,stop+=4) {
                const jint id=stop[0], flags=stop[1], arrival=stop[2], departure=stop[3];
                if (arrival>now+horizon || arrival>best) break;
                auto& dest=reached[id];
                if (aboard && !(flags & 2) && dest.improves(arrival,aboard->walk)) {
                    dest=*aboard;
                    dest.at=arrival;
                    dest.rides[slot]=r;
                    dest.rides[slot+1]=from;
                    dest.rides[slot+2]=i;
                }
                const auto& can=ready[id];
                if (can.at<=departure && !(flags & 1) &&
                    (!round || can.rides[slot-3]!=r) && (!aboard || can.walk<aboard->walk)) {
                    aboard=&can;
                    from=i;
                }
            }
        }
        // Les nouvelles correspondances deviennent accessibles au tour
        // suivant. En cas d'égalité, garder l'ordre du fichier GTFS.
        std::fill_n(ready.get(), n, Label{});
        for (jint i=0; i<n; ++i) {
            const auto& hit=reached[i];
            if (hit.at==inf) continue;
            const jint* edges=links[i];
            const jint exit=edges[1];
            const jint cost=hit.at+exit+(hit.walk+exit)/2+round*120;
            if (exit<blocked && cost<best) {
                best=cost;
                result=hit;
                length=slot+3;
            }
            if (round==2) continue;
            for (jint k=-1; k<edges[2]; ++k) {
                const jint id=k<0 ? i : edges[3+k*2];
                const jint seconds=k<0 ? 0 : edges[4+k*2];
                const jint at=hit.at+change+seconds;
                const jint walk=hit.walk+seconds;
                if (seconds>=blocked || at>=best || !ready[id].improves(at,walk)) continue;
                ready[id]=hit;
                ready[id].at=at;
                ready[id].walk=walk;
            }
        }
    }
    auto output=env->NewIntArray(length);
    if (output && length) env->SetIntArrayRegion(output,0,length,result.rides);
    return output;
}
}

extern "C" JNIEXPORT jintArray JNICALL
Java_fr_angersloire_carte_IrigoNatif_choisir(JNIEnv* env, jobject, jobject buffer) {
    if (!buffer) return nullptr;
    const auto bytes=env->GetDirectBufferCapacity(buffer);
    if (bytes<28 || bytes>32000000 || bytes%4) return nullptr;
    const auto* data=static_cast<const jint*>(env->GetDirectBufferAddress(buffer));
    if (!data || reinterpret_cast<uintptr_t>(data)%alignof(jint)) return nullptr;
    return choose(env,data,data+bytes/4);
}
