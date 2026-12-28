#include "carte.h"
#include "promenade.h"
#include "survol.h"
#include "terrain.h"
#include <cstdlib>
#include <cstring>
#include <cmath>

namespace {
constexpr uint32_t shader[]={
#include "carte_shader.inc"
};
constexpr size_t MiB=1024u*1024u;
struct Pose {
    uint32_t w,h,W,H;
    float x[4],y[4],reserved[4];
};
static_assert(sizeof(Pose)==64);
bool frame(uint32_t w,uint32_t h){
    return w && h && w<=8192 && h<=8192 && w*h<=4*1024*1024;
}
}
Carte::~Carte(){
    reset();
    terrain_destroy(relief);
    survol_destroy(plan);
    survol_destroy(aerien);
    promenade_destroy(rue);
}
void Carte::reset(){
    if(input!=small)std::free(input);
    input=nullptr;cursor=total=action=id=0;
}
bool Carte::reserve(uint32_t op,uint32_t ticket,size_t bytes){
    reset();
    if(!ticket||op<1||op>8||!bytes||bytes%4)return false;
    constexpr size_t caps[]={0,128*MiB,16*MiB,64*MiB,16*MiB+64,4,32*MiB,64*MiB,16*MiB};
    if(bytes>caps[op])return false;
    input=bytes<=sizeof(small)?small:static_cast<uint8_t*>(std::malloc(bytes));
    if(!input)return false;
    total=bytes;action=op;id=ticket;
    return true;
}
size_t Carte::outputSize() const{
    if(!input||cursor!=total)return 0;
    if(action==1||action==5)return 4;
    if((action==2||action==8)&&total>=184){
        float dim[2];
        std::memcpy(dim,input,sizeof(dim));
        for(auto f:dim)if(!(f>=1&&f<=8192&&f==std::floor(f)))return 0;
        uint32_t w=dim[0],h=dim[1];
        return frame(w,h)?(action==8?4:w*h*4):0;
    }
    if(action==6){
        const auto n=terrain_bytes(input,total);
        return n<=24*MiB?n:0;
    }
    if(action==3||action==7){
        size_t n=survol_bytes(input,total);
        return n<=32*MiB?n:0;
    }
    if(action==4&&total>=sizeof(Pose)){
        Pose v;
        std::memcpy(&v,input,sizeof(v));
        if(!frame(v.w,v.h)||!frame(v.W,v.H))return 0;
        if(total==sizeof(Pose)){
            if(!plan||width!=v.w||height!=v.h)return 0;
        }else if(total!=sizeof(Pose)+v.w*v.h*4)return 0;
        for(int i=0;i<3;i++)
            if(!(std::abs(v.x[i])<100000&&std::abs(v.y[i])<100000))return 0;
        return v.W*v.H*4;
    }
    return 0;
}
// La taille de sortie est déterminée par outputSize avant tout appel à execute.
bool Carte::execute(void* out,size_t n){
    if(!n||!out||!input||cursor!=total)return false;
    if(action==5){
        promenade_destroy(rue);rue=nullptr;bound=false;
        std::memset(out,0,n);
        return true;
    }
    if(action==1){
        // Ne pas garder la grille aérienne et la ville piétonne simultanément.
        terrain_destroy(relief);relief=nullptr;
        survol_destroy(plan);plan=nullptr;width=height=0;
        survol_destroy(aerien);aerien=nullptr;
        if(!rue)rue=promenade_create();
        if(!rue||!promenade_scene(rue,input,total)){
            promenade_destroy(rue);rue=nullptr;bound=false;return false;
        }
        int samples=promenade_samples(rue);
        std::memcpy(out,&samples,sizeof(samples));
        return true;
    }
    if(action==8){
#ifdef __ANDROID__
        if(n!=4||!window||!rue)return false;
        if(!bound){
            if(!promenade_surface(rue,window))return false;
            bound=true;
        }
        if(!promenade_present(rue,input,total))return false;
        const uint32_t ack=8;
        std::memcpy(out,&ack,4);
        return true;
#else
        return false;
#endif
    }
    if(action==2){
        if(!rue||!promenade_draw(rue,input,total,out,n)){
            promenade_destroy(rue);rue=nullptr;bound=false;return false;
        }
        return true;
    }
    if(action==6){
        if(!relief)relief=terrain_create();
        if(relief&&terrain_draw(relief,input,total,out,n))return true;
        terrain_destroy(relief);relief=nullptr;return false;
    }
    if(action==7)return survol_cpu(input,total,out,n);
    if(action==3){
        if(!aerien)aerien=survol_create();
        if(!aerien||!survol_draw(aerien,input,total,out,n)){
            survol_destroy(aerien);aerien=nullptr;return false;
        }
        return true;
    }
    if(action==4){
        Pose v;std::memcpy(&v,input,sizeof(v));
        if(!plan)plan=survol_kernel(shader,sizeof(shader));
        const size_t size=total-sizeof(v);
        if(!plan||!survol_dispatch(plan,size?input+sizeof(v):nullptr,size,out,n,(v.W+7)/8,(v.H+7)/8,&v)){
            survol_destroy(plan);plan=nullptr;width=height=0;return false;
        }
        width=v.w;height=v.h;
        return true;
    }
    return false;
}
