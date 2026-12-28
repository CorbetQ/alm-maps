// Raccords quadratiques en coordonnées métriques. Les valeurs sont des
// doubles du début à la fin, avant la conversion interne de Path2D.
namespace {
constexpr unsigned limite=8192;
struct Point { double x,y; };
struct Courbe { double x,y,u,v; };
Point points[limite];
Courbe courbes[limite];
unsigned char bits[limite];
double mini(double a,double b) { return a<b?a:b; }
double norme(double x,double y) {
    // Même réduction que Math.hypot à deux arguments dans Chromium.
    x=__builtin_fabs(x); y=__builtin_fabs(y);
    double h=x>y?x:y;
    if (!h) return 0;
    double f=mini(x,y)/h;
    return h*__builtin_sqrt(1+f*f);
}
struct Cellule {
    double x,y,u,v;
    bool joint(Point a,Point b) const {
        return (a.x==b.x && (b.x==x || b.x==u)) || (a.y==b.y && (b.y==y || b.y==v));
    }
};
}
extern "C" {
Point *entree() {return points;}
Courbe *sortie() {return courbes;}
unsigned char *drapeaux() {return bits;}

// Le même contour sert au remplissage, au masque de peinture et au bord.
// 1 = changement de sous-chemin à la limite de cellule. 2 = courbe.
int contour(unsigned n,int raccord,double x,double y,double u,double v) {
    if (n<3 || n>limite) return 0;
    Cellule cellule{x,y,u,v};
    Point a=points[n-1],b=points[0];
    bool coupe=cellule.joint(a,b);
    double dx=a.x-b.x,dy=a.y-b.y,l=norme(dx,dy);
    for (unsigned i=0;i<n;++i) {
        Point c=points[i+1<n?i+1:0];
        bool suivante=cellule.joint(b,c);
        double ex=c.x-b.x,ey=c.y-b.y,h=norme(ex,ey),d=0;
        if (!raccord && !coupe && !suivante && l>.05 && h>.05) {
            double co=(dx*ex+dy*ey)/(l*h);
            if (co<=.65 && co>-.99998)
                d=mini(mini(.43*l,.43*h),mini(2.4,.2*__builtin_sqrt(8/(1+co))));
        }
        bits[i]=(coupe?1:0)|(d?2:0);
        if (d) courbes[i]={b.x+dx*d/l,b.y+dy*d/l,b.x+ex*d/h,b.y+ey*d/h};
        else courbes[i]={b.x,b.y,0,0};
        b=c;dx=-ex;dy=-ey;l=h;coupe=suivante;
    }
    return 1;
}

// Points d'entrée bloqués aux carrefours. Les extrémités restent droites.
int axe(unsigned n,int rond) {
    if (n<3 || n>limite) return 0;
    Point b=points[1];
    double dx=b.x-points[0].x,dy=b.y-points[0].y,l=norme(dx,dy);
    for (unsigned i=1;i+1<n;++i) {
        Point c=points[i+1];
        double ex=c.x-b.x,ey=c.y-b.y,h=norme(ex,ey);
        bool courbe=false;
        if (!bits[i] && l>=.16 && h>=.16) {
            double co=(dx*ex+dy*ey)/(l*h);
            if (co>=.02 && co<=.99998) {
                double d=mini(mini(.46*l,.46*h),mini(4,(rond?.53:.29)/__builtin_sqrt((1-co)*.5)));
                courbes[i]={b.x-d*dx/l,b.y-d*dy/l,b.x+d*ex/h,b.y+d*ey/h};
                courbe=true;
            }
        }
        bits[i]=courbe?2:0;
        b=c;dx=ex;dy=ey;l=h;
    }
    bits[n-1]=0;
    return 1;
}
}
