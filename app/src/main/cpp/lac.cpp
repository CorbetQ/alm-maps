// Un cube de référence, un enregistrement par volume. Une commande de dessin par scène.
#include <jni.h>
#include <GLES3/gl3.h>

namespace {
constexpr char vertex[] = R"GL(#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 extent;
layout(location=2) in vec3 tint;
layout(location=3) in float angle;
uniform vec4 view;
out vec3 ink;
void main(){
  const int order[6]=int[6](0,1,2,2,1,3);
  int face=gl_VertexID/6;
  int i=order[gl_VertexID%6];
  vec2 uv=vec2(float(i%2),float(i/2))-0.5;
  float side=float(face%2)-0.5;
  vec3 unit=face<2?vec3(side,uv):face<4?vec3(uv.x,side,uv.y):vec3(uv,side);
  vec3 p=unit*extent;
  float c=cos(angle),s=sin(angle);
  p.xy=mat2(c,s,-s,c)*p.xy;
  p+=position;
  c=cos(view.x);s=sin(view.x);
  p.xy=mat2(c,s,-s,c)*p.xy;
  vec2 h=vec2(p.y*sin(view.y)+p.z*cos(view.y),p.y*cos(view.y)-p.z*sin(view.y));
  gl_Position=vec4(p.x*view.z,h.x*view.w,h.y*0.004,1.0);
  ink=tint*(face<2?0.76:face<4?0.91:1.04);
}
)GL";
constexpr char fragment[]=R"GL(#version 300 es
precision mediump float;
in vec3 ink;
out vec4 color;
void main(){color=vec4(ink,1.0);}
)GL";
GLuint compile(GLenum type,const char* src){
    GLuint shader=glCreateShader(type);
    glShaderSource(shader,1,&src,nullptr);
    glCompileShader(shader);
    return shader;
}
}
extern "C" JNIEXPORT jint JNICALL Java_fr_angersloire_carte_LacGL_prepare(JNIEnv*,jobject){
    GLuint program=glCreateProgram();
    GLuint vs=compile(GL_VERTEX_SHADER,vertex),fs=compile(GL_FRAGMENT_SHADER,fragment);
    glAttachShader(program,vs);glAttachShader(program,fs);glLinkProgram(program);
    glDeleteShader(vs);glDeleteShader(fs);
    GLint ok=0;glGetProgramiv(program,GL_LINK_STATUS,&ok);
    if(!ok){glDeleteProgram(program);return 0;}
    glUseProgram(program);
    GLuint buffer;
    glGenBuffers(1,&buffer);glBindBuffer(GL_ARRAY_BUFFER,buffer);
    for(int i=0;i<4;i++){
        glVertexAttribPointer(i,i==3?1:3,GL_FLOAT,GL_FALSE,10*sizeof(float),reinterpret_cast<void*>(i*3*sizeof(float)));
        glVertexAttribDivisor(i,1);glEnableVertexAttribArray(i);
    }
    glEnable(GL_DEPTH_TEST);
    return program;
}
extern "C" JNIEXPORT void JNICALL Java_fr_angersloire_carte_LacGL_draw(JNIEnv* env,jobject,jint program,jfloatArray data,jint count,jfloat yaw,jfloat pitch,jfloat magnify,jint w,jint h){
    if(program==0||w<=0||h<=0||count<=0||count>100000)return;
    if(data){
        if(env->GetArrayLength(data)!=count*10)return;
        auto raw=env->GetFloatArrayElements(data,nullptr);
        if(!raw)return;
        glBufferData(GL_ARRAY_BUFFER,sizeof(float)*10*count,raw,GL_STATIC_DRAW);
        env->ReleaseFloatArrayElements(data,raw,JNI_ABORT);
    }
    glViewport(0,0,w,h);
    glClearColor(.058f,.145f,.20f,1);
    glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
    float scale=magnify*float(w<h?w:h)/62.f;
    glUniform4f(glGetUniformLocation(program,"view"),yaw,pitch,scale/w,scale/h);
    glDrawArraysInstanced(GL_TRIANGLES,0,36,count);
}
