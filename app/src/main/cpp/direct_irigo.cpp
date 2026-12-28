// GTFS Realtime. Parse only the message types consumed by the application.
// Child messages are slices of the input, never unbounded recursive calls.
// Vehicle timestamps and stop forecasts use the caller's single reference time.
#include <jni.h>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <limits>
#include <map>
#include <new>
#include <string>
#include <vector>

namespace {
using U = uint64_t;
struct Invalid {};
void check(bool valid) { if (!valid) throw Invalid{}; }

struct Slice {
    const uint8_t* start{};
    size_t size{};
    Slice take(size_t n) {
        check(n<=size);
        Slice out{start,n};
        start+=n;
        size-=n;
        return out;
    }
    U varint() {
        U value=0;
        for (unsigned shift=0; shift<=63; shift+=7) {
            uint8_t byte=*take(1).start;
            check(shift<63 || byte<=1);
            value|=U(byte&127)<<shift;
            if (!(byte&128)) return value;
        }
        throw Invalid{};
    }
    // Offset is at most 20 bits, text length at most 128 bytes.
    jint ref(const uint8_t* origin) const {
        return size ? jint(((start-origin)<<8) | size) : 0;
    }
    // IDs with ISO controls have the same key as the cleaned JVM string.
    // Text handed back to the UI uses the original UTF-8 decoder.
    std::string key() const {
        std::string s;
        bool blank=true;
        for (size_t i=0; i<size; ++i) {
            uint8_t c=start[i];
            if (c<32 || c==127) continue;
            if (c==0xc2 && i+1<size && start[i+1]>=0x80 && start[i+1]<=0x9f) { ++i; continue; }
            s.push_back(char(c));
            if (c!=32) blank=false;
        }
        return blank ? std::string() : s;
    }
};

struct Field {
    uint32_t id;
    U number{};
    Slice data{};
};

struct Message {
    std::vector<Field> fields;
    explicit Message(Slice s) {
        while (s.size) {
            U key=s.varint();
            check(key>=8 && key<=UINT32_MAX && fields.size()<8192);
            Field f{uint32_t(key>>3)};
            switch (key&7) {
            case 0: f.number=s.varint(); break;
            case 1: s.take(8); continue; // unknown fixed64
            case 2: {
                U n=s.varint();
                check(n<=s.size);
                f.data=s.take(size_t(n));
                break;
            }
            case 5: {
                const auto* p=s.take(4).start;
                f.number=U(p[0])|(U(p[1])<<8)|(U(p[2])<<16)|(U(p[3])<<24);
                break;
            }
            default: throw Invalid{};
            }
            fields.push_back(f);
        }
    }
    Field first(uint32_t id) const {
        for (auto f:fields) if (f.id==id) return f;
        return {};
    }
    U number(uint32_t id) const { return first(id).number; }
    Slice text(uint32_t id) const {
        auto s=first(id).data;
        return s.size<=128 ? s : Slice{};
    }
    Message block(uint32_t id) const { return Message(first(id).data); }
};

double coordinate(uint32_t bits) {
    float x{};
    std::memcpy(&x,&bits,sizeof(x));
    return x;
}

struct Feed {
    const uint8_t* const origin;
    const U now;
    std::vector<jint> packet;
    std::map<std::string,size_t> vehicles;
    bool fresh(U t) const { return t>0 && t>=now-90 && t<=now+30; }
    jint offset(U t) const { return jint(int64_t(t)-int64_t(now)); }

    void vehicle(const Message& row, Slice line, Slice trip) {
        U stamp=row.number(5);
        Slice id=row.block(8).text(1);
        auto key=id.key();
        if (key.empty() || !fresh(stamp)) return;
        auto found=vehicles.find(key);
        if (found!=vehicles.end() && packet[found->second+4]>=offset(stamp)) return;
        auto point=row.block(2);
        uint32_t x=uint32_t(point.number(1)), y=uint32_t(point.number(2));
        double lat=coordinate(x),lon=coordinate(y);
        if (!(lat>=47.15 && lat<=47.8 && lon>=-1.05 && lon<=-.09)) return;
        // Newer readings replace a previous position in place. Keep the
        // feed's insertion order, including for simultaneous timestamps.
        if (found==vehicles.end()) {
            found=vehicles.emplace(key,packet.size()).first;
            packet.resize(packet.size()+8);
        }
        jint* p=packet.data()+found->second;
        p[0]=line.ref(origin); p[1]=trip.ref(origin); p[2]=id.ref(origin);
        p[3]=row.text(7).ref(origin); p[4]=offset(stamp);
        p[5]=jint(x); p[6]=jint(y); p[7]=row.number(4)==1;
    }

    void forecasts(const Message& row, Slice line, Slice trip) {
        if (row.number(4) && !fresh(row.number(4))) return;
        struct Stop { jint name, sequence, delta; };
        std::vector<Stop> stops;
        for (auto field:row.fields) {
            if (field.id!=2) continue;
            Message at(field.data);
            if (at.number(5)) continue; // skipped or no data
            Slice code=at.text(4);
            U t=at.block(2).number(2);
            if (!t) t=at.block(3).number(2);
            if (!code.size || t<now-30 || t>now+21600) continue;
            stops.push_back({code.ref(origin),jint(at.number(1)),offset(t)});
        }
        if (stops.empty()) return;
        std::stable_sort(stops.begin(),stops.end(),[](auto a,auto b){ return a.delta<b.delta; });
        packet.insert(packet.end(),{line.ref(origin),trip.ref(origin),jint(stops.size())});
        for (auto s:stops) packet.insert(packet.end(),{s.name,s.sequence,s.delta});
    }

    void parse(size_t size, uint32_t tag) {
        Message feed({origin,size});
        auto header=feed.block(1);
        U stamp=header.number(3);
        check(!header.number(2) && fresh(stamp));
        packet.push_back(offset(stamp));
        for (auto f:feed.fields) {
            if (f.id!=2) continue;
            Message entity(f.data);
            if (entity.number(2)) continue; // deleted entity
            auto row=entity.block(tag);
            auto journey=row.block(1);
            if (journey.number(4)>1) continue; // cancelled or unsupported
            Slice line=journey.text(5), trip=journey.text(1);
            if (line.key().empty() || trip.key().empty()) continue;
            if (tag==4) vehicle(row,line,trip);
            else forecasts(row,line,trip);
        }
    }
};
}

extern "C" JNIEXPORT jintArray JNICALL
Java_fr_angersloire_carte_DirectIrigo_extraire(JNIEnv* env, jobject, jbyteArray input, jlong now, jint tag) {
    if (!input || now<90 || now>std::numeric_limits<jlong>::max()-21600 || (tag!=3 && tag!=4)) return nullptr;
    auto size=env->GetArrayLength(input);
    if (size<=0 || size>1048576) return env->NewIntArray(0);
    try {
        std::vector<uint8_t> data(static_cast<size_t>(size));
        env->GetByteArrayRegion(input,0,size,reinterpret_cast<jbyte*>(data.data()));
        if (env->ExceptionCheck()) return nullptr;
        Feed feed{data.data(),U(now),{},{}};
        feed.parse(data.size(),uint32_t(tag));
        auto n=jsize(feed.packet.size());
        auto result=env->NewIntArray(n);
        if (result) env->SetIntArrayRegion(result,0,n,feed.packet.data());
        return result;
    } catch (const Invalid&) {
        // An empty packet is a rejected feed. The JVM will not reparse it.
        return env->NewIntArray(0);
    } catch (...) {
        // Allocation failure or unavailable native implementation.
        return nullptr;
    }
}
