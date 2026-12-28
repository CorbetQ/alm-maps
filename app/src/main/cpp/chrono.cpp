// Index géographique de la BDNB. Le tampon direct appartient à la JVM.
// Coordonnées en pixels de Mercator au niveau 16, origine locale pour les flottants.
#include <jni.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

namespace {
constexpr double PI=3.141592653589793, WORLD=16777216, X0=8360000, Y0=5870000;
constexpr uint32_t MAGIC=0x43485231;
struct Point{float x,y;};
struct Bounds{
    float l=1e8f,t=1e8f,r=-1e8f,b=-1e8f;
    void add(Point p){
        l=std::min(l,p.x);t=std::min(t,p.y);r=std::max(r,p.x);b=std::max(b,p.y);
    }
};
struct Shape{
    Bounds box;
    uint32_t offset, length;
    uint16_t start,end,height,rings;
};
struct Cell{Bounds box;uint32_t first,count;};
struct Index{uint32_t magic,ncells,nshapes,npoints;};
struct Read{
    const uint8_t* p;
    size_t left;
    template<class T> T get(){
        if(left<sizeof(T))throw 0;
        T v;
        memcpy(&v,p,sizeof(T));p+=sizeof(T);left-=sizeof(T);return v;
    }
};
struct Draw{uint32_t idx;float order;};
int group(const Shape &s){
    const auto &b=s.box;
    return int(floor((b.l+b.r)/512))*4096+int(floor((b.t+b.b)/512));
}
template<class T> void copy(uint8_t*& dst,const std::vector<T>& src){
    if(!src.empty())memcpy(dst,src.data(),src.size()*sizeof(T));
    dst+=src.size()*sizeof(T);
}
}
extern "C" JNIEXPORT jobject JNICALL
Java_fr_angersloire_carte_ChronoNative_indexer(JNIEnv* env,jobject,jobject source){
    if(!source)return nullptr;
    auto p=static_cast<uint8_t*>(env->GetDirectBufferAddress(source));
    const auto size=env->GetDirectBufferCapacity(source);
    if(!p||size<8||size>96000000||memcmp(p,"ALM1",4))return nullptr;
    try{
        Read r{p+4,size_t(size)-4};
        uint32_t n=r.get<uint32_t>();
        if(!n||n>500000)return nullptr;
        std::vector<Shape> shapes(n);
        std::vector<Point> points;points.reserve(size/8);
        for(auto& s:shapes){
            s.start=r.get<uint16_t>();s.end=r.get<uint16_t>();
            s.height=r.get<uint16_t>();s.rings=r.get<uint16_t>();
            if(!s.rings||s.end<s.start||s.end>2100||s.height>5000)return nullptr;
            s.offset=uint32_t(points.size());
            for(int j=0;j<s.rings;++j){
                int nb=r.get<uint16_t>();
                if(nb<3)return nullptr;
                points.push_back({float(nb),0});
                for(int k=0;k<nb;++k){
                    double lon=r.get<int32_t>()*1e-7;
                    double lat=r.get<int32_t>()*1e-7;
                    if(lon<-1.2||lon>0||lat<47||lat>48)return nullptr;
                    Point a{float((lon+180)*WORLD/360-X0),
                       float((1-std::asinh(std::tan(lat*PI/180))/PI)*WORLD*.5-Y0)};
                    s.box.add(a);points.push_back(a);
                }
            }
            s.length=uint32_t(points.size())-s.offset;
        }
        if(r.left!=0)return nullptr;
        std::stable_sort(shapes.begin(),shapes.end(),[](const Shape& a,const Shape& b){return group(a)<group(b);});
        std::vector<Cell> grid;
        for(uint32_t i=0;i<n;++i){
            if(!i||group(shapes[i-1])!=group(shapes[i]))grid.push_back({{},i,0});
            Cell& c=grid.back();c.count++;
            auto b=shapes[i].box;
            c.box.add({b.l,b.t});c.box.add({b.r,b.b});
        }
        Index idx{MAGIC,uint32_t(grid.size()),n,uint32_t(points.size())};
        size_t bytes=sizeof(Index)+sizeof(Cell)*grid.size()+sizeof(Shape)*n+sizeof(Point)*points.size();
        if(bytes>140000000)return nullptr;
        auto type=env->FindClass("java/nio/ByteBuffer");
        if(!type)return nullptr;
        auto alloc=env->GetStaticMethodID(type,"allocateDirect","(I)Ljava/nio/ByteBuffer;");
        if(!alloc)return nullptr;
        auto target=env->CallStaticObjectMethod(type,alloc,jint(bytes));
        if(env->ExceptionCheck()||!target)return nullptr;
        auto out=static_cast<uint8_t*>(env->GetDirectBufferAddress(target));
        if(!out)return nullptr;
        memcpy(out,&idx,sizeof(Index));out+=sizeof(Index);
        copy(out,grid);copy(out,shapes);copy(out,points);
        return target;
    } catch(...){return nullptr;}
}

// Format de sortie en flottants : longueur, début, fin, hauteur en mètres,
// nombre d'anneaux, puis pour chaque anneau le nombre de points et les paires d'écran.
// Le même ordre de profondeur sert aux deux côtés de la comparaison.
extern "C" JNIEXPORT jint JNICALL
Java_fr_angersloire_carte_ChronoNative_projeter(JNIEnv* env,jobject,jobject buffer,jobject output,
        jdouble x,jdouble y,jdouble sx,jdouble sy,jdouble tilt,jdouble hm,
        jint w,jint h,jint an,jint autre){
    if(!buffer||!output)return -1;
    auto idx=static_cast<const Index*>(env->GetDirectBufferAddress(buffer));
    auto out=static_cast<float*>(env->GetDirectBufferAddress(output));
    auto cap=env->GetDirectBufferCapacity(output)/4;
    if(!idx||!out||env->GetDirectBufferCapacity(buffer)<jlong(sizeof(Index))||idx->magic!=MAGIC||
        !std::isfinite(x+y+sx+sy+tilt+hm)||tilt<.2||tilt>1||hm<0||cap<1||w<1||h<1)return -1;
    auto nc=idx->ncells,ns=idx->nshapes,np=idx->npoints;
    if(nc>ns||ns>500000||np>15000000||
       env->GetDirectBufferCapacity(buffer)!=jlong(sizeof(Index)+sizeof(Cell)*nc+sizeof(Shape)*ns+sizeof(Point)*np))return -1;
    auto cells=reinterpret_cast<const Cell*>(idx+1);
    auto shapes=reinterpret_cast<const Shape*>(cells+nc);
    auto points=reinterpret_cast<const Point*>(shapes+ns);
    const double ax=std::abs(sx),ay=std::abs(sy);
    x-=X0;y-=Y0;
    auto visible=[&](const Bounds& b,double height,float& order){
        auto dx=(b.l+b.r)*.5-x,dy=(b.t+b.b)*.5-y;
        auto rx=(b.r-b.l)*.5,ry=(b.b-b.t)*.5;
        auto vy=(dy*sx+dx*sy)*tilt, half=(ry*ax+rx*ay)*tilt;
        order=float(vy+half);
        return order>=-h*.5-2 && vy-half<=h*.5+height*hm+2 &&
            std::abs(dx*sx-dy*sy)<=w*.5+rx*ax+ry*ay+2;
    };
    try{
        std::vector<Draw> order;
        for(uint32_t i=0;i<nc;i++){
            const auto& g=cells[i];
            float depth;
            if(!visible(g.box,500,depth))continue;
            if(g.first>ns||g.count>ns-g.first)return -1;
            for(uint32_t j=g.first;j<g.first+g.count;++j){
                const auto& s=shapes[j];
                if(an&&autre&&(!s.end||s.end>std::max(an,autre)))continue;
                if(visible(s.box,s.height*.1,depth))order.push_back({j,depth});
            }
        }
        std::stable_sort(order.begin(),order.end(),[](auto a,auto b){return a.order<b.order;});
        int count=0;
        for(auto row:order){
            const auto& s=shapes[row.idx];
            if(s.offset>np||s.length>np-s.offset||s.length<=s.rings)return -1;
            auto last=5+2*s.length-s.rings;
            if(count+last>uint64_t(cap))return -2;
            auto p=s.offset,limit=p+s.length;
            out[count++]=float(last);out[count++]=s.start;out[count++]=s.end;
            out[count++]=s.height*.1f;out[count++]=s.rings;
            for(uint32_t k=0;k<s.rings;++k){
                if(p>=limit)return -1;
                float num=points[p++].x;
                if(!(num>=3&&num<=limit-p))return -1;
                out[count++]=num;
                for(uint32_t j=0;j<uint32_t(num);j++){
                    auto a=points[p++];
                    auto dx=a.x-x,dy=a.y-y;
                    out[count++]=float(w*.5+dx*sx-dy*sy);
                    out[count++]=float(h*.5+(dy*sx+dx*sy)*tilt);
                }
            }
            if(p!=limit)return -1;
        }
        return count;
    }catch(...){return -1;}
}
