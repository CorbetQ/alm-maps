// Caméra du plan et du survol. Cinq doubles en sortie, indépendants du
// tampon MVT. Les fonctions transcendantes sont celles de la vue WebAssembly.
extern "C" {
#define MATH(name) __attribute__((import_module("math"),import_name(#name)))
MATH(sin) double sinus(double);
MATH(cos) double cosinus(double);
MATH(atan2) double angle2(double,double);
MATH(pow) double puissance(double,double);
}
namespace {
struct Point { double x, y; };
struct Vue {double x,y,echelle,angle,pente;};
Vue resultat;
double borner(double x,double a,double b){return x<a?a:x>b?b:x;}
double normaliser(double x){return angle2(sinus(x),cosinus(x));}
Point local(double dx,double dy,double ca,double sa,double cp,double s){
    dx/=s;dy=dy/cp/s;
    return {dx*ca+dy*sa,-dx*sa+dy*ca};
}
}
extern "C" const Vue* mouvement(int op, double x,double y,double s,double a,double p,
    double minimum,double u,double v,double U,double V,double rapport,double rotation){
    if(!(s>0 && minimum>0 && minimum<=36 && p>=0 && p<=1.2 && rapport>0))return nullptr;
    const double cp=cosinus(p);
    if(op==2){
        resultat={x,y,s,a+(U-u)*.008,borner(p+(v-V)*.005,0.,1.14)};
    }else if(op==1){
        const auto d=local(u-U,v-V,cosinus(a),sinus(a),cp,s);
        resultat={x+d.x,y+d.y,s,a,p};
    }else if(op==0){
        const auto avant=local(u,v,cosinus(a),sinus(a),cp,s);
        const double nouvelle=borner(s*rapport,minimum,36.);
        const double cap=rotation==0?a:normaliser(a+rotation);
        const auto apres=local(U,V,cosinus(cap),sinus(cap),cp,nouvelle);
        resultat={x+(avant.x-apres.x),y+(avant.y-apres.y),nouvelle,cap,p};
    }else return nullptr;
    return &resultat;
}
extern "C" const Vue* transition(double x,double y,double s,double a,double p,
   double tx,double ty,double zoom,double cap,double pente,double bas,double f,int loin){
    if(!(f>=0&&f<=1&&zoom>0&&s>0&&bas>0))return nullptr;
    // Un dernier échantillon exact empêche un résidu de pente en mode plan.
    if(f==1){resultat={tx,ty,zoom,cap,pente};return &resultat;}
    const double t=f*f*(3-2*f);
    const double z=loin?(t<.5?s*puissance(bas/s,t*2):bas*puissance(zoom/bas,t*2-1)):
                        s*puissance(zoom/s,t);
    resultat={x+(tx-x)*t,y+(ty-y)*t,z,a+normaliser(cap-a)*t,p+(pente-p)*t};
    return &resultat;
}
