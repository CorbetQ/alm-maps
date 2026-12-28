// Exercice des commandes sans JNI. Le même objet sert au banc Chromium.
#include "../app/src/main/cpp/carte.h"
#include <cassert>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <cstdio>

extern "C" bool essai(const uint32_t* packet,size_t bytes,void* out,size_t* length){
    static Carte carte;
    if(bytes<=16||bytes>16+1024*1024)return false;
    auto op=packet[0],ticket=packet[1],size=packet[2],off=packet[3];
    if(!off&&!carte.reserve(op,ticket,size))return false;
    if(op!=carte.action||carte.id!=ticket||carte.cursor!=off||size!=carte.total||bytes-16>size-off)
        return false;
    std::memcpy(carte.input+off,packet+4,bytes-16);
    carte.cursor+=bytes-16;
    *length=0;
    if(carte.cursor!=size)return true;
    *length=carte.outputSize();
    auto ok=*length&&carte.execute(out,*length);
    carte.reset();
    return ok;
}
int main(){
    Carte c;
    assert(!c.reserve(4,1,1));
    assert(!c.reserve(2,1,1024*1024*256));
    assert(!c.reserve(100,1,4));
    for(auto op:{6u,7u}){
        assert(!c.reserve(op,1,128*1024*1024));
        assert(c.reserve(op,1,48));
        std::memset(c.input,0,48);
        c.cursor=48;
        assert(!c.outputSize());
    }
    assert(c.reserve(4,1,64));
    assert(!c.outputSize());
    const uint32_t w=241,h=193;
    const size_t n=w*h;
    using Blocks=std::vector<uint32_t>;
    Blocks result(n), input(16+n);
    auto pose=[&](float a,float tx){
        input[0]=input[2]=w;input[1]=input[3]=h;
        float rows[]={a,0,tx,0,0,1,0,0};
        std::memcpy(&input[4],rows,sizeof(rows));
    };
    auto test=[&](bool upload){
        size_t bytes=64+(upload?n*4:0);
        assert(c.reserve(4,7,bytes));
        std::memcpy(c.input,input.data(),bytes);
        c.cursor=bytes;
        return c.outputSize()==n*4&&c.execute(result.data(),n*4);
    };
    for(uint32_t i=0;i<n;++i)input[16+i]=0xff000000u|((i*2654435761u)&0xffffffu);
    pose(1,0);
    assert(!test(false));
    assert(test(true));
    assert(!std::memcmp(result.data(),input.data()+16,n*4));
    pose(-1,float(w));
    assert(test(false));
    for(uint32_t i=0;i<n;++i)assert(result[i]==input[16+i-i%w+w-1-i%w]);
    pose(1,-11);
    assert(test(false));
    for(uint32_t i=0;i<n;++i)assert(result[i]==(i%w<11?0:input[16+i-11]));
    pose(1,0);
    input[1]=8192;input[0]=8192;
    assert(!test(false));
    pose(1,0);input[4]=0x7fc00000;assert(!test(true));
    puts("Vulkan · identité, reflet, déplacement, conservation du cache et rejet des matrices invalides.");
}
