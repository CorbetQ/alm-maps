// Projection des maillages du bâti dans la grille horizontale du survol.
// Les fragments sont émis dans l'ordre des faces. Le test d'occlusion reste
// sur le tampon de la scène, partagé avec les constructions sans maillage.
#include <stdint.h>
extern "C" int toitLumiere(const double*,const uint16_t*,int,int,float*,double);

namespace {
inline double min(double a,double b){return a<b?a:b;}
inline double max(double a,double b){return a>b?a:b;}
inline double lo(double a,double b,double c){return min(a,min(b,c));}
inline double hi(double a,double b,double c){return max(a,max(b,c));}
inline double clamp(double a,double l,double h){return max(l,min(a,h));}
constexpr int capacity=57344;
// Chaque instance de worker exécute ses tranches sans céder la main. Le
// curseur désigne le premier fragment NON émis, y compris au milieu d'une
// ligne. Conserver les deux interpolants évite de changer leurs arrondis.
struct Cursor { int face,y,x; double u,v; };
Cursor meshCursor,ringCursor;
}

// 96 Kio de normales, 448 Kio d'altitudes en doubles et 224 Kio de
// positions sur 24 bits avec 8 bits d'éclairage. capacity+1 demande une
// nouvelle tranche. Une valeur négative demande le repli sans écriture.
extern "C" int rasterBati(double* v,const uint16_t* q,int n,int length,float* light,
                          double* heights,uint32_t* pixels,int mode,double sca,
                          double ssa,double sx,double sy,double shift,double extra,
                          double scale,int width,int rows,double cut,int resume) {
    if(n<3||n>8192||length<3||length>32768||length%3||
       width<1||rows<1||width>16777216/rows||!(scale>0.&&scale<=1000000.))return -1;
    if(resume&&((meshCursor.face%3)||meshCursor.face<0||meshCursor.face>=length||
                meshCursor.y<0||meshCursor.y>=rows||meshCursor.x<0||meshCursor.x>=width))return -1;
    if(!resume)for(int i=0;i<3*n;i+=3){
        const double x=v[i],y=v[i+1],h=mode&1?double(light[i/3]):v[i+2];
        // Même arrondi intermédiaire que le Float32Array de la vue JS.
        v[i]=float((x*sca-y*ssa)*.1+sx);
        v[i+1]=float((x*ssa+y*sca)*.1+sy);
        v[i+2]=float(h*.1+shift+extra);
        if(!__builtin_isfinite(v[i])||!__builtin_isfinite(v[i+1])||!__builtin_isfinite(v[i+2]))return -1;
    }
    const bool smooth=mode&2;
    if(!resume&&smooth&&!toitLumiere(v,q,n,length,light,scale))return -1;
    int count=0;
    uint32_t budget=1u<<23;
    bool more=false;
    const Cursor firstPoint=meshCursor;
    for(int m=resume?firstPoint.face:0;m<length;m+=3){
        const int i=3*q[m],j=3*q[m+1],k=3*q[m+2];
        if(i>=3*n||j>=3*n||k>=3*n)return -1;
        const double x1=v[i],y1=v[i+1],h1=v[i+2],x2=v[j],y2=v[j+1],h2=v[j+2];
        const double x3=v[k],y3=v[k+1],h3=v[k+2];
        if(cut&&lo(y1,y2,y3)>cut)continue;
        const double ax=x2-x1,ay=y2-y1,bx=x3-x1,by=y3-y1,det=ax*by-bx*ay;
        if(__builtin_fabs(det)<.00001)continue;
        const double l=max(0.,__builtin_ceil(lo(x1,x2,x3)));
        const double r=min(width-1.,__builtin_floor(hi(x1,x2,x3)));
        const double t=max(0.,__builtin_ceil(lo(y1,y2,y3)));
        const double b=min(rows-1.,__builtin_floor(hi(y1,y2,y3)));
        if(l>r||t>b)continue;
        const uint32_t area=uint32_t(int(r)-int(l)+1)*uint32_t(int(b)-int(t)+1);
        // À la première saturation, valider encore les indices et le budget
        // des faces restantes avant d'autoriser la première écriture JS.
        if(!resume){
            if(area>budget)return -1;
            budget-=area;
            if(more)continue;
        }
        const double du=by/det,dv=-ay/det,hu=h2-h1,hv=h3-h1;
        const double hx=(du*hu+dv*hv)*scale,hy=(ax*hv-bx*hu)/det*scale;
        const double lum=hx*hx+hy*hy>14.&&hi(h1,h2,h3)-lo(h1,h2,h3)>2.7
            ?254.:clamp(140.+67.*(.74*hx+.46*hy)/__builtin_sqrt(1.+hx*hx+hy*hy),75.,201.);
        auto mix=[&](int h){
            double val=light[h]-lum;
            return light[h+2]?lum+val*(.95-.68*clamp((__builtin_fabs(val)-22.)/35.,0.,1.)):lum;
        };
        const bool gouraud=smooth&&lum!=254.;
        const double first=gouraud?mix(i):lum;
        const double uLight=gouraud?mix(j)-first:0.,vLight=gouraud?mix(k)-first:0.;
        const bool same=resume&&m==firstPoint.face;
        for(int y=same?firstPoint.y:int(t);y<=int(b)&&!more;++y){
            double u=((l-x1)*by-(y-y1)*bx)/det,w=((y-y1)*ax-(l-x1)*ay)/det;
            int start=int(l);
            if(same&&y==firstPoint.y){start=firstPoint.x;u=firstPoint.u;w=firstPoint.v;}
            for(int x=start,o=y*width+x;x<=int(r);++x,++o,u+=du,w+=dv){
                if(u<-.00001||w<-.00001||u+w>1.00001)continue;
                if(count==capacity){
                    meshCursor={m,y,x,u,w};
                    if(resume)return capacity+1;
                    more=true;
                    break;
                }
                // Ne pas anticiper l'arrondi float32 avant z > Z[o].
                heights[count]=h1+u*hu+w*hv;
                double color=first+u*uLight+w*vLight;
                if(!(color>=0.&&color<256.))return -1;
                pixels[count]=uint32_t(o)|(uint32_t(color)<<24);
                ++count;
            }
        }
    }
    return more?capacity+1:count;
}

namespace {
struct Surface {
    const int16_t* data;
    int width,height;
    double x,y,step;
    bool valid() const {
        return data && width>=2 && height>=2 && width<=81920/height &&
               step>0. && __builtin_isfinite(step);
    }
    // Quatre mesures de la même dalle. Un seul retour manquant interdit
    // l'interpolation, notamment à la lisière d'une surface mesurée.
    double sample(double X,double Y) const {
        const double u=(X-x)/step,v=(Y-y)/step;
        if(!(u>=0.&&v>=0.&&u<width-1&&v<height-1))return __builtin_nan("");
        const int i=int(u),j=int(v),k=j*width+i;
        const double a=u-i,b=v-j;
        const auto top=data+k,bottom=top+width;
        if(top[0]<0||top[1]<0||bottom[0]<0||bottom[1]<0)return __builtin_nan("");
        return .1*((top[0]*(1.-a)+top[1]*a)*(1.-b)+(bottom[0]*(1.-a)+bottom[1]*a)*b);
    }
};
}
extern "C" double sondeMns(const int16_t* data,int w,int h,double x,double y,double step,
                           double X,double Y){
    const Surface g{data,w,h,x,y,step};
    return g.valid()?g.sample(X,Y):__builtin_nan("");
}

// Remplissage pair/impair avec ou sans échantillonnage de surface.
// L'ordre des intersections préserve les cours et les anneaux disjoints.
// Les pentes sont évaluées en coordonnées du terrain et non de la caméra.
extern "C" int rasterEmprise(const double* xy,const uint16_t* ends,int rings,
                             double* edges,double* heights,uint32_t* pixels,
                             int width,int rows,double sca,double ssa,double sx,double sy,
                             double ca,double sa,double da,double db,double eaves,int kind,
                             double a,double b,double l,double r,double t,double d,
                             double slope,double cap,int resume,const int16_t* data,
                             int gw,int gh,double gx,double gy,double step,
                             double ground,double height,double shift){
    const Surface grid{data,gw,gh,gx,gy,step};
    if(data&&!grid.valid())return -1;
    const double low=ground+max(1.,height*.42),high=ground+height+min(43.,max(7.,height*1.42));
    // 2 048 côtés × 4 doubles et 2 048 intersections au maximum. La case
    // suivante conserve la hauteur de pointe entre deux tranches.
    double& peak=edges[10240];
    if(!resume)peak=-1.;
    if(rings<1||rings>256||width<1||rows<1||width>16777216/rows)return -1;
    if(!(__builtin_fabs(ca)<=1.00001&&__builtin_fabs(sa)<=1.00001&&
         __builtin_fabs(a)<=1.00001&&__builtin_fabs(b)<=1.00001))return -1;
    int start=0,ne=0;
    double top=rows,bottom=0.;
    for(int ring=0;ring<rings;++ring){
        const int stop=ends[ring];
        if(stop<start||stop>2048)return -1;
        for(int i=start+1;i<stop;i++){
            const double x=xy[2*i-2],y=xy[2*i-1],ox=xy[2*i]-x,oy=xy[2*i+1]-y;
            const double X=x*sca-y*ssa+sx,Y=y*sca+x*ssa+sy;
            const double dx=ox*sca-oy*ssa,dy=oy*sca+ox*ssa;
            if(!(__builtin_fabs(X)<1e20&&__builtin_fabs(Y)<1e20&&
                 __builtin_fabs(dx)<1e20&&__builtin_fabs(dy)<1e20))return -1;
            top=min(top,Y);bottom=max(bottom,Y);
            if(__builtin_fabs(dy)>.0001){
                edges[ne++]=X;edges[ne++]=Y;edges[ne++]=Y+dy;edges[ne++]=dx/dy;
            }
        }
        start=stop;
    }
    double* intersections=edges+ne;
    int count=0;
    if((bottom-top)*ne>16777216.)return -1;
    const Cursor firstPoint=ringCursor;
    if(resume&&(firstPoint.face<1||firstPoint.y<0||firstPoint.y>=rows||
                firstPoint.x<0||firstPoint.x>=width))return -1;
    for(int y=resume?firstPoint.y:int(max(0.,__builtin_ceil(top)));y<=min(rows-1.,bottom);y++){
        int n=0;
        for(int j=0;j<ne;j+=4){
            if((y>=edges[j+1])==(y>=edges[j+2]))continue;
            double x=edges[j]+(y-edges[j+1])*edges[j+3];
            if(!__builtin_isfinite(x))return -1;
            int k=n++;
            while(k>0&&intersections[k-1]>x){intersections[k]=intersections[k-1];--k;}
            intersections[k]=x;
        }
        const bool same=resume&&y==firstPoint.y;
        for(int j=same?firstPoint.face:1;j<n;j+=2){
            const double left=max(0.,__builtin_ceil(intersections[j-1]));
            const double right=min(width-1.,__builtin_floor(intersections[j]));
            if(left>right)continue;
            double X=(left-sx)*da+(y-sy)*db,Y=(y-sy)*da-(left-sx)*db;
            int first=int(left);
            if(same&&j==firstPoint.face){first=firstPoint.x;X=firstPoint.u;Y=firstPoint.v;}
            for(int x=first;x<=int(right);x++,X+=da,Y-=db){
                if(count==capacity){ringCursor={j,y,x,X,Y};return capacity+1;}
                double h=eaves,lum=133.;
                const double val=data?grid.sample(X,Y):__builtin_nan("");
                if(data&&val>low&&val<high){
                    h=val+shift;
                    peak=max(peak,val);
                }else if(kind){
                    const double u=X*a+Y*b,v=Y*a-X*b;
                    const double A=kind==3?__builtin_inf():max(0.,min(u-l,r-u));
                    const double B=kind==2?__builtin_inf():max(0.,min(v-t,d-v));
                    const double rise=min(A,B)*slope;
                    h+=kind==1?min(cap,rise):rise;
                    const double du=A<B?(2.*u<l+r?1.:-1.):0.;
                    const double dv=A<B?0.:(2.*v<t+d?1.:-1.);
                    const double gx=du*a-dv*b,gy=du*b+dv*a;
                    lum=132.+40.*(.8*(gx*ca-gy*sa)+.6*(gx*sa+gy*ca));
                }
                if(!(lum>=0&&lum<256))return -1;
                heights[count]=h;
                pixels[count]=uint32_t(y*width+x)|(uint32_t(lum)<<24);
                count++;
            }
        }
    }
    return count;
}
