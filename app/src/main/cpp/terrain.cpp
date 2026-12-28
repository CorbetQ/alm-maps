#include "terrain.h"
#include "survol.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <memory>
#include <new>

// Keep V8's separate multiplications and additions, including on ARM64.
#ifdef __clang__
#pragma clang fp contract(off)
#endif

namespace {
constexpr uint32_t shader[] = {
#include "terrain.inc"
};
constexpr uint32_t magic = 0x31544c41u; // ALT1
constexpr uint32_t maxGrids = 64;
struct Camera {
    uint32_t tag, w, t, stride, count, revision, reuse, words;
    double sx, sy, da, db, reference, exaggeration;
};
struct Tile {
    int32_t x, y;
    uint32_t step, w, h, offset;
    int32_t l, top, r, bottom;
    uint32_t coarse, reserved;
};
struct Node {
    int32_t x, y;
    uint32_t source, top, bottom;
};
struct Constants {
    uint32_t cols, rows, grids, pad;
    float x0, y0, a, b;
    int32_t left,top;
    uint32_t shift,offset;
    float unused[4];
};
static_assert(sizeof(Camera)==80 && sizeof(Tile)==48 && sizeof(Node)==20 && sizeof(Constants)==64);

bool parse(Camera& c, const void* src, size_t n) {
    if (!src || n < sizeof(c) || n > (32u<<20) || n%4) return false;
    std::memcpy(&c,src,sizeof(c));
    return c.tag==magic && c.words==n/4 && c.w && c.t && c.w<=8192 && c.t<=8192 &&
        c.w*c.t<=6u*1024*1024 && c.stride>=4 && c.stride<=10 && c.count && c.count<=maxGrids &&
        c.revision && c.reuse<=1 &&
        (c.reuse ? n==sizeof(c) : n>=sizeof(c)+c.count*sizeof(Tile)) &&
        std::abs(c.sx)<=1e7 && std::abs(c.sy)<=1e7 && std::abs(c.da)<=1e4 && std::abs(c.db)<=1e4 &&
        std::abs(c.reference)<=4000 && c.exaggeration>=0 && c.exaggeration<=100;
}
bool descriptors(const Camera& c, const void* src, Tile* tiles) {
    const auto* raw = static_cast<const uint8_t*>(src);
    uint32_t next=(sizeof(Camera)+sizeof(Tile)*c.count)/4;
    for (uint32_t i=0;i<c.count;i++) {
        auto& g=tiles[i];
        std::memcpy(&g,raw+sizeof(Camera)+sizeof(Tile)*i,sizeof(Tile));
        if (g.offset!=next || g.w<2 || g.w>1024 || g.h<2 || g.h>1024 || !g.step || g.step>256 ||
            g.x < -1000000 || g.y < -1000000 || g.x>1000000 || g.y>1000000 ||
            g.coarse>256 || (g.coarse && (g.l>g.r || g.top>g.bottom)) || g.reserved) return false;
        next+=(g.w*g.h+1)/2;
        if (next>c.words) return false;
    }
    return next==c.words;
}

inline double mixHeight(double a, double b, uint32_t upper, uint32_t lower) {
    return .1*(((upper&65535u)*(1-a)+(upper>>16)*a)*(1-b)+
               ((lower&65535u)*(1-a)+(lower>>16)*a)*b);
}

struct Relief {
    void* kernel{};
    Tile grids[maxGrids]{};
    uint32_t revision{}, count{};
    // Retain packed decimetres only for boundary corrections and seam blending.
    std::unique_ptr<uint8_t[]> raw;
    std::unique_ptr<Node[]> nodes;
    size_t capacity{};
    // 64 × 64 coarse world cells. Each mask preserves the priority of up to
    // 64 overlapping tiles. Empty cells immediately resolve to zero.
    static constexpr uint32_t side=64;
    static constexpr size_t extra=side*side*2*sizeof(uint32_t);
    int32_t left{},top{};
    uint32_t shift{},offset{};

    void index(size_t n) {
        left=top=1000000;
        int32_t right=-1000000, bottom=-1000000;
        for (uint32_t i=0;i<count;i++) {
            const auto& g=grids[i];
            left=std::min(left,g.x);
            top=std::min(top,g.y);
            right=std::max(right,g.x+int((g.w-1)*g.step));
            bottom=std::max(bottom,g.y+int((g.h-1)*g.step));
        }
        shift=0;
        while ((side<<shift)<uint32_t(std::max(right-left,bottom-top))) shift++;
        offset=uint32_t(n/4);
        uint32_t mask[side*side*2]{};
        for (uint32_t i=0;i<count;i++) {
            const auto& g=grids[i];
            const uint32_t x=g.x-left, y=g.y-top;
            const uint32_t lastX=(x+(g.w-1)*g.step-1)>>shift, lastY=(y+(g.h-1)*g.step-1)>>shift;
            for (uint32_t v=y>>shift;v<=lastY;++v)
                for (uint32_t u=x>>shift;u<=lastX;++u)
                    mask[(v*side+u)*2+i/32]|=1u<<(i%32);
        }
        std::memcpy(raw.get()+n,mask,sizeof(mask));
    }

    ~Relief() { survol_destroy(kernel); }

    bool sample(const Tile& g, double x, double y, double& value) const {
        const double u=(x-g.x)/g.step, v=(y-g.y)/g.step;
        if (u<0 || v<0 || u>=g.w-1 || v>=g.h-1) return false;
        const uint32_t i=uint32_t(u), j=uint32_t(v);
        const auto* p=raw.get()+4*g.offset+2*(j*g.w+i);
        uint32_t upper,lower;
        std::memcpy(&upper,p,4);
        std::memcpy(&lower,p+2*g.w,4);
        if ((upper|lower)&0x80008000u) return false;
        value=mixHeight(u-i,v-j,upper,lower);
        return true;
    }

    double seam(const Tile& g, double x, double y, double height) const {
        if (!g.coarse) return height;
        const double t=std::min({x-g.l,y-g.top,g.r-x,g.bottom-y})*.5;
        if (t<1) {
            double outer;
            for (uint32_t i=0;i<count;i++) {
                if (grids[i].step==g.coarse && sample(grids[i],x,y,outer))
                    return outer+(height-outer)*t*t*(3-2*t);
            }
        }
        return height;
    }

    double at(const Node& node, double x, double y) const {
        // Integer IGN origins and steps make the metre cell a sufficient key.
        // On an exact metre, or when float32 rotation fell on the neighbouring
        // cell, recompute using the same operations as the JS bilinear sampler.
        if ((x==node.x || (x>node.x+1e-9 && x<node.x+1.-1e-9)) &&
            (y==node.y || (y>node.y+1e-9 && y<node.y+1.-1e-9)) && node.source<=count) {
            if (!node.source) return 0;
            const auto& g=grids[node.source-1];
            const double u=(x-g.x)/g.step, v=(y-g.y)/g.step;
            const double h=mixHeight(u-int(u),v-int(v),node.top,node.bottom);
            return seam(g,x,y,h);
        }
        double h;
        for (uint32_t i=0;i<count;i++)
            if (sample(grids[i],x,y,h)) return seam(grids[i],x,y,h);
        return 0;
    }

    bool run(const Camera& c, const void* src, size_t n, void* dest) {
        const auto stride=c.stride;
        Constants k{};
        k.cols=(c.w+stride-1)/stride+1;
        k.rows=(c.t+stride-1)/stride+1;
        k.grids=c.count;
        k.x0=float(-c.sx*c.da-c.sy*c.db);
        k.y0=float(-c.sy*c.da+c.sx*c.db);
        k.a=float(stride*c.da);
        k.b=float(stride*c.db);
        if (std::abs(k.x0)>1e7f || std::abs(k.y0)>1e7f) return false;
        const size_t total=size_t(k.cols)*k.rows;
        if (total>capacity) {
            nodes.reset(new(std::nothrow) Node[total]);
            if (!nodes) { capacity=0; return false; }
            capacity=total;
        }
        if (c.reuse) {
            if (revision!=c.revision || count!=c.count || !raw) return false;
        } else {
            revision=0;
            if (!descriptors(c,src,grids)) return false;
            raw.reset(new(std::nothrow) uint8_t[n+extra]);
            if (!raw) return false;
            std::memcpy(raw.get(),src,n);
            count=c.count;
            index(n);
        }
        k.left=left;
        k.top=top;
        k.shift=shift;
        k.offset=offset;
        if (!survol_dispatch(kernel,c.reuse?nullptr:raw.get(),c.reuse?0:n+extra,nodes.get(),total*sizeof(Node),
                             (k.cols+7)/8,(k.rows+7)/8,&k)) {
            revision=0;
            return false;
        }
        revision=c.revision;
        const double da=c.da,db=c.db;
        // Exact JS corner expressions and order of addition matter at integer
        // rows where one ulp in the height would change the selected roof.
        auto* out=static_cast<uint8_t*>(dest);
        for (uint32_t y=0,j=0;y<c.t;y+=stride,++j) {
            const double dy=y-c.sy;
            for (uint32_t x=0,i=0;x<c.w;x+=stride,++i) {
                const auto* q=nodes.get()+j*k.cols+i;
                const double dx=x-c.sx, X=dx*da+dy*db, Y=dy*da-dx*db;
                const double a=at(q[0],X,Y);
                const double b=at(q[1],X+da*stride,Y-db*stride);
                const double u=at(q[k.cols],X+db*stride,Y+da*stride);
                const double v=at(q[k.cols+1],X+stride*(da+db),Y+stride*(da-db));
                const uint32_t nx=std::min(stride,c.w-x);
                for (uint32_t row=0;row<std::min(stride,c.t-y);++row) {
                    const double left=a+(u-a)*row/stride,right=b+(v-b)*row/stride;
                    double z=(left-c.reference)*c.exaggeration;
                    const double dz=(right-left)*c.exaggeration/stride;
                    auto* start=out+4*((y+row)*c.w+x);
                    for (uint32_t column=0;column<nx;++column,z+=dz) {
                        float value=float(z);
                        std::memcpy(start+column*4,&value,4);
                    }
                }
            }
        }
        return true;
    }
};
}

void* terrain_create() {
    auto* r=new(std::nothrow) Relief;
    if (r && (r->kernel=survol_kernel(shader,sizeof(shader)))) return r;
    delete r;
    return nullptr;
}

void terrain_destroy(void* terrain) { delete static_cast<Relief*>(terrain); }

size_t terrain_bytes(const void* packet,size_t n) {
    Camera c{};
    return parse(c,packet,n) ? size_t(c.w)*c.t*4 : 0;
}

bool terrain_draw(void* terrain,const void* input,size_t n,void* out,size_t outBytes) {
    Camera c{};
    auto* r=static_cast<Relief*>(terrain);
    return r && out && parse(c,input,n) && outBytes==size_t(c.w)*c.t*4 && r->run(c,input,n,out);
}
