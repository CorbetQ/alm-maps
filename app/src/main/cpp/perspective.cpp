// Caméra piétonne. Les positions et UV sont des Float32 de la scène,
// les calculs de projection utilisent des doubles, comme le Canvas de repli.
namespace {
using U=unsigned;
using Octet=unsigned char;
constexpr unsigned capacite=4096, lot=8192;
constexpr double pres=.09;
double min(double a,double b){return a<b?a:b;}
double max(double a,double b){return a>b?a:b;}
double bornes(double x,double a,double b){return max(a,min(b,x));}
double absd(double x){return __builtin_fabs(x);}
double distance(double x,double y){
    x=absd(x);y=absd(y);
    double h=max(x,y);
    if (!h) return 0;
    double f=min(x,y)/h;
    return h*__builtin_sqrt(1+f*f);
}
Octet couleur(double x){
    // Même arrondi aux pairs que Uint8ClampedArray, NaN devient zéro.
    return !(x>0)?0:x>=255?255:Octet(__builtin_nearbyint(x));
}
struct Point {double x,y,z;};
struct Sommet {double a[8];};
struct Texture {U w,h;const Octet *p;};
Texture atlas[6];
Octet *image;
float *inverse;
U largeur,hauteur;
double focale,x0,y0,z0,co,si,cp,sp,placageX,placageY,centreX,centreY;
Point vue(double x,double y,double z){
    double d=si*x-co*y;
    return {co*x+si*y,cp*z-sp*d,d*cp+z*sp};
}
inline void echantillon(double *rgb,Texture tex,double x,double y,double poids,bool fusion){
    // Les indices de texel sont linéaires comme pour les tableaux du Canvas.
    if (!tex.p || !(x>=-1 && y>=-1 && x<=tex.w && y<=tex.h)){
        for(U c=0;c<3;c++)rgb[c]=__builtin_nan("");
        return;
    }
    int i=int(x),j=int(y),a=i+j*int(tex.w),b=a+tex.w;
    if (a<0 || U(b+1)>=tex.w*tex.h){
        for(U c=0;c<3;c++)rgb[c]=__builtin_nan("");
        return;
    }
    double u=x-i,v=y-j;
    auto p=tex.p+4*a;
    auto q=tex.p+4*b;
    for(U c=0;c<3;c++){
        double t=((1-u)*p[c]+u*p[c+4])*(1-v)+((1-u)*q[c]+u*q[c+4])*v;
        rgb[c]=fusion?rgb[c]*(1-poids)+poids*t:t;
    }
}
void triangle(const double *p,const double *q,const double *r,double tex){
    double ia=1/p[2],ib=1/q[2],ic=1/r[2];
    double X=largeur*.5,Y=hauteur*.5;
    double ax=X+focale*p[0]*ia,ay=Y-focale*p[1]*ia;
    double bx=X+focale*q[0]*ib,by=Y-focale*q[1]*ib;
    double cx=X+focale*r[0]*ic,cy=Y-focale*r[1]*ic;
    double l=max(0,__builtin_ceil(min(ax,min(bx,cx))));
    double h=max(0,__builtin_ceil(min(ay,min(by,cy))));
    double fin=min(largeur-1,__builtin_floor(max(ax,max(bx,cx))));
    double bas=min(hauteur-1,__builtin_floor(max(ay,max(by,cy))));
    if (!(l<=fin && h<=bas)) return;
    double det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if (!(absd(det)>=.01)) return;
    double du=(cy-ay)/det,dv=(ay-by)/det,eu=(ax-cx)/det,ev=(bx-ax)/det;
    int tile=tex>=7 && tex<65536?int(tex)-7:-1;
    double duv=placageX+((tile%4)*136+3.5)/2048;
    double dvv=placageY+((tile>>2)*136+3.5)/2048;
    Texture skin=tile>=0?atlas[1]:(tex>=1&&tex<=6&&tex==int(tex))?atlas[int(tex)-1]:Texture{};
    for (U y=U(h);y<=U(bas);y++){
        double u=(l-ax)*du+(y-ay)*eu,v=(l-ax)*dv+(y-ay)*ev;
        U i=y*largeur+U(l);
        for(U x=U(l);x<=U(fin);x++,i++,u+=du,v+=dv){
            if (u<-.00001 || v<-.00001 || u+v>1.00001) continue;
            double w0=(1-u-v)*ia,w1=u*ib,w2=v*ic,o=w0+w1+w2;
            if (o<inverse[i]) continue;
            auto dest=image+4*i;
            if (tex<0){
                double alpha=-tex,prior=dest[3]/255.0*(1-alpha),A=alpha+prior;
                for(U k=0;k<3;k++)dest[k]=couleur((dest[k]*prior+p[k+3]*255*alpha)/A);
                dest[3]=couleur(A*255);
                continue;
            }
            inverse[i]=float(o);
            double d=1/o,kk=bornes((d-25)/117,0,1),k=kk*kk*(2-kk);
            double rgb[]={255.,255.,255.};
            if (skin.p){
                double s=(w0*p[6]+w1*q[6]+w2*r[6])*d,t=(w0*p[7]+w1*q[7]+w2*r[7])*d;
                double u1=tile>=0?duv+(s-__builtin_floor(s))/16:tex==3?(s-.5)*3.25+.5:s;
                double v1=tile>=0?dvv+(t-__builtin_floor(t))/16:tex==3?(t-.5)*3.25+.5:t;
                double x1=bornes(u1*skin.w-.5,0,skin.w-1.0001);
                double y1=bornes(v1*skin.h-.5,0,skin.h-1.0001);
                echantillon(rgb,skin,x1,y1,1,false);
                if (tex==3){
                    double S=(s-centreX)*14.375,T=(t-centreY)*14.375;
                    double a=max(absd(S),absd(T));
                    if (a<.5){
                        double m=min(1,(.5-a)/.135);
                        echantillon(rgb,atlas[5],bornes((S+.5)*1024-.5,0,1022.999),
                                    bornes((T+.5)*1024-.5,0,1022.999),m*m*(3-2*m),true);
                    }
                    double e=max(absd(u1-.5),absd(v1-.5));
                    double f=min(1,(e-.41521739)/.08478261);
                    if (f>0)echantillon(rgb,atlas[0],s*atlas[0].w-.5,t*atlas[0].h-.5,f*f*(3-2*f),true);
                }
            }
            constexpr double brume[]={208,224,229};
            for(U c=0;c<3;c++) dest[c]=couleur(p[c+3]*rgb[c]*(1-k)+brume[c]*k);
            dest[3]=255;
        }
    }
}
void projeter(const float *a){
    Sommet points[3];
    unsigned mask=31;
    bool coupe=false;
    for(U j=0;j<3;j++){
        const float *v=a+j*9;
        auto p=vue(v[0]+x0,v[1]+y0,v[2]-z0);
        auto b=points[j].a;
        b[0]=p.x;b[1]=p.y;b[2]=p.z;
        if(p.z<pres)coupe=true;
        mask&=(p.z<pres?1:0)|(p.x*focale<-p.z*largeur/2?2:0)|(p.x*focale>p.z*largeur/2?4:0)|
              (p.y*focale<-p.z*hauteur/2?8:0)|(p.y*focale>p.z*hauteur/2?16:0);
    }
    if (mask) return;
    for(U j=0;j<3;j++)for(U m=3;m<8;m++) points[j].a[m]=a[j*9+m];
    if (!coupe){
        triangle(points[0].a,points[1].a,points[2].a,a[8]);
        return;
    }
    // Écrêtage au plan proche, puis éventail de triangles dans l'ordre initial.
    Sommet poly[4];
    unsigned n=0;
    for(U j=0;j<3;j++){
        auto p=points[j].a,q=points[(j+1)%3].a;
        if (p[2]>=pres) poly[n++]=points[j];
        if ((p[2]>=pres)!=(q[2]>=pres)){
            double t=(pres-p[2])/(q[2]-p[2]);
            for(U k=0;k<8;k++) poly[n].a[k]=p[k]+t*(q[k]-p[k]);
            ++n;
        }
    }
    for(U j=2;j<n;j++)triangle(poly[0].a,poly[j-1].a,poly[j].a,a[8]);
}
}

extern "C" {
void camera(double x,double y,double z,double c,double s,double p,double t,U w,U h,double f){
    x0=x;y0=y;z0=z;co=c;si=s;cp=p;sp=t;largeur=w;hauteur=h;focale=f;
}
int texture(U i,U w,U h,const Octet *p){
    if(i>=6 || w>4096 || h>4096)return 0;
    atlas[i]={w,h,w&&h?p:nullptr};
    return 1;
}
int debut(Octet *rgba,double px,double py,double cx,double cy){
    if(!largeur||!hauteur||largeur>8192||hauteur>8192||largeur*hauteur>2500000)return 0;
    image=rgba;inverse=reinterpret_cast<float*>(image+4*largeur*hauteur);
    placageX=px;placageY=py;centreX=cx;centreY=cy;
    __builtin_memset(rgba,0,8*largeur*hauteur);
    return 1;
}
void dessiner(const float *data,U n){
    if(n<=lot)for(U i=0;i<n;++i)projeter(data+27*i);
}

// Distance et emprise projetée des quatre coins de chaque façade. La
// quantification est identique à celle du moteur de textures historique.
unsigned facades(double *rows,U n){
    if(n>capacite)return 0;
    unsigned kept=0;
    for(U i=0;i<n;i++){
        auto a=rows+15*i;
        double dx=a[3]-a[0],dy=a[4]-a[1],len=a[12];
        double at=bornes(((x0-a[0])*dx+(y0-a[1])*dy)/(len*len),0,1);
        double d=distance(a[0]+at*dx-x0,a[1]+at*dy-y0);
        if(d>82)continue;
        Point q[4];
        int mask=31;
        for(U j=0;j<4;j++){
            auto p=vue(a[3*j]-x0,a[3*j+1]-y0,a[3*j+2]-z0);
            p.x*=focale;p.y*=focale;
            double w=p.z*largeur*.55,h=p.z*hauteur*.55;
            mask&=(p.z<pres?1:0)|(p.x>w?2:0)|(-p.x>w?4:0)|(p.y>h?8:0)|(-p.y>h?16:0);
            q[j]={p.x/max(pres,p.z),p.y/max(pres,p.z),p.z};
        }
        if(mask)continue;
        auto side=[&](U i,U j){return distance(q[i].x-q[j].x,q[i].y-q[j].y);};
        double pw=max(side(0,1),side(2,3)),ph=max(side(0,3),side(1,2));
        auto quant=[](double pixels,double metres,double cap){
            return bornes(__builtin_ceil(min(1.45*pixels,metres*112)/32)*32,64,cap);
        };
        double w=quant(pw,len,1024),h=quant(ph,max(a[8]-a[5],a[11]-a[2]),896);
        if(w<=a[13]&&h<=a[14])continue;
        auto b=rows+6*kept++;
        b[0]=i;b[1]=d;b[2]=pw;b[3]=ph;b[4]=w;b[5]=h;
    }
    return kept;
}

// Sélection stable des huit lampes les plus proches. En cas d'égalité,
// conserver l'ordre d'insertion plutôt que de réordonner toute la scène.
void lampes(const double *rows,U count,double x,double y,double sx,double sy,float *out){
    if(count>capacite)return;
    double distances[8];
    for(U i=0;i<8;i++)distances[i]=__builtin_inf();
    for(U i=0;i<24;i++)out[i]=1000;
    for(U j=0;j<count;j++){
        const auto p=rows+3*j;
        double dx=p[0]-x,dy=p[1]-y,d=dx*dx+dy*dy;
        if(d>=distances[7])continue;
        U i=7;
        while(i&&d<distances[i-1]){
            distances[i]=distances[i-1];
            for(U k=0;k<3;k++)out[i*3+k]=out[(i-1)*3+k];
            --i;
        }
        distances[i]=d;
        out[3*i]=float(p[0]-sx);out[3*i+1]=float(p[1]-sy);out[3*i+2]=float(p[2]);
    }
}
}

// Maillage de proximité. Pas divisé par deux au centre de la visite.
// Un sommet à la frontière de quatre cellules n'est échantillonné qu'une
// fois, même lorsque son altitude dépend d'un pont, d'une galerie ou d'un quai.
namespace {
constexpr U taille=273;
double coupe(U i){
    return i<=72?i:i<=200?72+(i-72)*.5:i-64;
}
}
extern "C" U grille(double *a,Octet *flags,double X,double Y,double pas,double sx,double sy,double rayon){
    __builtin_memset(flags,0,taille*taille);
    for(U i=0;i<taille;i++){
        double d=coupe(i)*pas;
        a[i]=X+d;
        a[i+taille]=Y+d;
    }
    U n=0;
    for(U j=0;j+1<taille;j++)for(U i=0;i+1<taille;i++){
        if(distance(a[i]-sx,a[j+taille]-sy)>rayon*1.14)continue;
        U k=j*taille+i;
        flags[k]=3;flags[k+1]|=1;flags[k+taille]|=1;flags[k+taille+1]|=1;
        ++n;
    }
    return n;
}
extern "C" U bande(const double *a,const Octet *flags,U j,double sx,double sy,float *out){
    if(j+1>=taille)return 0;
    U n=0;
    auto sommet=[&](U i,U k,float t){
        out[n++]=float(a[i]-sx);
        out[n++]=float(a[taille+k]-sy);
        out[n++]=float(a[2*taille+k*taille+i]);
        out[n++]=1;out[n++]=1;out[n++]=1;
        out[n++]=float(coupe(i)/208);out[n++]=float(coupe(k)/208);out[n++]=t;
    };
    for(U i=0;i+1<taille;i++)if(flags[taille*j+i]&2){
        float t=i>=72&&i<200&&j>=72&&j<200?3:1;
        sommet(i,j,t);sommet(i+1,j,t);sommet(i+1,j+1,t);
        sommet(i+1,j+1,t);sommet(i,j+1,t);sommet(i,j,t);
    }
    return n;
}
