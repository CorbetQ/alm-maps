// Source C++ commune aux compilations NDK et WebAssembly autonome.
// Pas d'allocation, d'entrée-sortie ni d'appel à la bibliothèque standard.
#include "survol.h"

namespace {
template<class T> constexpr T smaller(T a,T b) { return b<a ? b:a; }
template<class T> constexpr T larger(T a,T b) { return b>a ? b:a; }
constexpr uint32_t header = 8, stride = 18, tile = 8, tileY = 4;
struct Scene {
    uint32_t w, h, count, mask, words, texture;
    uint32_t first() const { return header + words; }
    uint32_t columns() const { return (w + tile - 1) / tile; }
    uint32_t rows() const { return (h + tileY - 1) / tileY; }
};
bool parse(const void* packet, size_t bytes, Scene& s) {
    if (!packet || bytes < header * 4 || bytes > (64u<<20) || bytes % 4) return false;
    uint32_t a[header];
    __builtin_memcpy(a, packet, sizeof(a));
    if (a[0]!=0x31564c41 || !a[1] || !a[2] || a[1]>8192 || a[2]>8192 ||
        a[3] > bytes/(stride*4) || a[4]>65535 || a[5]>1 || a[7]!=bytes/4) return false;
    float night;
    __builtin_memcpy(&night,a+6,4);
    if (!(night>=0.f && night<=1.f)) return false;
    uint32_t n = a[1]*a[2];
    s = {a[1],a[2],a[3],a[5],3*n+a[5]*((n+31)/32),a[4]};
    return s.words <= (8u<<20) && s.first()+stride*s.count+3*s.texture <= a[7];
}
bool textures(const Scene& scene, const uint8_t* raw, size_t size) {
    const uint32_t table = scene.first()+stride*scene.count;
    uint32_t data = table+3*scene.texture;
    for (uint32_t t=table; t<table+3*scene.texture; t+=3) {
        uint32_t tex[3];
        __builtin_memcpy(tex,raw+t*4,12);
        if (!tex[0] || tex[0]>8192 || !tex[1] || tex[1]>8192 || tex[2]!=data) return false;
        data+=tex[0]*tex[1];
        if (data > size/4) return false;
    }
    return data==size/4;
}

// Limites communes au shader et au moteur CPU. Les conversions d'indices et
// les produits de dimensions sont bornés avant toute lecture de texture.
inline bool attributes(const float (&a)[stride], const Scene& scene) {
    for (auto v:a) if (!(__builtin_fabsf(v)<=16777216.)) return false;
    if (a[9]<0 || a[11]<-1 || a[11]>scene.texture || (a[11]>0 && a[11]!=__builtin_floorf(a[11]))) return false;
    for (uint32_t j=12;j<18;++j) if (__builtin_fabsf(a[j])>65536) return false;
    return true;
}

// Les buffers de la passerelle ne sont pas nécessairement alignés. memcpy
// à taille constante donne au compilateur un accès sans hypothèse d'alignement.
template<class T> inline T getWord(const uint8_t* src, uint32_t index) {
    static_assert(sizeof(T)==4);
    T v;
    __builtin_memcpy(&v, src+4*index, 4);
    return v;
}
template<class T> inline void setWord(uint8_t* dst, uint32_t index, T v) {
    static_assert(sizeof(T)==4);
    __builtin_memcpy(dst+4*index, &v, 4);
}
struct Plans {
    uint8_t *pix, *ids, *front, *mask;
    const uint8_t *raw, *table;
    uint32_t width;
    double night;
};
struct Triangle {
    int l,r,t,b;
    double x,y,ux,uy,vx,vy,det;
};
enum class Material { Solid, Glass, Texture };

// Même précision intermédiaire et même ordre des mises à jour que
// survol-raster.js. La profondeur est arrondie en float32 à chaque écriture.
// Les trois spécialisations sortent les tests de matériau de la boucle.
template<Material mode>
void paint(const Plans& p, const Triangle& q, const float* a) {
#ifdef __clang__
#pragma clang fp contract(off)
#endif
    const double du=q.vy/q.det, dv=-q.uy/q.det;
    const double z=a[2], hu=a[5]-z, hv=a[8]-z;
    const auto col=uint32_t(a[9]);
    const int red=col>>16, green=(col>>8)&255, blue=col&255;
    const uint32_t solid=0xff000000u|(blue<<16)|(green<<8)|red;
    const uint32_t id=uint32_t(larger(0.f,a[10]));
    auto* mask=a[10]<0 ? p.mask : nullptr;
    const double alpha=-a[11], remain=1.-alpha;
    const double s0=a[12], t0=a[13], su=a[14]-s0, tu=a[15]-t0;
    const double sv=a[16]-s0, tv=a[17]-t0;
    const uint8_t* tex=nullptr;
    int w=0,h=0;
    if constexpr (mode==Material::Texture) {
        const auto i=(uint32_t(a[11])-1)*3;
        w=int(getWord<uint32_t>(p.table,i));
        h=int(getWord<uint32_t>(p.table,i+1));
        tex=p.raw+4*getWord<uint32_t>(p.table,i+2);
    }
    const double dx=q.l-q.x;
    for (int y=q.t; y<=q.b; ++y) {
        const double dy=y-q.y;
        double u=(dx*q.vy-dy*q.vx)/q.det, v=(q.ux*dy-q.uy*dx)/q.det;
        uint32_t i=y*p.width+q.l;
        for (int x=q.l; x<=q.r; ++x,++i,u+=du,v+=dv) {
            // Si le pas s'éloigne du bord, aucun autre pixel de cette
            // ligne ne pourra franchir ce demi-plan.
            if (u<-.00001) { if (du<=0.) break; continue; }
            if (v<-.00001) { if (dv<=0.) break; continue; }
            if (u+v>1.00001) continue;
            const double d=z+hu*u+hv*v;
            if (d+.012<getWord<float>(p.front,i)) continue;
            uint32_t rgba=solid;
            if constexpr (mode==Material::Glass) {
                const auto old=getWord<uint32_t>(p.pix,i);
                const auto r=uint32_t(red*alpha+(old&255)*remain);
                const auto g=uint32_t(green*alpha+((old>>8)&255)*remain);
                const auto b=uint32_t(blue*alpha+((old>>16)&255)*remain);
                rgba=0xff000000u|(b<<16)|(g<<8)|r;
            }
            if constexpr (mode==Material::Texture) {
                const double s=(s0+u*su+v*sv)*w, t=(t0+u*tu+v*tv)*h;
                const int ix=larger(0,smaller(int(s),w-1)), iy=larger(0,smaller(int(t),h-1));
                const auto* c=tex+4*(ix+w*iy);
                if (c[3]<120) continue;
                const int r=c[0]*red/255, g=c[1]*green/255, b=c[2]*blue/255;
                rgba=0xff000000u|(b<<16)|(g<<8)|r;
                if (p.night && id && b-r>22 && g-r>10 && r<125 && b>68 && b<182 &&
                    (int(s*4/w)+5*int(t*4/h)+int(a[11])*3)%7<4) {
                    rgba=0xfe000000u|uint32_t(r+(253-r)*p.night)|
                         (uint32_t(g+(209-g)*p.night)<<8)|(uint32_t(b+(117-b)*p.night)<<16);
                }
            }
            setWord(p.pix,i,rgba);
            if (mask) mask[i>>3] |= uint8_t(1u<<(i&7));
            if constexpr (mode!=Material::Glass) {
                setWord(p.front,i,float(d));
                if (id) setWord(p.ids,i,id);
            }
        }
    }
}
}

bool survol_cpu(const void* packet, size_t n, void* out, size_t outBytes) {
#ifdef __clang__
#pragma clang fp contract(off)
#endif
    Scene scene{};
    const auto* raw=static_cast<const uint8_t*>(packet);
    if (!out || !parse(packet,n,scene) || outBytes!=scene.words*4 || !textures(scene,raw,n)) return false;
    auto* pix=static_cast<uint8_t*>(out);
    if (pix!=raw+4*header) {
#if defined(__wasm__)
        // La version embarquée écrit toujours dans les plans du paquet.
        return false;
#else
        const auto srcAddr=reinterpret_cast<uintptr_t>(packet), dstAddr=reinterpret_cast<uintptr_t>(out);
        if (dstAddr>=srcAddr ? dstAddr-srcAddr<n : srcAddr-dstAddr<outBytes) return false;
        __builtin_memcpy(pix,raw+4*header,outBytes);
#endif
    }
    const auto bytes=4*scene.w*scene.h;
    const Plans planes{pix,pix+bytes,pix+2*bytes,scene.mask?pix+3*bytes:nullptr,raw,
                       raw+4*(scene.first()+stride*scene.count),scene.w,getWord<float>(raw,6)};
    uint32_t budget=128u<<20;
    for (uint32_t i=0;i<scene.count;++i) {
        float a[stride];
        __builtin_memcpy(a,raw+4*(scene.first()+stride*i),sizeof(a));
        if (!attributes(a,scene)) return false;
        const double x=a[0], y=a[1]-.92, x1=a[3], y1=a[4]-.92, x2=a[6], y2=a[7]-.92;
        const double ux=x1-x, uy=y1-y, vx=x2-x, vy=y2-y, det=ux*vy-uy*vx;
        if (__builtin_fabs(det)<.001) continue;
        const int l=larger(0,int(__builtin_ceil(smaller(x,smaller(x1,x2)))));
        const int r=smaller(int(scene.w)-1,int(__builtin_floor(larger(x,larger(x1,x2)))));
        const int t=larger(0,int(__builtin_ceil(smaller(y,smaller(y1,y2)))));
        const int b=smaller(int(scene.h)-1,int(__builtin_floor(larger(y,larger(y1,y2)))));
        if (l>r || t>b) continue;
        const uint32_t area=uint32_t(r-l+1)*(b-t+1);
        if (area>budget) return false;
        budget-=area;
        const Triangle q{l,r,t,b,x,y,ux,uy,vx,vy,det};
        if (a[11]<0.) paint<Material::Glass>(planes,q,a);
        else if (a[11]>0.) paint<Material::Texture>(planes,q,a);
        else paint<Material::Solid>(planes,q,a);
    }
    return true;
}
