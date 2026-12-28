// Ajustement de Z à X/Y et connectivité fixés. Exécution hors ligne uniquement.
#include <cstdint>
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;
struct Cellule {
 int k;
 double coeff[3],delta;
 bool test;
};
struct Accum {
 double somme,masse,energie;
 int n;
};
extern "C" int ajuster(double* v,int nv,const uint16_t *f,int nf,const float *m,int n,
                       int id, double sol, double h, int8_t* result,double *stats) {
 // Les observations sont triées par ligne puis colonne. Initialiser un index local.
 int x0=m[0],x1=x0,y0=m[1],y1=m[4*n-3];
 for(int i=0;i<n;i++){x0=min(x0,(int)m[4*i]);x1=max(x1,(int)m[4*i]);}
 int w=x1-x0+1;
 vector<int> index(w*(y1-y0+1),-1);
 for(int i=0;i<n;i++)index[(int(m[4*i+1])-y0)*w+int(m[4*i])-x0]=i;
 vector<Cellule> pix;
 for(int k=0;k<3*nf;k+=3) {
  const double *a=v+3*f[k], *b=v+3*f[k+1], *c=v+3*f[k+2];
  int xlo=max(x0,int(ceil(min({a[0],b[0],c[0]}))));
  int ylo=max(y0,int(ceil(min({a[1],b[1],c[1]}))));
  int xhi=min(x1,int(floor(max({a[0],b[0],c[0]}))));
  int yhi=min(y1,int(floor(max({a[1],b[1],c[1]}))));
  double dx=b[0]-a[0],dy=b[1]-a[1],du=c[0]-a[0],dv=c[1]-a[1],det=dx*dv-dy*du;
  if(fabs(det)<1e-10)continue;
  for(int j=ylo;j<=yhi;j++)for(int i=xlo;i<=xhi;i++){
   int &idx=index[(j-y0)*w+i-x0];
   if(idx<0)continue;
   const float *pt=m+4*idx;
   double x=i-a[0],y=j-a[1],s=(x*dv-y*du)/det,r=(y*dx-x*dy)/det;
   if(s< -1e-8||r< -1e-8||s+r>1.00000001)continue;
   idx=-1;
   double z=pt[2],diff=z-pt[3];
   if(z<sol+max(1.,min(3.,.31*h))||z>sol+h+8||abs(diff)>1.65)continue;
   pix.push_back({k,{1-r-s,s,r},diff,((i+2*j+id)%5)==0});
  }
 }
 if(pix.size()<max(16,n*2/3))return 0;
 vector<double> change(nv);
 vector<Accum> acc(nv);
 // Moindres carrés repondérés avec pénalisation des sommets peu contraints.
 for(int pass=0;pass<6;pass++){
  fill(acc.begin(),acc.end(),Accum{});
  for(auto &p:pix)if(!p.test){
   double err=p.delta;
   for(int a=0;a<3;a++)err-=change[f[p.k+a]]*p.coeff[a];
   double pond=min(1.,.24/(1e-8+abs(err)));
   for(int a=0;a<3;a++){
    double q=p.coeff[a];
    if(q<.05)continue;
    auto &s=acc[f[p.k+a]];
    s.somme+=pond*q*err;
    s.masse+=pond*q;
    s.energie+=q*q;
    s.n++;
   }
  }
  for(int i=0;i<nv;i++){
   auto &s=acc[i];
   if(s.n<3||s.energie<.48)continue;
   change[i]=clamp(change[i]+(s.somme-.22*change[i])/(s.masse+.22),-.85,.85);
  }
 }
 int cnt=0;
 for(int i=0;i<nv;i++){
  int d=round(change[i]*10);
  if(abs(d)<2||v[3*i+2]+d*.1<sol+1.)d=0;
  result[i]=d;
  cnt+=d!=0;
 }
 if(!cnt)return 0;
 for(auto &p:pix){
  double err=p.delta;
  for(int a=0;a<3;a++)err-=.1*result[f[p.k+a]]*p.coeff[a];
  int j=p.test?3:0;
  stats[j]++;stats[j+1]+=abs(p.delta);stats[j+2]+=abs(err);
  stats[6]+=abs(p.delta)>.5;stats[7]+=abs(err)>.5;
  stats[8]+=p.delta;stats[9]+=err;
 }
 return cnt;
}
