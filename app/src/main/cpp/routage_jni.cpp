#include "routage.h"
#include <jni.h>
#include <vector>

// Pas de GetPrimitiveArrayCritical pendant la recherche. Les tampons directs
// sont détenus par la JVM et leur durée de vie est bornée à celle de Routes.
extern "C" JNIEXPORT jintArray JNICALL
Java_fr_angersloire_carte_RoutageNatif_chercher(
        JNIEnv* env,jobject,jobject graph,jobject scratch,jint mode,jint style,jint options,
        jint start,jint end,jdouble pace,jdouble from,jdouble to,jdouble x,jdouble y,
        jbooleanArray closed) {
    if(!graph||!scratch||env->IsSameObject(graph,scratch))return nullptr;
    try {
        std::vector<jboolean> mask;
        if(closed){
            jsize n=env->GetArrayLength(closed);
            if(n<=0||n>1000000)return nullptr;
            mask.resize(n);
            env->GetBooleanArrayRegion(closed,0,n,mask.data());
            if(env->ExceptionCheck())return nullptr;
        }
        auto result=alc::routes::find(env->GetDirectBufferAddress(graph),env->GetDirectBufferCapacity(graph),
            env->GetDirectBufferAddress(scratch),env->GetDirectBufferCapacity(scratch),
            {mode,style,options,start,end,pace,from,to,x,y},closed?mask.data():nullptr,mask.size());
        auto out=env->NewIntArray(static_cast<jsize>(result.size()));
        if(out&&!result.empty())env->SetIntArrayRegion(out,0,static_cast<jsize>(result.size()),result.data());
        return out;
    } catch(...) {return nullptr;}
}

extern "C" JNIEXPORT jdoubleArray JNICALL
Java_fr_angersloire_carte_GuidageNatif_projeter(
        JNIEnv* env,jobject,jobject path,jdouble lat,jdouble lon,jdouble scale,
        jdouble previous,jdouble permitted) {
    if(!path)return nullptr;
    try {
        auto r=alc::routes::project(env->GetDirectBufferAddress(path),env->GetDirectBufferCapacity(path),
                                    lat,lon,scale,previous,permitted);
        jdouble values[]={double(r.segment),r.latitude,r.longitude,r.along};
        auto out=env->NewDoubleArray(4);
        if(out)env->SetDoubleArrayRegion(out,0,4,values);
        return out;
    } catch(...) {return nullptr;}
}
