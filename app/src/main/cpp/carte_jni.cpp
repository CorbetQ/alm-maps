#include "carte.h"
#include <jni.h>
#include <cstdlib>
#include <new>
#ifdef __ANDROID__
#include "promenade.h"
#include <android/native_window_jni.h>
static void detach(Carte* c){
    if(c->bound&&c->rue)promenade_surface(c->rue,nullptr);
    c->bound=false;
    if(c->window)ANativeWindow_release(static_cast<ANativeWindow*>(c->window));
    c->window=nullptr;
}
#endif

// Protocole borné. Ni chemin d'accès, ni shader, ni adresse mémoire fournis par JS.
#define BRIDGE(name) Java_fr_angersloire_carte_GpuAtlas_##name
extern "C" JNIEXPORT jlong JNICALL BRIDGE(create)(JNIEnv*,jobject){
    return reinterpret_cast<jlong>(new(std::nothrow) Carte);
}
extern "C" JNIEXPORT void JNICALL BRIDGE(dispose)(JNIEnv*,jobject,jlong handle){
    auto* c=reinterpret_cast<Carte*>(handle);
#ifdef __ANDROID__
    if(c)detach(c);
#endif
    delete c;
}
#ifdef __ANDROID__
// Toutes les opérations, y compris la destruction de la fenêtre, sont sérialisées.
extern "C" JNIEXPORT void JNICALL BRIDGE(window)(JNIEnv* env,jobject,jlong handle,jobject surface){
    auto* c=reinterpret_cast<Carte*>(handle);
    if(!c)return;
    detach(c);
    if(surface)c->window=ANativeWindow_fromSurface(env,surface);
}
#endif
extern "C" JNIEXPORT jbyteArray JNICALL BRIDGE(receive)(JNIEnv* env,jobject,jlong handle,jbyteArray bytes){
    auto* c=reinterpret_cast<Carte*>(handle);
    if(!c||!bytes)return nullptr;
    const int size=env->GetArrayLength(bytes);
    if(size<=16||size>1024*1024+16)return nullptr;
    uint32_t h[4];
    env->GetByteArrayRegion(bytes,0,16,reinterpret_cast<jbyte*>(h));
    if(env->ExceptionCheck())return nullptr;
    const size_t n=size-16;
    if(!h[3]&&!c->reserve(h[0],h[1],h[2]))return nullptr;
    if(!c->input||c->action!=h[0]||c->id!=h[1]||c->total!=h[2]||c->cursor!=h[3]||n>c->total-c->cursor){
        c->reset();return nullptr;
    }
    env->GetByteArrayRegion(bytes,16,n,reinterpret_cast<jbyte*>(c->input+c->cursor));
    if(env->ExceptionCheck()){c->reset();return nullptr;}
    c->cursor+=n;
    if(c->cursor<c->total)return env->NewByteArray(0);
    const auto length=c->outputSize();
    // Les plans ALV1 débutent au mot 8. La sortie CPU peut donc réutiliser
    // le bloc du transfert au lieu de créer un second tampon de 32 Mio.
    const bool inplace=c->action==7 && c->total>=32 && length && length<=c->total-32;
    jbyte ack[4];
    auto* memory=length==4?ack:inplace?reinterpret_cast<jbyte*>(c->input+32):
        length?static_cast<jbyte*>(std::malloc(length)):nullptr;
    const bool success=memory&&c->execute(memory,length);
    if(!inplace)c->reset();
    auto result=success?env->NewByteArray(length):nullptr;
    if(result)env->SetByteArrayRegion(result,0,length,memory);
    if(inplace)c->reset();else if(memory!=ack)std::free(memory);
    return result;
}
