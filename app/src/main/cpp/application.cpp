// Décisions de navigation, de suivi et de guidage. Sans dépendance à Android
// ni état global. Les effets (voix, permission GPS, Compose) restent côté OS.
#include <jni.h>
#include <algorithm>
#include <cmath>
#include <string_view>

namespace {
enum Page { MAP, EXPLORE, ROUTE, SAVED, SETTINGS, FIND, PLACE, STEPS, LAYERS, DATA,
    REPORTS, TRAMWAY, BUILDINGS, HYDRO, ANJOU, AGENDA, EPOQUES, INTERIEUR, PACKS };
enum Action { TRACK = -1, WALK = -2, CLASSIC = -3, PICK = -4, STOP = -5, CLEAR = -6, PIN = -7, NONE = -8 };
enum Position { REJECT, OUTSIDE, ACCEPT, START };
enum Guidance { KEEP, ARRIVAL, REPLAN, SAY, SAY_NEAR };
int back(int page, int detail, int search, int tram, int hydro, int flags) {
    switch (page) {
        case PLACE: return detail;
        case ANJOU: case AGENDA: case EPOQUES: case INTERIEUR: case BUILDINGS: return EXPLORE;
        case PACKS: case DATA: case REPORTS: return SETTINGS;
        case FIND: return search;
        case TRAMWAY: return tram;
        case HYDRO: return hydro;
        case MAP:
            for (int action=TRACK;action>=PIN;--action)
                if (flags & (1<<(-action-1))) return action;
            return NONE;
        default: return MAP;
    }
}
}
#define APP(name) Java_fr_angersloire_carte_ApplicationNative_##name
extern "C" JNIEXPORT jint JNICALL APP(retour)(JNIEnv*,jobject,jint page,jint detail,
    jint search,jint tram,jint hydro,jint flags) {
    return back(page,detail,search,tram,hydro,flags);
}
extern "C" JNIEXPORT jint JNICALL APP(position)(JNIEnv*,jobject,jlong now,jlong time,
    jdouble lat,jdouble lon,jdouble accuracy,jlong previous,jdouble priorAccuracy,jboolean waiting) {
    if (!std::isfinite(lat)||!std::isfinite(lon)||!std::isfinite(accuracy)||
        time<0||now<0||time>now+1000||now-time>20000||accuracy<=0||accuracy>2000)
        return REJECT;
    if (previous>=0 && (time<=previous ||
        (time-previous<7000 && accuracy>std::max(25.,priorAccuracy*2)))) return REJECT;
    if (lat<47.15||lat>47.8||lon< -1.05||lon> -.09) return OUTSIDE;
    return waiting && accuracy<=40 ? START : ACCEPT;
}
extern "C" JNIEXPORT jint JNICALL APP(guidage)(JNIEnv*,jobject,jdouble accuracy,jdouble remaining,
    jdouble gap,jdouble next,jboolean car,jboolean recalc,jboolean pending,jlong delay,jboolean speech) {
    if (!(accuracy>0 && accuracy<=40) || !std::isfinite(gap) || gap<0) return KEEP;
    if (remaining<15 && gap<17 && accuracy<25) return ARRIVAL;
    if (!pending && recalc && delay>18000) return REPLAN;
    if (!speech || gap>=35) return KEEP;
    return next<(car?100.:32.) ? SAY_NEAR : SAY;
}
extern "C" JNIEXPORT jint JNICALL APP(reception)(JNIEnv*,jobject,jlong age,jdouble accuracy,
    jdouble gap,jboolean guiding,jboolean transit) {
    // Champs indépendants. Une position ancienne peut rester affichée, sans
    // être retenue pour le départ d'un nouveau guidage.
    if (!(accuracy>0)) return 0;
    int mask=(age>=-1000 && age<=15000 && accuracy<=40)?1:0;
    if (guiding && !transit && accuracy<30 && gap>=0 && gap<=std::clamp(accuracy,6.,17.)) mask|=2;
    return mask;
}

// Les cinq premiers champs (5 bits chacun) sont des pages. Restaurer un écran
// via RETOUR ne doit jamais réécrire sa provenance (ex. fiche -> recherche).
namespace {
enum Intent { OUVRIR, RETOUR, RECHERCHE, POINTER, ETAPE, MARQUER, PROMENADE, ATLAS, TRAJET,
              SUIVRE, RUE, COMPLET, RECHARGER };
enum Field { CURRENT=0, DETAIL_FROM=5, FIND_FROM=10, TRAM_FROM=15, WATER_FROM=20,
             TARGET=25, PICKING=27, FOLLOW=29, STREET=30, FULL=31 };
struct State {
    jlong bits;
    int get(Field f) const {
        return int((bits >> f) & (f<TARGET?31:f<FOLLOW?3:1));
    }
    void set(Field f,int value){
        bits ^= jlong(get(f)^value) << f;
    }
    void open(int page) {
        const int from=get(CURRENT);
        if(page==from || page<MAP || page>PACKS) return;
        switch(page) {
            case PLACE: set(DETAIL_FROM,from); break;
            case FIND: set(FIND_FROM,from); break;
            case TRAMWAY: set(TRAM_FROM,from); break;
            case HYDRO: set(WATER_FROM,from); break;
        }
        set(CURRENT,page);
    }
};
}
extern "C" JNIEXPORT jlong JNICALL APP(transition)(JNIEnv*,jobject,jlong bits,jint event,jint arg) {
    State s{bits};
    switch(event) {
        case OUVRIR: s.open(arg); break;
        case RETOUR:
            if(arg>=MAP && arg<=PACKS) s.set(CURRENT,arg);
            else if(arg==PICK || arg==CLEAR) {
                if(arg==PICK) s.set(PICKING,0);
                s.set(CURRENT,ROUTE);
            } else if(arg==CLASSIC) s.set(FULL,0);
            break;
        case RECHERCHE:
            if(arg>=0 && arg<=2){s.set(TARGET,arg); s.open(FIND);}
            break;
        case POINTER: s.set(PICKING,1+s.get(TARGET)); s.set(FOLLOW,0); s.open(MAP); break;
        case ETAPE: s.set(PICKING,0); s.open(ROUTE); break;
        case ATLAS: s.set(FULL,1); [[fallthrough]];
        case MARQUER: case PROMENADE: s.open(MAP); s.set(FOLLOW,0); break;
        case TRAJET: s.open(MAP); [[fallthrough]];
        case SUIVRE: s.set(FOLLOW,arg!=0); break;
        case RUE: s.set(STREET,arg!=0); break;
        case COMPLET: s.set(FULL,arg!=0); break;
        case RECHARGER: s.set(STREET,0); s.set(FULL,0); break;
    }
    return s.bits;
}
extern "C" JNIEXPORT jint JNICALL APP(action)(JNIEnv*,jobject,jlong bits,jboolean tracking,
    jboolean guiding,jboolean journey,jboolean pin) {
    State s{bits};
    int flags=tracking | (s.get(STREET)<<1) | (s.get(FULL)<<2) | ((s.get(PICKING)!=0)<<3)
              | (guiding<<4) | (journey<<5) | (pin<<6);
    return back(s.get(CURRENT),s.get(DETAIL_FROM),s.get(FIND_FROM),s.get(TRAM_FROM),s.get(WATER_FROM),flags);
}
extern "C" JNIEXPORT jint JNICALL APP(panneaux)(JNIEnv*,jobject,jlong bits,jboolean basic,
    jboolean ready,jboolean focus,jboolean journey,jboolean pin,jboolean tracking) {
    State s{bits};
    const int page=s.get(CURRENT);
    const bool main=page==MAP, normal=!s.get(STREET)&&!s.get(FULL);
    int flags=0;
    if(s.get(FULL)&&!s.get(STREET)&&!basic) flags|=1;
    if(main&&(basic||normal)) flags|=2;
    if(main&&normal&&journey) flags|=4;
    if(normal&&!focus&&page<=SAVED&&(!main||(!journey&&!s.get(PICKING)))) {
        flags|=8;
        if(main&&ready&&!pin&&!tracking) flags|=16;
    }
    return flags;
}
extern "C" JNIEXPORT jint JNICALL APP(disposition)(JNIEnv*,jobject,jfloat width,jfloat height,
    jint screenHeight,jfloat font,jint cityLength) {
    const bool low=screenHeight<480;
    const float ratio=width/font;
    int mask=low?1:0;
    if(ratio<245) mask|=low?4:2;
    else if(!low) mask|=8;
    if(height<365&&width>=525) mask|=16;
    if(low||ratio<263) mask|=32;
    else if(cityLength>12||(ratio<332&&cityLength>7)) mask|=64;
    if(!low&&ratio>=411&&((mask&64)||cityLength<=9)) mask|=128;
    return mask;
}
extern "C" JNIEXPORT jint JNICALL APP(toucher)(JNIEnv*,jobject,jlong bits,jboolean guiding,
    jboolean journey,jdouble lat,jdouble lon) {
    State s{bits};
    if(guiding||journey||s.get(FULL)||!(lat>=47.15&&lat<=47.8&&lon>=-1.05&&lon<=-.09)) return 0;
    return s.get(PICKING)?1:2;
}
extern "C" JNIEXPORT jint JNICALL APP(commande)(JNIEnv* env,jobject,jstring op,jboolean tracking,
    jboolean following) {
    if(!op) return 0;
    const char* text=env->GetStringUTFChars(op,nullptr);
    if(!text) return 0;
    const std::string_view command{text};
    int mask=0;
    if(tracking&&(command=="view"||command=="walk"||command=="classic"||command=="route"||
                  (command=="gps"&&following))) mask|=1;
    if(command=="north"||command=="turn") mask|=2;
    env->ReleaseStringUTFChars(op,text);
    return mask;
}
extern "C" JNIEXPORT jdouble JNICALL APP(rotation)(JNIEnv*,jobject,jdouble angle,jdouble delta) {
    return std::atan2(std::sin(angle+delta),std::cos(angle+delta));
}
extern "C" JNIEXPORT jdouble JNICALL APP(zoom)(JNIEnv*,jobject,jdouble factor,jboolean absolute) {
    return absolute?std::clamp(std::log2(factor*27088000./512.),10.3,18.55):std::log2(factor);
}
extern "C" JNIEXPORT jint JNICALL APP(problemeTrajet)(JNIEnv*,jobject,jboolean failed,
    jboolean transit,jboolean restricted,jboolean closures){
    return failed?1:transit?2:(restricted||closures)?3:4;
}
