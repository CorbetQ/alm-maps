// Décodage MVT du plan Android hors-ligne. Aucun état partagé entre les
// threads de chargement, ni pointeur conservé après le retour JNI.
#include <jni.h>
#include <zlib.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

namespace {
using U=uint32_t;
using L=uint64_t;
using Byte=unsigned char;
constexpr size_t limit=16u*1024*1024;
struct Invalid {};
void check(bool valid) { if (!valid) throw Invalid{}; }

template<class T,class S> T bits(S source) {
    static_assert(sizeof(T)==sizeof(S));
    T r;
    std::memcpy(&r,&source,sizeof(T));
    return r;
}

// Les membres gzip successifs sont contrôlés par zlib (taille et CRC).
std::vector<Byte> unpack(Byte *input,size_t length) {
    std::vector<Byte> raw;
    std::array<Byte,16384> block;
    while (length>=2 && input[0]==0x1f && input[1]==0x8b) {
        z_stream z{};
        z.next_in=input;
        z.avail_in=uInt(length);
        check(inflateInit2(&z,16+MAX_WBITS)==Z_OK);
        struct End { z_stream *p; ~End(){inflateEnd(p);} } end{&z};
        int state=Z_OK;
        while (state==Z_OK) {
            z.next_out=block.data();
            z.avail_out=uInt(block.size());
            state=inflate(&z,Z_NO_FLUSH);
            size_t n=block.size()-z.avail_out;
            check(n<=limit-raw.size());
            raw.insert(raw.end(),block.data(),block.data()+n);
        }
        check(state==Z_STREAM_END && z.avail_in<length);
        input=z.next_in;
        length=z.avail_in;
    }
    return raw;
}

int64_t zigzag(L n) { return bits<int64_t>((n>>1) ^ (0uLL-(n&1))); }
struct Message {
    const Byte *p, *end;
    bool more() const { return p<end; }
    L number() {
        L v=0;
        for (unsigned shift=0;shift<=63;shift+=7) {
            check(more());
            U b=*p++;
            check(shift!=63 || b<=1);
            v|=L(b&127)<<shift;
            if (b<128) return v;
        }
        throw Invalid{};
    }
    U field() {
        L tag=number();
        check(tag>=8 && tag<=UINT32_MAX);
        return U(tag);
    }
    Message message() {
        L n=number();
        check(n<=L(end-p));
        auto start=p;
        p+=n;
        return {start,p};
    }
    std::string text() {
        auto m=message();
        return std::string(reinterpret_cast<const char*>(m.p),m.end-m.p);
    }
    L fixed(unsigned n) {
        check(n<=size_t(end-p));
        L v=0;
        for (unsigned j=0;j<n;++j) v|=L(*p++)<<(j*8);
        return v;
    }
    void skip(U tag) {
        switch (tag&7) {
            case 0:number();break;
            case 1:fixed(8);break;
            case 2:message();break;
            case 5:fixed(4);break;
            default:throw Invalid{};
        }
    }
};

struct Value {
    std::string text;
    U tag=0, label=0;
    L raw=0;
    double scalar=0;
    explicit Value(Message m) {
        while (m.more()) {
            auto field=m.field();
            switch (field) {
                case 10:text=m.text();break;
                case 21:raw=m.fixed(4); break;
                case 25:raw=m.fixed(8); break;
                case 32:text=std::to_string(bits<int64_t>(m.number()));break;
                case 40:text=std::to_string(m.number());break;
                case 48:text=std::to_string(zigzag(m.number()));break;
                case 56:text=m.number()?"1":"0";break;
                default:m.skip(field);continue;
            }
            tag=field;
        }
        if (tag==21) scalar=bits<float>(U(raw));
        else if (tag==25) scalar=bits<double>(raw);
        else if (!text.empty()) {
            char *tail=nullptr;
            const char *end=text.data()+text.size();
            scalar=std::strtod(text.c_str(),&tail);
            if (tail<end && (*tail=='d'||*tail=='D'||*tail=='f'||*tail=='F')) ++tail;
            while (tail<end && static_cast<unsigned char>(*tail)<=32) ++tail;
            if (tail!=end) scalar=0;
        }
        if (!std::isfinite(scalar)) scalar=0;
    }
    int flag() const {
        if (tag==10 && (text=="true"||text=="yes"||text=="bridge"||text=="tunnel")) return 1;
        return int(std::clamp(scalar,double(INT32_MIN),double(INT32_MAX)));
    }
};

struct Budget { U features=100000,parts=250000,points=4000000; };
struct Tile {
    Budget budget;
    std::vector<jfloat> coordinates;
    std::string text;
    // Nombre de libellés, puis tailles UTF-8 ou marqueurs float/double.
    // L'indice 0 est la chaîne vide. N'encoder un libellé qu'à son premier usage.
    std::vector<jint> labels{1,0};
    std::vector<jint> records{0};
    std::vector<U> tags,geometry;
    std::vector<jint> lengths;

    U label(const std::string &word) {
        if (word.empty()) return 0;
        U id=labels.front()++;
        labels.push_back(jint(word.size()));
        text.append(word);
        return id;
    }
    U label(Value &v) {
        if (v.label) return v.label;
        if (v.tag==21 || v.tag==25) {
            v.label=labels.front()++;
            labels.push_back(v.tag==21?-1:-2);
            labels.push_back(jint(v.raw));
            if (v.tag==25) labels.push_back(jint(v.raw>>32));
        } else v.label=label(v.text);
        return v.label;
    }
    static void append(std::vector<U> &v,L val) {
        check(val<=UINT32_MAX && v.size()<2000000);
        v.push_back(U(val));
    }
    static void packed(std::vector<U> &v,Message m) {
        while (m.more()) append(v,m.number());
    }

    // Le curseur cumulatif reste au dernier sommet MVT lors de ClosePath,
    // y compris si un point est ajouté au tableau pour fermer le polygone.
    void parts(U type,U extent) {
        check(type>=1 && type<=3);
        size_t first=coordinates.size(), i=0;
        int64_t x=0,y=0;
        const double scale=1.0/extent;
        lengths.clear();
        auto point=[&](float a,float b) {
            check(budget.points>0); --budget.points;
            coordinates.push_back(a);
            coordinates.push_back(b);
        };
        auto finish=[&]() {
            size_t end=coordinates.size();
            if (first==end) return;
            if (end-first<type*2) {
                coordinates.resize(first);
                return;
            }
            check(budget.parts>0); --budget.parts;
            if (type==3 && (coordinates[first]!=coordinates[end-2]||coordinates[first+1]!=coordinates[end-1]))
                point(coordinates[first],coordinates[first+1]);
            lengths.push_back(jint(coordinates.size()-first));
            first=coordinates.size();
        };
        while (i<geometry.size()) {
            U command=geometry[i++],id=command&7,n=command>>3;
            check(n>0);
            if (id==7) {
                check(type==3 && n==1);
                finish();
                continue;
            }
            check((id==1 || id==2) && n<=(geometry.size()-i)/2);
            if (id==2) check(type!=1 && coordinates.size()>first);
            while (n--) {
                if (id==1) finish();
                x+=zigzag(geometry[i++]);
                y+=zigzag(geometry[i++]);
                point(float(x*scale),float(y*scale));
            }
        }
        finish();
    }
    void feature(Message m,U layer,U extent,const std::vector<char> &keys,std::vector<Value> &values) {
        tags.clear();
        geometry.clear();
        U type=0;
        while (m.more()) {
            auto field=m.field();
            switch (field) {
                case 16:append(tags,m.number());break;
                case 18:packed(tags,m.message());break;
                case 24:type=U(m.number());break;
                case 32:append(geometry,m.number());break;
                case 34:packed(geometry,m.message());break;
                default:m.skip(field);
            }
        }
        parts(type,extent);
        if (lengths.empty()) return;
        U kind=0,name=0;
        float height=0;
        int bridge=0,tunnel=0;
        for (size_t j=0;j+1<tags.size();j+=2) {
            if (tags[j]>=keys.size() || tags[j+1]>=values.size()) continue;
            auto &value=values[tags[j+1]];
            switch (keys[tags[j]]) {
                case 'k':kind=label(value);break;
                case 'n':name=label(value);break;
                case 'h':height=float(value.scalar); if (!std::isfinite(height)) height=0;break;
                case 'p':bridge=value.flag();break;
                case 't':tunnel=value.flag();break;
            }
        }
        ++records.front();
        records.insert(records.end(),{jint(layer),jint(kind),jint(name),bits<jint>(height),
                                      bridge,tunnel,jint(lengths.size())});
        records.insert(records.end(),lengths.begin(),lengths.end());
    }
    void layer(Message m) {
        auto objects=m;
        std::string name;
        U extent=4096;
        std::vector<char> keys;
        std::vector<Value> values;
        // Les dictionnaires MVT peuvent être placés après les entités.
        while (m.more()) {
            auto field=m.field();
            switch (field) {
                case 10:name=m.text();break;
                case 26:{
                    check(keys.size()<100000);
                    auto k=m.message();
                    keys.push_back(k.end-k.p==1?char(*k.p):0);
                    break;
                }
                case 34:check(values.size()<250000);values.emplace_back(m.message());break;
                case 40:extent=U(m.number());break;
                default:m.skip(field);
            }
        }
        check(extent>0 && extent<=INT32_MAX);
        U layerId=label(name);
        while (objects.more()) {
            U field=objects.field();
            if (field!=18) { objects.skip(field); continue; }
            auto entry=objects.message();
            check(budget.features>0); --budget.features;
            auto start=coordinates.size();
            try { feature(entry,layerId,extent,keys,values); }
            catch (Invalid) { coordinates.resize(start); }
        }
    }
    void parse(Message m) {
        unsigned count=0;
        while (m.more()) {
            U tag=m.field();
            if (tag!=26) {m.skip(tag);continue;}
            auto envelope=m.message();
            if (++count>512) break;
            try { layer(envelope); }
            catch (Invalid) { /* Conserver les autres couches et entités. */ }
        }
    }
    jobjectArray output(JNIEnv *env) {
        if (records.front()==0) return nullptr;
        auto cls=env->FindClass("java/lang/Object");
        if (!cls) return nullptr;
        auto array=env->NewObjectArray(3,cls,nullptr);
        if (!array) return nullptr;
        auto names=env->NewByteArray(jsize(text.size()));
        if (!names) return nullptr;
        if (!text.empty()) env->SetByteArrayRegion(names,0,jsize(text.size()),reinterpret_cast<const jbyte*>(text.data()));
        auto index=env->NewIntArray(jsize(labels.size()+records.size()));
        if (!index) return nullptr;
        env->SetIntArrayRegion(index,0,jsize(labels.size()),labels.data());
        env->SetIntArrayRegion(index,jsize(labels.size()),jsize(records.size()),records.data());
        auto points=env->NewFloatArray(jsize(coordinates.size()));
        if (!points) return nullptr;
        env->SetFloatArrayRegion(points,0,jsize(coordinates.size()),coordinates.data());
        env->SetObjectArrayElement(array,0,names);
        env->SetObjectArrayElement(array,1,index);
        env->SetObjectArrayElement(array,2,points);
        return array;
    }
};
} // namespace

extern "C" JNIEXPORT jobjectArray JNICALL
Java_fr_angersloire_carte_TuileNative_decoder(JNIEnv *env,jobject,jbyteArray bytes) {
    if (!bytes) return nullptr;
    auto length=env->GetArrayLength(bytes);
    if (length<2 || size_t(length)>limit) return nullptr;
    try {
        Tile tile;
        {
            std::vector<Byte> src(length);
            env->GetByteArrayRegion(bytes,0,length,reinterpret_cast<jbyte*>(src.data()));
            if (env->ExceptionCheck()) return nullptr;
            if (src[0]==0x1f && src[1]==0x8b) src=unpack(src.data(),src.size());
            if (src.empty()) return nullptr;
            tile.parse({src.data(),src.data()+src.size()});
        }
        return tile.output(env);
    } catch (Invalid) {
        return nullptr;
    } catch (const std::bad_alloc &) {
        env->ThrowNew(env->FindClass("java/lang/OutOfMemoryError"),"Tuile MVT");
        return nullptr;
    } catch (...) {
        env->ThrowNew(env->FindClass("java/lang/IllegalStateException"),"Erreur du decodeur MVT");
        return nullptr;
    }
}
