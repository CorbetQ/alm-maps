// Décisions de navigation, de suivi et de guidage. Sans dépendance à Android
// ni état global. Les effets (voix, permission GPS, Compose) restent côté OS.
#include <jni.h>
#include <algorithm>
#include <cmath>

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
