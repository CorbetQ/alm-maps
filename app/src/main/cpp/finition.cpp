// Grille traitée par bandes, sans allocation. Les calculs intermédiaires
// restent en double comme dans le worker, arrondi float à chaque rangée.
#include <wasm_simd128.h>
#include <stdint.h>
static inline double maxi(double a,double b) {
    return wasm_f64x2_extract_lane(wasm_f64x2_max(wasm_f64x2_splat(a),wasm_f64x2_splat(b)),0);
}
extern "C" void propager(float* p,const float* z,int w,int rows,int first,double drop) {
    for(int y=0;y<rows;y++,p+=w,z+=w) {
        int x=0;
        if(!first || y) {
            p[0]=maxi(maxi(z[0],p[0]-200.),-999.);
            for(x=1;x+1<w;x+=2) {
                auto a=wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(p+x));
                auto h=wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(z+x));
                auto r=wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(p+x-w-1));
                auto m=wasm_f64x2_max(h,wasm_f64x2_sub(a,wasm_f64x2_splat(200.)));
                auto s=wasm_f64x2_max(m,wasm_f64x2_sub(r,wasm_f64x2_splat(drop)));
                wasm_v128_store64_lane(p+x,wasm_f32x4_demote_f64x2_zero(s),0);
            }
        }
        for(;x<w;x++)p[x]=maxi(maxi(z[x],p[x]-200.),(!first||y)?p[x-w-1]-drop:-999.);
    }
}
extern "C" void profondeur(const float* f,int16_t* out,int n,int t) {
    // Deux couples de doubles par vecteur. Les quart-pixels restent
    // signés sur 16 bits, même si la position déborde du champ visible.
    int i=0;
    for(;i+3<n;i+=4) {
        const auto v=wasm_v128_load(f+i);
        if(wasm_v128_any_true(wasm_f32x4_gt(wasm_f32x4_abs(v),wasm_f32x4_splat(100000000.f))))break;
        auto pair=[&](v128_t x){
            auto a=wasm_f64x2_promote_low_f32x4(x);
            auto u=wasm_f64x2_mul(a,wasm_f64x2_splat(4.));
            auto z=wasm_f64x2_add(u,wasm_f64x2_splat(.5-t*2.));
            return wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_floor(z));
        };
        auto a=pair(v),b=pair(wasm_i32x4_shuffle(v,v,2,3,2,3));
        wasm_v128_store64_lane(out+i,wasm_i16x8_shuffle(a,b,0,2,8,10,0,0,0,0),0);
    }
    for(;i<n;i++) {
        const double v=__builtin_floor((f[i]-t*.5)*4.+.5);
        // Conversion Int16Array, y compris les valeurs hors du cadre.
        double rem=(v>=-2147483648.&&v<2147483648.)?v:v-__builtin_trunc(v/65536.)*65536.;
        out[i]=rem==rem?int32_t(rem):0;
    }
}

// Seuls les identifiants entrent. Une liste compacte de pixels de bord
// ressort, évitant d'envoyer puis de recopier la totalité des couleurs.
// Halo inchangé entre deux bandes, identification sur quatre voisins.
extern "C" int contours(const uint32_t* id,uint32_t* out,int w,int rows,int d,
                        double fade,int first) {
    if(first)for(int i=0;i<256;i++){
        const double value=i*(1.-fade);
        out[i]=0xff000000u|uint32_t(value+fade*36.);
        out[256+i]=uint32_t(value+fade*51.)<<8;
        out[512+i]=uint32_t(value+fade*75.)<<16;
    }
    const int row=d*w;
    const auto zero=wasm_i32x4_splat(0);
    int n=768;
    for(int y=0;y<rows;y++){
        int i=y*w+d,end=(y+1)*w-d;
        for(;i+3<end;i+=4){
            const auto code=wasm_v128_load(id+i);
            if(!wasm_v128_any_true(code))continue;
            const auto lr=wasm_v128_or(wasm_i32x4_ne(code,wasm_v128_load(id+i-d)),
                                       wasm_i32x4_ne(code,wasm_v128_load(id+i+d)));
            const auto tb=wasm_v128_or(wasm_i32x4_ne(code,wasm_v128_load(id+i-row)),
                                       wasm_i32x4_ne(code,wasm_v128_load(id+i+row)));
            const auto edge=wasm_v128_and(wasm_v128_or(lr,tb),wasm_i32x4_ne(code,zero));
            unsigned bits=wasm_i32x4_bitmask(edge);
            while(bits){out[n++]=i+__builtin_ctz(bits);bits&=bits-1;}
        }
        for(;i<end;++i){
            const auto code=id[i];
            if(code&&(id[i-d]!=code||id[i+d]!=code||id[i-row]!=code||id[i+row]!=code))out[n++]=i;
        }
    }
    return n;
}
