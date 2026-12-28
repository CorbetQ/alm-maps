// Géométrie MVT. Les métadonnées et les attributs restent ceux du lecteur
// de la carte. Calculer et borner les coordonnées locales en double précision.
using u32 = unsigned int;
using i64 = long long;
using u8 = unsigned char;
struct Reader {
    const u8* p;
    const u8* end;
    bool read(u32 &value) {
        value=0;
        for(u32 shift=0;shift<=28 && p<end;shift+=7){
            const u8 b=*p++;
            if(shift==28 && b>15)return false;
            value|=u32(b&127)<<shift;
            if(!(b&128))return true;
        }
        return false;
    }
};
static i64 zigzag(u32 n){return i64(n>>1)^-i64(n&1);}

// idx contient les adresses des champs geometry. À la sortie, indices
// de début et de fin de chaque géométrie dans le tampon de doubles.
extern "C" u32 projeter(const u8* bytes,u32 length,u32* idx,u32 count,
                         double* out,u32 capacity,double unit,double left,double top){
    if(!count || count>100000 || length>8*1024*1024 || capacity>3*1024*1024 ||
       !(unit>0 && unit<1e6) || !__builtin_isfinite(left) || !__builtin_isfinite(top))return 0;
    u32 pos=0;
    for(u32 i=0;i<count;++i){
        if(idx[i]>=length || capacity-pos<4)return 0;
        Reader r{bytes+idx[i],bytes+length};
        u32 n;
        if(!r.read(n)||n>u32(r.end-r.p))return 0;
        r.end=r.p+n;
        idx[i]=pos;
        const u32 offset=pos;
        pos+=4;
        double l=1e100,t=1e100,b=-1e100,d=-1e100;
        i64 x=0,y=0;
        u32 line=0;
        while(r.p<r.end){
            u32 v;
            if(!r.read(v))return 0;
            const u32 cmd=v&7, repeat=v>>3;
            if(!repeat || repeat>(capacity-pos)/2)return 0;
            if(cmd==7){
                if(!line||repeat!=1)return 0;
                out[pos++]=out[line+1];out[pos++]=out[line+2];out[line]+=1;
                continue;
            }
            if(cmd!=1 && cmd!=2)return 0;
            for(u32 j=0;j<repeat;++j){
                u32 dx,dy;
                if(!r.read(dx)||!r.read(dy)||capacity-pos<(cmd==1?3u:2u))return 0;
                x+=zigzag(dx);y+=zigzag(dy);
                if(cmd==1){line=pos;out[pos++]=0;}
                if(!line)return 0;
                const double a=double(x)*unit+left,c=double(y)*unit+top;
                l=a<l?a:l;t=c<t?c:t;b=a>b?a:b;d=c>d?c:d;
                out[pos++]=a;out[pos++]=c;out[line]+=1;
            }
        }
        if(!line)return 0;
        out[offset]=l;out[offset+1]=t;out[offset+2]=b;out[offset+3]=d;
    }
    idx[count]=pos;
    return pos;
}
