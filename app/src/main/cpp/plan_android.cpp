// Plan autonome Android. Calcul en double précision, seuls les points déjà
// recentrés sont convertis en float pour le tracé Skia.
#include <jni.h>
#include <algorithm>
#include <cmath>

namespace {
constexpr double pi=3.14159265358979323846;
struct Point { double x,y; };
Point project(double lat,double lon){
    return {(lon+180.)/360., (1.-std::asinh(std::tan(lat*(pi/180.)))/pi)*.5};
}
void center(double* view,Point p) {
    view[0]=std::clamp(std::atan(std::sinh(pi*(1.-2.*p.y)))*(180./pi),47.306,47.664);
    view[1]=std::clamp(p.x*360.-180.,-.84,-.205);
}
float wrap(float a){
    return std::fmod(std::fmod(a+180.f,360.f)+360.f,360.f)-180.f;
}
bool readCamera(JNIEnv* env,jdoubleArray view,float density,double* v) {
    if(!view||env->GetArrayLength(view)!=4||!(density>0)||!std::isfinite(density)) return false;
    env->GetDoubleArrayRegion(view,0,4,v);
    return std::isfinite(v[0])&&std::isfinite(v[1])&&std::isfinite(v[2])&&std::isfinite(v[3]);
}
}
#define PLAN(name) Java_fr_angersloire_carte_ApplicationNative_##name

// span nul pour un simple toucher ou déplacement. Le double-tap et le pincement
// gardent le point géographique sous les doigts, même avec rotation et relief.
extern "C" JNIEXPORT jboolean JNICALL PLAN(geste)(JNIEnv* env,jobject,jdoubleArray view,
    jint width,jint height,jfloat density,jfloat tilt,jfloat x,jfloat y,jfloat nextX,jfloat nextY,
    jfloat span,jfloat nextSpan,jfloat turn,jboolean doubleTap) {
    double v[4];
    if(!readCamera(env,view,density,v)||!(tilt>0)||!std::isfinite(x)||!std::isfinite(y)||
       !std::isfinite(nextX)||!std::isfinite(nextY)||!std::isfinite(turn)||
       !std::isfinite(span)||!std::isfinite(nextSpan)) return false;
    const auto origin=project(v[0],v[1]);
    auto at=[&](double px,double py) {
        const double a=v[3]*(pi/180.),dx=px-width*.5,dy=py-height*.5;
        const double unit=512.*density*std::exp2(v[2]);
        center(v,{origin.x+(dx*std::cos(a)+dy*std::sin(a))/unit,
                  origin.y+(-dx*std::sin(a)+dy*std::cos(a))/unit/tilt});
    };
    const bool pinch=span!=0||nextSpan!=0;
    if(pinch&&std::min(span,nextSpan)<=12.f*density) return false;
    at(x,y);
    if(pinch||doubleTap) {
        const auto fixed=project(v[0],v[1]);
        if(pinch) v[3]=wrap(float(v[3])+turn);
        v[2]=std::clamp(v[2]+(doubleTap?1.:std::log2(double(nextSpan)/span)),10.3,18.55);
        at(nextX,nextY);
        const auto shifted=project(v[0],v[1]);
        center(v,{origin.x+fixed.x-shifted.x,origin.y+fixed.y-shifted.y});
    }
    env->SetDoubleArrayRegion(view,0,4,v);
    return true;
}

// L'ordre est important : cadrer un nouveau trajet, appliquer la commande
// explicite puis centrer le GPS si la localisation est à suivre.
extern "C" JNIEXPORT void JNICALL PLAN(cadrage)(JNIEnv* env,jobject,jdoubleArray view,
    jint width,jint height,jfloat density,jdoubleArray bounds,jdouble lat,jdouble lon,
    jdouble zoom,jdouble delta,jdouble heading,jdouble fixLat,jdouble fixLon,jdouble bearing){
    double v[4];
    if(!readCamera(env,view,density,v)) return;
    if(bounds&&env->GetArrayLength(bounds)==4){
        double b[4];env->GetDoubleArrayRegion(bounds,0,4,b);
        const double w=std::max(260.f,width/density-88.f),h=std::max(180.f,height/density-320.f);
        const double zx=std::log2(w/(512.*std::max(1e-8,b[2]-b[0])));
        const double zy=std::log2(h/(512.*std::max(1e-8,b[3]-b[1])));
        v[2]=std::clamp(std::min(zx,zy),10.3,17.);
        const double unit=512.*density*std::exp2(v[2]);
        center(v,{(b[0]+b[2])*.5,(b[1]+b[3])*.5+40.f*density/unit});
        v[3]=0;
    }
    if(std::isfinite(lat)&&std::isfinite(lon)&&std::isfinite(zoom)) {
        v[0]=lat; v[1]=lon; v[2]=zoom;
    }
    if(delta!=0&&std::isfinite(delta)) v[2]=std::clamp(v[2]+delta,10.3,18.55);
    if(std::isfinite(heading)) v[3]=wrap(float(heading*(180./pi)));
    if(fixLat>=47.15&&fixLat<=47.8&&fixLon>=-1.05&&fixLon<=-.09) {
        v[0]=fixLat; v[1]=fixLon; v[2]=std::max(16.6,v[2]);
        if(std::isfinite(bearing)) v[3]=-float(bearing);
    }
    env->SetDoubleArrayRegion(view,0,4,v);
}

// Une seule projection par itinéraire. Les lectures JNI par blocs n'immobilisent
// pas les tableaux de la VM Android pendant les calculs trigonométriques.
extern "C" JNIEXPORT void JNICALL PLAN(projeter)(JNIEnv* env,jobject,jdoubleArray points,
    jdoubleArray bounds) {
    if(!points||!bounds||env->GetArrayLength(bounds)!=4) return;
    const auto n=env->GetArrayLength(points);
    if(n==0||n%2) return;
    double b[4]{};
    for(jsize i=0;i<n;){
        double chunk[512];
        const auto count=std::min<jsize>(n-i,512);
        env->GetDoubleArrayRegion(points,i,count,chunk);
        for(jsize k=0;k<count;k+=2){
            const auto p=project(chunk[k],chunk[k+1]);
            if(!i&&!k){b[0]=b[2]=p.x; b[1]=b[3]=p.y;}
            b[0]=std::min(b[0],p.x); b[2]=std::max(b[2],p.x);
            b[1]=std::min(b[1],p.y); b[3]=std::max(b[3],p.y);
            chunk[k]=p.x; chunk[k+1]=p.y;
        }
        env->SetDoubleArrayRegion(points,i,count,chunk);
        i+=count;
    }
    env->SetDoubleArrayRegion(bounds,0,4,b);
}
