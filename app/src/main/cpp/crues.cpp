// Exposition cartographique aux zones de crue. Les hauteurs ne modifient
// ni les seuils officiels ni la topologie des scénarios Vigicrues.
#include <jni.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <limits>
#include <vector>

namespace {
struct Invalid {};
void check(bool valid) { if (!valid) throw Invalid{}; }

struct Reader {
    const double* p;
    const double* end;
    size_t count() {
        check(p!=end && *p>=0 && *p<=4000000 && *p==std::floor(*p));
        return size_t(*p++);
    }
    const double* points(size_t n) {
        check(n<=size_t(end-p)/2);
        auto first=p;
        for (size_t i=0; i<n*2; ++i) check(std::isfinite(*p++));
        return first;
    }
};

struct Box {
    double left,top,right,bottom;
    explicit Box(const double* p):left(p[0]),top(p[1]),right(p[0]),bottom(p[1]) {}
    void include(const double* p) {
        left=std::min(left,p[0]); top=std::min(top,p[1]);
        right=std::max(right,p[0]); bottom=std::max(bottom,p[1]);
    }
    bool contains(const double* p) const {
        return p[0]>=left && p[0]<=right && p[1]>=top && p[1]<=bottom;
    }
    bool overlaps(const double* a, const double* b) const {
        return std::min(a[0],b[0])<=right && std::max(a[0],b[0])>=left &&
            std::min(a[1],b[1])<=bottom && std::max(a[1],b[1])>=top;
    }
};
struct Ring {
    Box bounds;
    const double* start;
    const double* end;
    Ring(const double* p,size_t n):bounds(p),start(p),end(p+2*n) {
        for (auto v=p+2; v<end; v+=2) bounds.include(v);
    }
    bool inside(const double* q) const {
        if (!bounds.contains(q)) return false;
        bool odd=false;
        auto a=end-2;
        for (auto b=start; b<end; a=b,b+=2) {
            if ((a[1]>q[1])!=(b[1]>q[1]) &&
                q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0]) odd=!odd;
        }
        return odd;
    }
    bool crosses(const double* p, const double* q) const {
        if (!bounds.overlaps(p,q)) return false;
        const double dx=q[0]-p[0], dy=q[1]-p[1];
        auto a=end-2;
        for (auto b=start; b<end; a=b,b+=2) {
            const double ex=b[0]-a[0], ey=b[1]-a[1];
            const double det=dx*ey-dy*ex;
            if (det==0) continue;
            const double px=a[0]-p[0], py=a[1]-p[1];
            const double t=(px*ey-py*ex)/det;
            const double u=(px*dy-py*dx)/det;
            if (t>=0 && t<=1 && u>=0 && u<=1) return true;
        }
        return false;
    }
};

struct Zone {
    std::vector<Ring> rings;
    bool contains(const double* p) const {
        // Pair-impair, indépendant de l'orientation et de l'ordre des îlots.
        bool odd=false;
        for (const auto& ring:rings) if (ring.inside(p)) odd=!odd;
        return odd;
    }
    bool crosses(const double* path, size_t n) const {
        if (!n) return false;
        if (contains(path)) return true;
        for (size_t i=1; i<n; ++i) {
            const auto* p=path+i*2;
            for (const auto& ring:rings) if (ring.crosses(p-2,p)) return true;
        }
        return false;
    }
};

jbooleanArray test(JNIEnv* env, Reader r) {
    const auto count=r.count(), length=r.count(), places=r.count();
    check(count<=65535 && length<=1000000 && places<=100000);
    std::vector<Zone> zones(count);
    for (auto& zone:zones) {
        auto n=r.count();
        check(n && n<=65535);
        for (size_t i=0; i<n; ++i) {
            auto vertices=r.count();
            check(vertices>=3);
            zone.rings.emplace_back(r.points(vertices),vertices);
        }
    }
    const auto* path=r.points(length);
    const auto* points=r.points(places);
    check(r.p==r.end);
    std::vector<jboolean> hit(places+1);
    for (const auto& zone:zones) {
        if (!hit[0] && zone.crosses(path,length)) hit[0]=JNI_TRUE;
        for (size_t i=0; i<places; ++i)
            if (!hit[i+1] && zone.contains(points+i*2)) hit[i+1]=JNI_TRUE;
    }
    auto output=env->NewBooleanArray(jsize(hit.size()));
    if (output) env->SetBooleanArrayRegion(output,0,jsize(hit.size()),hit.data());
    return output;
}
}

extern "C" JNIEXPORT jbooleanArray JNICALL
Java_fr_angersloire_carte_CruesNatives_tester(JNIEnv* env, jobject, jobject buffer) {
    if (!buffer) return nullptr;
    auto bytes=env->GetDirectBufferCapacity(buffer);
    if (bytes<24 || bytes>32000000 || bytes%8) return nullptr;
    auto* p=static_cast<const double*>(env->GetDirectBufferAddress(buffer));
    if (!p || reinterpret_cast<uintptr_t>(p)%alignof(double)) return nullptr;
    try {
        return test(env,{p,p+bytes/8});
    } catch (...) { return nullptr; }
}

extern "C" JNIEXPORT jintArray JNICALL
Java_fr_angersloire_carte_CruesNatives_courbe(JNIEnv* env, jobject, jlongArray dates, jintArray niveaux) {
    if (!dates || !niveaux) return nullptr;
    auto n=env->GetArrayLength(dates);
    if (n<1 || n>100000 || env->GetArrayLength(niveaux)!=n) return nullptr;
    try {
        std::vector<jlong> times(static_cast<size_t>(n));
        std::vector<jint> mm(static_cast<size_t>(n));
        env->GetLongArrayRegion(dates,0,n,times.data());
        if (env->ExceptionCheck()) return nullptr;
        env->GetIntArrayRegion(niveaux,0,n,mm.data());
        if (env->ExceptionCheck()) return nullptr;
        if (times.front()<0 || !std::is_sorted(times.begin(),times.end())) return nullptr;
        // Fenêtre de 24 h, pas horaire. À distance égale, conserver le
        // relevé antérieur. Aucune interpolation au-delà de vingt minutes.
        constexpr jlong minute=60000;
        jint samples[25]{};
        for (int i=0; i<=24; ++i) {
            const auto target=times.back()-(24-i)*60*minute;
            auto at=std::lower_bound(times.begin(),times.end(),target);
            if (at!=times.begin() && target-at[-1]<=*at-target) --at;
            samples[i]=std::abs(*at-target)<=20*minute ?
                mm[size_t(at-times.begin())] : std::numeric_limits<jint>::min();
        }
        auto output=env->NewIntArray(25);
        if (output) env->SetIntArrayRegion(output,0,25,samples);
        return output;
    } catch (...) { return nullptr; }
}
