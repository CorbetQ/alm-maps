// Irigo. Coordonnées locales en mètres, temps en secondes, vitesses internes
// en m/s. Données en double, sans contraction des opérations de la référence.
// Les fonctions transcendantes utilisent le même arrondi que la WebView.
extern "C" {
__attribute__((import_module("math"),import_name("atan2"))) double angle(double,double);
__attribute__((import_module("math"),import_name("hypot"))) double norme(double,double);
__attribute__((import_module("math"),import_name("cos"))) double cosinus(double);
__attribute__((import_module("math"),import_name("sin"))) double sinus(double);
}

namespace {
constexpr double maxV=50./3.6;
constexpr double fenetre=1.30;
inline double min(double a,double b){return a<b?a:b;}
inline double max(double a,double b){return a>b?a:b;}
inline double carre(double a){return a*a;}
struct Sommet { double x,y,s,limite; };
struct Profil { double limite,v; };
struct Temps { double s,integrale,v; };
struct Point { double x,y; };
struct Etat { double integrale,s,v; };

template<class T> int avant(const T* voie,int n,double s){
    int lo=0,hi=n;
    while(lo<hi){
        int i=(lo+hi)/2;
        if(voie[i].s<=s)lo=i+1; else hi=i;
    }
    return lo?lo-1:0;
}
Point interpoler(const Sommet* voie,int n,double s){
    int i=avant(voie,n,s);
    if(i==n-1)--i;
    const auto& a=voie[i];
    const auto& b=voie[i+1];
    double f=(s-a.s)/max(.000001,b.s-a.s);
    return {a.x+f*(b.x-a.x),a.y+f*(b.y-a.y)};
}
double limite(Point a,Point b,Point c){
    double u=b.x-a.x,v=b.y-a.y,x=c.x-b.x,y=c.y-b.y;
    double cross=__builtin_fabs(u*y-v*x);
    if(cross<1e-6)return 50;
    double r=__builtin_sqrt((u*u+v*v)*(x*x+y*y)*(carre(x+u)+carre(y+v)))/(2*cross);
    return r<40?15:r<85?25:r<165?30:50;
}
double duree(const Profil* p,int n,double pas,double cap){
    double t=fenetre;
    for(int i=0;i<n;++i)t+=2*pas/(min(p[i].v,cap)+min(p[i+1].v,cap));
    return t;
}
Etat etat(const Temps* q,int n,double distance,double pas,double t){
    if(t<=0)return {0,0,0};
    if(t>=q[n].s)return {q[n].integrale+distance*(t-q[n].s),distance,0};
    int i=avant(q,n+1,t);
    double dt=t-q[i].s,dv=dt*(q[i+1].v-q[i].v)/(q[i+1].s-q[i].s);
    return {q[i].integrale+dt*(i*pas+dt*(q[i].v/2+dv/6)),i*pas+dt*(q[i].v+dv/2),q[i].v+dv};
}
}

extern "C" void voie(Sommet* a,int n){
    a[0].s=0;
    for(int i=1;i<n;++i)a[i].s=a[i-1].s+norme(a[i].x-a[i-1].x,a[i].y-a[i-1].y);
}
extern "C" void repere(const Sommet* voie,int n,double s,int sens,double* out){
    Point centre=interpoler(voie,n,s);
    Point a=interpoler(voie,n,s-sens*2.7),b=interpoler(voie,n,s+sens*2.7);
    out[0]=centre.x;out[1]=centre.y;out[2]=angle(b.y-a.y,b.x-a.x);
}

// Échantillonnage à 4 m maximum, corde de 24 m. Accélération et freinage
// sont propagés dans des sens opposés, avec arrêt complet aux extrémités.
extern "C" double profil(const Sommet* voie,int taille,double a,double b,int vide,Profil* p,int n){
    double distance=__builtin_fabs(b-a),pas=distance/n;
    int sens=b<a?-1:1;
    for(int i=0;i<=n;++i){
        double s=a+i*pas*sens;
        int j=avant(voie,taille,s)+1;
        if(j>=taille)j=taille-1;
        double l=limite(interpoler(voie,taille,s-12),interpoler(voie,taille,s),interpoler(voie,taille,s+12));
        p[i].limite=min(vide&&distance<250?15.:50.,min(l,voie[j].limite));
    }
    p[0].v=p[n].v=0;
    int marge=int(min(n,__builtin_ceil(10/pas)+1));
    for(int i=1;i<n;++i){
        double cap=50;
        for(int k=i<marge?0:i-marge;k<=n&&k<=i+marge;++k)cap=min(cap,p[k].limite);
        p[i].v=min(cap/3.6,__builtin_sqrt(carre(p[i-1].v)+2*pas));
    }
    for(int i=n-1;i>0;--i)p[i].v=min(p[i].v,__builtin_sqrt(carre(p[i+1].v)+2*pas*1.15));
    return duree(p,n,pas,maxV);
}
extern "C" double ajuster(const Profil* p,int n,double distance,double duration,Temps* q){
    double pas=distance/n,lo=distance/duration,hi=maxV;
    for(int i=0;i<15;++i){
        double cap=(lo+hi)/2;
        if(duree(p,n,pas,cap)>duration)lo=cap;else hi=cap;
    }
    q[0]={0,0,0};
    for(int i=0;i<n;++i){
        double v=q[i].v,u=min(p[i+1].v,hi),dt=2*pas/(v+u);
        q[i+1]={q[i].s+dt,q[i].integrale+i*pas*dt+dt*dt*(2*v+u)/6,u};
    }
    return (q[n].s+fenetre)/duration;
}
extern "C" void position(const Profil* p,const Temps* q,int n,double distance,double t,double ratio,double* out){
    double pas=distance/n;
    auto g=etat(q,n,distance,pas,t*ratio-fenetre),d=etat(q,n,distance,pas,t*ratio);
    double s=max(0,min(distance,(d.integrale-g.integrale)/fenetre));
    out[0]=s;
    out[1]=(d.s-g.s)*ratio*3.6/fenetre;
    out[2]=p[int(__builtin_floor(s/pas+.5))].limite;
    out[3]=(d.v-g.v)*ratio*ratio/fenetre;
}

// L'horaire prévu est rattrapé exclusivement dans les marges disponibles.
extern "C" void cadencer(double debut,double fin,double prevu,double suivant,double dureeMin,
                         double minimum,double retard,double* out){
    double cible=debut-fin+suivant;
    out[0]=max(minimum,min(debut-fin+prevu,cible-dureeMin));
    out[1]=max(cible,out[0]+dureeMin);
    out[2]=max(0,retard+fin-debut+out[0]-prevu);
}

// GTFS-RT. Conserver la mesure si aucune voie ne passe à 25 m. Le cap
// départage les voies parallèles, sans extrapolation de la position réelle.
extern "C" int projeter(const Sommet* voie,int n,double x,double y,double cap,int oriente,double best,double* out){
    int k=0;
    for(int i=1;i<n;++i){
        const auto& a=voie[i-1];
        double dx=voie[i].x-a.x,dy=voie[i].y-a.y,sq=dx*dx+dy*dy;
        if(!sq)continue;
        double f=max(0,min(1,((x-a.x)*dx+(y-a.y)*dy)/sq));
        double px=a.x+dx*f,py=a.y+dy*f,d2=carre(px-x)+carre(py-y);
        if(d2>625||d2>best)continue;
        double rad=angle(dy,dx),score=d2+(oriente?10*(1-cosinus(rad-cap)):0);
        if(score>=best)continue;
        k=i;best=score;
        out[0]=px;out[1]=py;out[2]=rad;out[3]=score;
    }
    return k;
}
extern "C" void articulation(const Sommet* voie,int n,int i,double x,double y,double cap,double offset,double* out){
    int step=offset<0?-1:1,j=offset<0?i-1:i;
    double left=__builtin_fabs(offset);
    while(j>=0&&j<n){
        double dx=voie[j].x-x,dy=voie[j].y-y,d=norme(dx,dy);
        if(d>0&&(d>=left||j+step<0||j+step==n)){
            out[0]=x+dx*left/d;out[1]=y+dy*left/d;out[2]=angle(step*dy,step*dx);
            return;
        }
        left-=d;x+=dx;y+=dy;j+=step;
    }
    out[0]=x+step*left*cosinus(cap);out[1]=y+step*left*sinus(cap);out[2]=cap;
}
