// Géométrie des couvertures partagée entre promenade et survol. Les tableaux
// utilisent l'espace déjà réservé pour les bandes d'ombre et de profondeur.
// Ni allocation, ni modification du relevé de toiture. Paramètres en mètres,
// sommets des profils en décimètres. Les normales utilisent la grille écran.
#include <stdint.h>
namespace {
inline double min(double a,double b){return a<b?a:b;}
inline double max(double a,double b){return a>b?a:b;}
inline double abs(double a){return __builtin_fabs(a);}
struct Fit {
    int kind;
    double eave,slope,rise,error;
};
// Trois doubles par échantillon et une surface par triangle. L'axe du toit
// à quatre pans est le minimum des deux distances, sans perte de précision.
// Même le maximum de 32 766 indices tient ainsi dans les 768 Kio de travail.
// Si la dernière colonne n'y tient pas, recalculer la surface sur demande.
struct Samples {
    const double* vertices;
    const uint16_t* faces;
    double* z;
    double* areas;
    int length;

    double area(int j) const {
        const int A=3*faces[j],B=3*faces[j+1],C=3*faces[j+2];
        const double* v=vertices;
        return abs((v[B]-v[A])*(v[C+1]-v[A+1])-(v[B+1]-v[A+1])*(v[C]-v[A]))*.005;
    }
    template<int axis,class Function>
    void each(Function add) const {
        for(int j=0;j<length;j+=3){
            const double ar=areas?areas[j/3]:area(j);
            if(ar<.001)continue;
            for(int k=3*j;k<3*j+9;k+=3){
                double x;
                if constexpr(axis==2)x=min(z[k],z[k+1]);
                else x=z[k+axis];
                add(x,z[k+2],ar);
            }
        }
    }
};

template<int axis>
Fit solve(const Samples& samples,double weight,double run,int kind) {
    double e=0,m=0;
    for(int pass=0;pass<2;pass++){
        double sw=0,sx=0,sy=0,sxy=0,sxx=0;
        samples.each<axis>([&](double x,double y,double ar){
            const double w=ar*(pass?min(1.,.48/(abs(y-e-m*x)+1e-8)):1.);
            sw+=w;sx+=w*x;sy+=w*y;sxx+=w*x*x;sxy+=w*x*y;
        });
        m=run?max(0.,min(min(1.45,7./run),(sw*sxy-sx*sy)/max(1e-9,sw*sxx-sx*sx))):0.;
        e=(sy-m*sx)/sw;
    }
    double loss=0;
    samples.each<axis>([&](double x,double y,double ar){loss+=ar*min(2.4,abs(y-e-m*x));});
    return {kind,e,m,m*run,loss/(weight*3.)};
}
inline bool valid(int n,int length){
    return n>=3&&n<=8192&&length>=3&&length<=32768&&length%3==0;
}
}

// Retour négatif en cas de donnée invalide, zéro si un toit irrégulier doit
// conserver les mesures d'origine. Les seuils restent ceux du profil illustré.
extern "C" int toitProfil(const double* v,const uint16_t* q,int n,int length,double* z,
                           double a,double b,double l,double r,double t,double d,
                           double ground,double height,double peak,int calibrated) {
    if(!valid(n,length))return -1;
    const double w=r-l,h=d-t,small=min(w,h),area=w*h;
    Samples samples{v,q,z,3*length+length/3<=98304?z+3*length:nullptr,length};
    double weight=0;
    for(int j=0;j<length;j+=3){
        if(q[j]>=n||q[j+1]>=n||q[j+2]>=n)return -1;
        const int A=3*q[j],B=3*q[j+1],C=3*q[j+2];
        const double ar=samples.area(j);
        if(samples.areas)samples.areas[j/3]=ar;
        if(ar<.001)continue;
        weight+=ar;
        const double x0=(v[A]+v[B]+v[C])*.015,y0=(v[A+1]+v[B+1]+v[C+1])*.015;
        const double h0=(v[A+2]+v[B+2]+v[C+2])*.015;
        for(int k=j;k<j+3;k++){
            const int off=3*q[k];
            const double x=x0+.055*v[off],y=y0+.055*v[off+1],u=a*x+b*y,s=a*y-b*x;
            const double du=max(0.,min(u-l,r-u)),dv=max(0.,min(s-t,d-s));
            z[3*k]=du;z[3*k+1]=dv;z[3*k+2]=h0+.055*v[off+2];
        }
    }
    if(!weight||weight<area*.825||weight>area*1.08)return 0;
    const Fit flat=solve<0>(samples,weight,0.,1);
    if(flat.eave<ground+.35||flat.eave>ground+height+max(8.,height*.8))return 0;
    Fit best=flat;
    if(flat.error>=.135&&area>=9&&small>=2.1){
        auto consider=[&](const Fit& f){
            if(f.rise<.70||f.slope<.10||f.eave<ground+.55||f.eave+f.rise>peak+.85)return;
            if(f.error>flat.error-.105||f.error>flat.error*.79)return;
            if(f.error+(f.kind==4?.025:0.)<best.error)best=f;
        };
        if(w<=h*1.85)consider(solve<0>(samples,weight,w*.5,2));
        if(h<=w*1.85)consider(solve<1>(samples,weight,h*.5,3));
        consider(solve<2>(samples,weight,small*.5,4));
        if(best.error>max(.78,best.rise*.26)&&area>35)return 0;
        if(calibrated&&best.error>.26)return 0;
    }
    z[0]=best.eave;z[1]=best.slope;z[2]=best.rise;z[3]=best.error;
    return best.kind;
}

// Chaque accumulation est arrondie en float32 comme dans le Float32Array
// d'origine. Ne jamais adoucir un saut de niveau ni traverser une grande face.
extern "C" int toitLisser(const double* v,const uint16_t* q,int n,int length,
                          float* heights,int calibrated) {
    if(!valid(n,length))return 0;
    float *sum=heights+n,*weight=sum+n;
    for(int i=0;i<n;++i)heights[i]=float(v[3*i+2]);
    auto join=[&](int i,int j){
        const double dh=double(heights[j])-heights[i];
        const int a=3*i,b=3*j;
        const double dx=v[a]-v[b],dy=v[a+1]-v[b+1],sq=dx*dx+dy*dy;
        if(sq>3600||abs(dh)>22.)return;
        const double w=1./(1.+sq*.0015+dh*dh*.003);
        sum[i]+=w*dh;sum[j]-=w*dh;
        weight[i]+=w;weight[j]+=w;
    };
    for(int pass=0;pass<2;++pass){
        for(int i=0;i<2*n;i++)sum[i]=0;
        for(int i=0;i<length;i+=3){
            int a=q[i],b=q[i+1],c=q[i+2];
            if(a>=n||b>=n||c>=n)return 0;
            join(a,b);join(b,c);join(c,a);
        }
        const double bound=calibrated?1.:4.5;
        for(int i=0;i<n;++i)if(weight[i]>0){
            const double h=v[3*i+2];
            heights[i]=float(max(h-bound,min(h+bound,heights[i]+sum[i]*.54/weight[i])));
        }
    }
    return 1;
}

// Normales de Gouraud sur les seuls pans mesurés. Les parois verticales
// et les triangles dégénérés ne participent pas aux sommes.
extern "C" int toitLumiere(const double* v,const uint16_t* q,int n,int length,float* sums,double s) {
    if(!valid(n,length)||!(s>0.))return 0;
    for(int i=0;i<3*n;i++)sums[i]=0;
    for(int k=0;k<length;k+=3){
        if(q[k]>=n||q[k+1]>=n||q[k+2]>=n)return 0;
        const int A=3*q[k],B=3*q[k+1],C=3*q[k+2];
        const double x=v[B]-v[A],y=v[B+1]-v[A+1],u=v[C]-v[A],h=v[C+1]-v[A+1];
        const double d=x*h-y*u;
        if(abs(d)<.00001)continue;
        const double p=(v[B+2]-v[A+2])*s/d,b=(v[C+2]-v[A+2])*s/d;
        const double gx=p*h-b*y,gy=b*x-p*u,g=gx*gx+gy*gy;
        if(g>7.5)continue;
        const double w=min(1.75,__builtin_sqrt(abs(d))/s)/__builtin_sqrt(1.+g);
        for(int j=k;j<k+3;j++){
            const int i=q[j]*3;
            sums[i]+=gx*w;sums[i+1]+=gy*w;sums[i+2]+=w;
        }
    }
    for(int i=0;i<3*n;i+=3){
        const double x=sums[i],y=sums[i+1],z=sums[i+2];
        if(z)sums[i]=float(140.+67.*(.74*x+.46*y)/__builtin_sqrt(x*x+y*y+z*z));
    }
    return 1;
}

namespace {
struct Pt { double x,y; };
struct Plane {
    double a,b,c;
    double distance(Pt p) const {return a*p.x+b*p.y+c;}
};
struct Cut {
    Pt ring[256],first[256],second[256];
    uint16_t face[256],edges[1024];
};
// Espace statique du module. Un seul appel synchrone à la fois dans chaque
// contexte JS. Les tableaux ne croissent pas en fonction du nombre de toits.
Cut cut;
}

// Découpe des pans triangulés en promenade. Les bords de deux pans communs
// reçoivent une coiffe. Les diagonales de triangulation restent intérieures.
// Les trois premiers indices donnent les nombres de coordonnées, d'indices
// de triangle et de paires de faîtage. -1 indique un repli vers la version JS.
extern "C" int toitDecouper(const double* xy,int n,int kind,double a,double b,
                             double l,double r,double t,double d,double eave,
                             double slope,double* points,uint16_t* out){
    if(n<3||n>250||kind<2||kind>4)return -1;
    double surface=0,sign=0;
    for(int i=0;i<n;++i){
        const double* A=xy+2*i;
        const double* B=A+2;
        const double* C=xy+2*((i+2)%n);
        const double x=B[0]-A[0],y=B[1]-A[1];
        const double turn=x*(C[1]-B[1])-y*(C[0]-B[0]);
        if(x*x+y*y<.01||turn*sign<0)return 0;
        if(turn)sign=turn>0?1.:-1.;
        surface+=A[0]*B[1]-A[1]*B[0];
        cut.ring[i]={a*A[0]+b*A[1],a*A[1]-b*A[0]};
    }
    if(!sign||abs(surface)<1.86*(r-l)*(d-t))return 0;
    Plane planes[4];
    int count=0;
    if(kind!=3){planes[count++]={1.,0.,-l};planes[count++]={-1.,0.,r};}
    if(kind!=2){planes[count++]={0.,1.,-t};planes[count++]={0.,-1.,d};}
    int np=0,nq=0,nr=0,edges=0;
    uint16_t* q=out+3;
    uint16_t* ridges=q+3072;
    for(int p=0;p<count;p++){
        Pt* part=cut.ring;
        int len=n;
        for(int s=0;s<count;s++){
            if(p==s)continue;
            Pt* dest=part==cut.first?cut.second:cut.first;
            int k=0;
            for(int i=0;i<len;i++){
                const Pt A=part[i],B=part[(i+1)%len];
                const double x=planes[p].distance(A)-planes[s].distance(A);
                const double y=planes[p].distance(B)-planes[s].distance(B);
                if(k>254)return -1;
                if(x<=0)dest[k++]=A;
                if(x*y<0){
                    const double u=x/(x-y);
                    dest[k++]={A.x+(B.x-A.x)*u,A.y+(B.y-A.y)*u};
                }
            }
            part=dest;len=k;
        }
        int face=0;
        for(int i=0;i<len;++i){
            const auto v=part[i];
            const double x=a*v.x-b*v.y,y=b*v.x+a*v.y;
            int j=0;
            for(;j<np;j+=3){
                double dx=x-points[j],dy=y-points[j+1];
                if(dx*dx+dy*dy<1e-10)break;
            }
            if(j==np){
                if(np>=768)return -1;
                points[np++]=x;points[np++]=y;
                points[np++]=eave+max(0.,planes[p].distance(v))*slope;
            }
            int k=0;
            while(k<face&&cut.face[k]!=j/3)k++;
            if(k==face)cut.face[face++]=uint16_t(j/3);
        }
        if(face<3)return 0;
        for(int i=1;i<face-1;i++){
            const int j=3*cut.face[0],k=3*cut.face[i],m=3*cut.face[i+1];
            if(((points[k]-points[j])*(points[m+1]-points[j+1])-
                (points[k+1]-points[j+1])*(points[m]-points[j]))*sign<.0001)return 0;
            q[nq++]=cut.face[0];q[nq++]=cut.face[i];q[nq++]=cut.face[i+1];
        }
        for(int i=0;i<face;i++){
            const int j=cut.face[i],k=cut.face[(i+1)%face];
            const uint16_t key=uint16_t(j<k?j*256+k:k*256+j);
            int test=0;
            while(test<edges&&cut.edges[test]!=key)test++;
            if(test<edges){ridges[2*nr]=j;ridges[2*nr+1]=k;nr++;}
            else cut.edges[edges++]=key;
        }
    }
    if(!nr)return 0;
    out[0]=np;out[1]=nq;out[2]=nr;
    for(int i=0;i<np;i++)points[i]*=10.;
    return 1;
}
