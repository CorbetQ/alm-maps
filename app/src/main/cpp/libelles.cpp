// Même ordre de présentation des candidats que dans l'atlas d'origine.
// Le moteur de composition reste seul propriétaire des collisions avec les objets déjà dessinés.
extern "C" {
__attribute__((import_module("env"),import_name("distance"))) double length2(double,double);
__attribute__((import_module("env"),import_name("angle"))) double direction(double,double);
__attribute__((import_module("env"),import_name("libre"))) int available(double,double,double,double,double);
}
namespace {
inline double min(double a,double b){return a<b?a:b;}
inline double max(double a,double b){return a>b?a:b;}
inline double absd(double a){return __builtin_fabs(a);}
struct Point {double x,y,d;};
Point buffer[8192];
double result[4];
double zones[2048][4];
struct Position {double x,y;int i;};
Position at(int n,double t) {
    int i=1,j=n-1;
    while(i<j){
        int m=(i+j)/2;
        if(buffer[m].d<t)i=m+1;else j=m;
    }
    const auto &a=buffer[i-1],&b=buffer[i];
    double f=(t-a.d)/(b.d-a.d);
    return {a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,i};
}
}
extern "C" Point* axe(){return buffer;}
extern "C" double* sortie(){return result;}
extern "C" double* marques(){return zones[0];}
extern "C" int couvre(int n,double x,double y,double u,double v,double l,double t){
    if(n<0||n>2048)return -1;
    double a=absd(u),b=absd(v);
    for(int i=0;i<n;++i){
        double dx=x-zones[i][0],dy=y-zones[i][1],w=zones[i][2],r=zones[i][3];
        if(absd(dx)>=w+a*l+b*t||absd(dy)>=r+b*l+a*t)continue;
        if(absd(dx*u+dy*v)<l+a*w+b*r&&absd(dy*u-dx*v)<t+b*w+a*r)return 1;
    }
    return 0;
}
extern "C" int placer(int count,double w,double h,double len,double size,double score) {
    if(count<2||count>8192||len<=0||size<=0||w>65536||h>65536)return 0;
    int n=1;
    double total=0,r=len/2;
    buffer[0].d=0;
    for(int k=1;k<count;k++){
        const auto p=buffer[k],prev=buffer[n-1];
        const double dist=length2(p.x-prev.x,p.y-prev.y);
        if(dist<.01)continue;
        total+=dist;
        buffer[n++]={p.x,p.y,total};
    }
    if(n<2||total<len)return 0;
    bool found=false;
    auto offer=[&](double t){
        const auto p=at(n,t);
        double x=p.x,y=p.y,ex=x-w/2,ey=y-h/2,cost=ex*ex+ey*ey;
        if(cost>=score||x<6||y<7||x>w-6||y>h-9)return;
        auto left=at(n,t-r),right=at(n,t+r);
        double dx=right.x-left.x,dy=right.y-left.y,L=length2(dx,dy);
        if(L<.97*len)return;
        const double u=dx/L,v=dy/L;
        double a=(absd(u)*len+absd(v)*size)/2,b=(absd(v)*len+absd(u)*size)/2;
        if(x<a+2||x+a>w-2||y<b+2||y+b>h-2)return;
        auto drift=[&](auto q){return absd((q.x-x)*v-(q.y-y)*u);};
        double turn=max(drift(left),drift(right));
        for(int k=left.i;k<right.i;k++)turn=max(turn,drift(buffer[k]));
        if(turn>size*.4)return;
        double weight=cost+turn*turn*100;
        if(weight>=score)return;
        double angle=direction(u<0?-dy:dy,absd(dx));
        if(available(x,y,angle,a,b)){
            result[0]=x;result[1]=y;result[2]=angle;result[3]=score=weight;
            found=true;
        }
    };
    double limit=length2(w,h)/2;
    for(int i=1;i<n;i++){
        auto a=buffer[i-1],b=buffer[i];
        if(max(a.x,b.x)<0||min(a.x,b.x)>w||max(a.y,b.y)<0||min(a.y,b.y)>h)continue;
        double center=a.d+((w/2-a.x)*(b.x-a.x)+(h/2-a.y)*(b.y-a.y))/(b.d-a.d);
        double l=max(r,max(a.d,center-limit)),z=min(total-r,min(b.d,center+limit));
        if(l>z)continue;
        double t=max(l,min(z,center));
        offer(t);
        for(double step=10;step*step<score&&(t-step>l||t+step<z);step+=10){
            if(t-step>l)offer(t-step);
            if(t+step<z)offer(t+step);
        }
        if(t>l)offer(l);
        if(t<z)offer(z);
    }
    return found;
}
