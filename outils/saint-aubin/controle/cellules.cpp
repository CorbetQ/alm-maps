// Échantillonne chaque triangle au centre des pixels MNS dans le repère Lambert-93.
// La position du résultat correspond au centre unique, sans doubler les arêtes.
#include <cmath>
#include <algorithm>
#include <cstdint>
using namespace std;
extern "C" void grille(const double *v,const uint16_t *f,int n,int w,int h,double* out) {
 for(int t=0;t<n;t++) {
  const double *a=v+3*f[t*3], *b=v+3*f[t*3+1], *c=v+3*f[t*3+2];
  int x0=max(0,int(ceil(min({a[0],b[0],c[0]}))));
  int y0=max(0,int(ceil(min({a[1],b[1],c[1]}))));
  int x1=min(w-1,int(floor(max({a[0],b[0],c[0]}))));
  int y1=min(h-1,int(floor(max({a[1],b[1],c[1]}))));
  double dx=b[0]-a[0],dy=b[1]-a[1],du=c[0]-a[0],dv=c[1]-a[1],det=dx*dv-dy*du;
  if(fabs(det)<1e-10)continue;
  for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
   double x=i-a[0],y=j-a[1],s=(x*dv-y*du)/det,r=(y*dx-x*dy)/det;
   if(s>=-1e-8&&r>=-1e-8&&s+r<=1.00000001)
    out[j*w+i]=a[2]*(1-s-r)+b[2]*s+c[2]*r;
  }
 }
}
