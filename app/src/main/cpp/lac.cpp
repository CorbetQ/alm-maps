// Un cube de référence, un enregistrement par volume. Une commande de dessin par scène.
#include <jni.h>
#include <GLES3/gl3.h>

namespace {
// Fournir un véritable attribut par sommet en position 0. Certains pilotes de
// virtualisation traitent mal un dessin où tous les attributs sont instanciés.
constexpr char vertex[] = R"GL(#version 300 es
precision highp float;
layout(location=0) in vec4 corner;
layout(location=1) in vec3 position;
layout(location=2) in vec3 extent;
layout(location=3) in vec3 tint;
layout(location=4) in float angle;
uniform vec4 view;
out mediump vec3 ink;
void main(){
  vec3 p=corner.xyz*extent;
  float c=cos(angle),s=sin(angle);
  p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
  p+=position;
  c=cos(view.x);s=sin(view.x);
  p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
  vec2 h=vec2(p.y*sin(view.y)+p.z*cos(view.y),p.y*cos(view.y)-p.z*sin(view.y));
  gl_Position=vec4(p.x*view.z,h.x*view.w,h.y*0.004,1.0);
  ink=tint*corner.w;
}
)GL";
constexpr char fragment[]=R"GL(#version 300 es
precision mediump float;
in mediump vec3 ink;
layout(location=0) out vec4 color;
void main(){color=vec4(ink,1.0);}
)GL";

GLuint compile(GLenum type,const char* src){
    const GLuint shader=glCreateShader(type);
    if(!shader)return 0;
    glShaderSource(shader,1,&src,nullptr);
    glCompileShader(shader);
    GLint ok=0;
    glGetShaderiv(shader,GL_COMPILE_STATUS,&ok);
    if(!ok){glDeleteShader(shader);return 0;}
    return shader;
}

void cube(){
    // Les deux triangles de chaque face portent la même nuance.
    constexpr int ordre[]={0,1,2,2,1,3};
    GLfloat sommets[36*4];
    int i=0;
    for(int face=0;face<6;face++){
        const float cote=(face%2)-.5f;
        for(int indice:ordre){
            const float u=indice%2-.5f,v=indice/2-.5f;
            sommets[i++]=face<2?cote:u;
            sommets[i++]=face<2?u:face<4?cote:v;
            sommets[i++]=face<4?v:cote;
            sommets[i++]=face<2?.76f:face<4?.91f:1.04f;
        }
    }
    glBufferData(GL_ARRAY_BUFFER,sizeof(sommets),sommets,GL_STATIC_DRAW);
    glVertexAttribPointer(0,4,GL_FLOAT,GL_FALSE,4*sizeof(GLfloat),nullptr);
    glVertexAttribDivisor(0,0);
    glEnableVertexAttribArray(0);
}

// À l'ouverture d'une scène seulement, vérifier sa dalle centrale. Le seuil
// accepte l'arrondi du tampon RGB565 et le tramage de la couleur du fond.
bool dalleVisible(int w,int h){
    GLubyte pixel[4]={};
    glReadPixels(w/2,h/2,1,1,GL_RGBA,GL_UNSIGNED_BYTE,pixel);
    if(glGetError()!=GL_NO_ERROR||pixel[3]<128)return false;
    const int r=pixel[0]-15,g=pixel[1]-37,b=pixel[2]-51;
    return r*r+g*g+b*b>24*24;
}
}

extern "C" JNIEXPORT jint JNICALL Java_fr_angersloire_carte_LacGL_prepare(JNIEnv*,jobject){
    const GLuint vs=compile(GL_VERTEX_SHADER,vertex);
    if(!vs)return 0;
    const GLuint fs=compile(GL_FRAGMENT_SHADER,fragment);
    if(!fs){glDeleteShader(vs);return 0;}
    const GLuint program=glCreateProgram();
    if(!program){glDeleteShader(vs);glDeleteShader(fs);return 0;}
    glAttachShader(program,vs);glAttachShader(program,fs);glLinkProgram(program);
    glDeleteShader(vs);glDeleteShader(fs);
    GLint ok=0;glGetProgramiv(program,GL_LINK_STATUS,&ok);
    if(!ok){glDeleteProgram(program);return 0;}
    glUseProgram(program);
    // Chaque GLSurfaceView possède son contexte et son propre VAO. Aucun
    // identifiant de tampon partagé entre les créations de surface.
    GLuint vao=0,buffers[2]={};
    glGenVertexArrays(1,&vao);
    glBindVertexArray(vao);
    glGenBuffers(2,buffers);
    glBindBuffer(GL_ARRAY_BUFFER,buffers[0]);
    cube();
    glBindBuffer(GL_ARRAY_BUFFER,buffers[1]);
    glBufferData(GL_ARRAY_BUFFER,10*sizeof(GLfloat),nullptr,GL_STATIC_DRAW);
    for(GLuint i=0;i<4;i++){
        glVertexAttribPointer(i+1,i==3?1:3,GL_FLOAT,GL_FALSE,10*sizeof(GLfloat),reinterpret_cast<void*>(i*3*sizeof(GLfloat)));
        glVertexAttribDivisor(i+1,1);
        glEnableVertexAttribArray(i+1);
    }
    glDisable(GL_CULL_FACE);
    glDisable(GL_BLEND);
    glEnable(GL_DEPTH_TEST);
    glDepthMask(GL_TRUE);
    glDepthFunc(GL_LESS);
    if(glGetError()!=GL_NO_ERROR){
        glDeleteVertexArrays(1,&vao);glDeleteBuffers(2,buffers);
        glUseProgram(0);glDeleteProgram(program);return 0;
    }
    return static_cast<jint>(program);
}

extern "C" JNIEXPORT jboolean JNICALL Java_fr_angersloire_carte_LacGL_draw(JNIEnv* env,jobject,jint program,jfloatArray data,jint count,jfloat yaw,jfloat pitch,jfloat magnify,jint w,jint h){
    if(program==0||w<=0||h<=0||count<=0||count>100000||!(magnify>0.f))return JNI_FALSE;
    glUseProgram(program);
    if(data){
        if(env->GetArrayLength(data)!=count*10)return JNI_FALSE;
        GLint instances=0;
        glGetVertexAttribiv(1,GL_VERTEX_ATTRIB_ARRAY_BUFFER_BINDING,&instances);
        if(!instances)return JNI_FALSE;
        glBindBuffer(GL_ARRAY_BUFFER,static_cast<GLuint>(instances));
        auto raw=env->GetFloatArrayElements(data,nullptr);
        if(!raw)return JNI_FALSE;
        glBufferData(GL_ARRAY_BUFFER,sizeof(GLfloat)*10*count,raw,GL_STATIC_DRAW);
        env->ReleaseFloatArrayElements(data,raw,JNI_ABORT);
    }
    glViewport(0,0,w,h);
    glClearColor(.058f,.145f,.20f,1);
    glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
    const float scale=magnify*float(w<h?w:h)/62.f;
    const GLint view=glGetUniformLocation(program,"view");
    if(view<0)return JNI_FALSE;
    glUniform4f(view,yaw,pitch,scale/w,scale/h);
    glDrawArraysInstanced(GL_TRIANGLES,0,36,count);
    if(glGetError()!=GL_NO_ERROR)return JNI_FALSE;
    if(data&&!dalleVisible(w,h))return JNI_FALSE;
    return JNI_TRUE;
}
