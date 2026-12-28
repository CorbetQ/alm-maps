// Projection orthographique et tampon de profondeur en mémoire pour les pilotes sans instanciation fiable.
#include <jni.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>

namespace {
struct Point {float x,y,z;};
int channel(float c){return int(fminf(255.f,fmaxf(0.f,c*255.f+.5f)));}
void triangle(const Point& a,const Point& b,const Point& c,int w,int h,float* z,jint* pixels,jint color){
    const float dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-dy*ex;
    if(fabsf(det)<1e-5f)return;
    const int left=int(fmaxf(0,fminf(a.x,fminf(b.x,c.x)))),right=int(fminf(w-1,fmaxf(a.x,fmaxf(b.x,c.x))));
    const int top=int(fmaxf(0,fminf(a.y,fminf(b.y,c.y)))),bottom=int(fminf(h-1,fmaxf(a.y,fmaxf(b.y,c.y))));
    const float inv=1.f/det;
    for(int y=top;y<=bottom;++y){
        for(int x=left;x<=right;++x){
            const float px=x+.5f-a.x,py=y+.5f-a.y;
            const float u=(px*ey-py*ex)*inv,v=(py*dx-px*dy)*inv;
            if(u<-.00001f||v<-.00001f||u+v>1.00001f)continue;
            const float d=a.z+(b.z-a.z)*u+(c.z-a.z)*v;
            const int i=y*w+x;
            if(d<z[i]){z[i]=d;pixels[i]=color;}
        }
    }
}
}
extern "C" bool renderScene(const float* vertices,int count,float yaw,float pitch,float zoom,int w,int h,jint* pixels){
    if(w<1||h<1||w>2048||h>2048||count<1||count>100000)return false;
    float* depth=static_cast<float*>(malloc(sizeof(float)*w*h));
    if(!depth)return false;
    for(int i=0;i<w*h;++i){depth[i]=1e6f;pixels[i]=static_cast<jint>(0xff0f2533);}
    const float ca=cosf(yaw),sa=sinf(yaw),ct=cosf(pitch),st=sinf(pitch);
    const float scale=zoom*fminf(w,h)/124.f;
    constexpr int faces[][4]={{0,2,4,6},{1,3,5,7},{0,1,4,5},{2,3,6,7},{0,1,2,3},{4,5,6,7}};
    for(int i=0;i<count;++i){
        const float* p=vertices+i*10;
        const float cs=cosf(p[9]),sn=sinf(p[9]);
        Point points[8];
        for(int k=0;k<8;++k){
            const float x=p[3]*(k&1?.5f:-.5f),y=p[4]*(k&2?.5f:-.5f),z=p[2]+p[5]*(k&4?.5f:-.5f);
            const float u=x*cs-y*sn+p[0],v=x*sn+y*cs+p[1],forward=u*sa+v*ca;
            points[k]={w*.5f+(u*ca-v*sa)*scale,h*.5f-(forward*st+z*ct)*scale,forward*ct-z*st};
        }
        for(int k=0;k<6;++k){
            const float l=k<2?.76f:k<4?.91f:1.04f;
            const jint color=static_cast<jint>(0xff000000|(channel(p[6]*l)<<16)|(channel(p[7]*l)<<8)|channel(p[8]*l));
            const int* f=faces[k];
            triangle(points[f[0]],points[f[1]],points[f[2]],w,h,depth,pixels,color);
            triangle(points[f[2]],points[f[1]],points[f[3]],w,h,depth,pixels,color);
        }
    }
    free(depth);
    return true;
}
extern "C" JNIEXPORT jboolean JNICALL Java_fr_angersloire_carte_LacGL_compatible(JNIEnv* e,jobject,jfloatArray data,jfloat yaw,jfloat pitch,jfloat zoom,jint w,jint h,jintArray out){
    if(w<1||h<1||w>2048||h>2048||w*h!=e->GetArrayLength(out))return JNI_FALSE;
    const int count=e->GetArrayLength(data)/10;
    auto input=e->GetFloatArrayElements(data,nullptr);
    if(!input)return JNI_FALSE;
    auto image=e->GetIntArrayElements(out,nullptr);
    const bool ok=image&&renderScene(input,count,yaw,pitch,zoom,w,h,image);
    if(image)e->ReleaseIntArrayElements(out,image,0);
    e->ReleaseFloatArrayElements(data,input,JNI_ABORT);
    return ok?JNI_TRUE:JNI_FALSE;
}
