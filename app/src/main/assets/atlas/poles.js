import {entreeDediee} from './frontons.js'
import {commerces} from './reperes-blender.js'
// Pôles d’activité — Angers Loire Métropole. Implantation OSM et BD TOPO,
// teintes et volumes d’après BD ORTHO et vérifications ponctuelles Panoramax.
// Les travées non documentées et enseignes sont des interprétations graphiques.
const rows=
[[0,"SCANIA","trucks",[44932910,44932911,44932920,21066687,17961143,44932921,44302126,12239457,19824385,11153368],12897232,2181504,14409958,2712.21,-2708.22,0.119683,0.992812,9.2,30.67,[2715.8,-2678.44,353.1,0.087]],[1,"VALEO","factory",[44933814,44933798,10832976],14936034,7844931,15592423,3047.58,-3366.79,0.439426,0.898279,6.3,45.24,[3060.76,-3339.84,333.9,0.043]],[2,"HITACHI ASTEMO","factory",[44646039,44646322],11975358,12137015,10721163,4188.87,-539.22,-0.0111,-0.999938,7.2,60.08,[4188.53,-569.22,179.4,0.056]],[3,"COINTREAU","spirits",[44647997,44648002,44647995,44648000,44647993],12825761,11948837,7368050,3434.15,-950.21,-0.980845,-0.194789,10.5,62.12,[3404.72,-956.06,101.2,0.005,4.7]],[4,"GIFFARD","spirits",[44960564,44960565,44960566,44960563],14011578,2581590,7960702,-1756.58,-3822.64,-0.705153,-0.709055,7.5,39.98,[-1777.73,-3843.91,135.2,0.061]],[5,"GIFFARD  ·  SIROPS","spirits",[12256756],15329759,2322265,15658471,-10543.17,-74.06,0.483116,-0.875556,14.5,36.93,[-10528.68,-100.33,208.9,0.167]],[6,"ZACH SYSTEM","pharma",[44961757,44961713,44961851,44961707,17959573,44961802,44961711,21319905,44961763],12633799,2648450,8290952,-4407.06,-5477.97,0.732437,0.680835,8.2,26.21,[-4385.09,-5457.54,312.9,0.072]],[7,"KOLMI-HOPEN","pharma",[44648317],12304586,3235467,8488331,4505.58,-912.99,-0.939886,-0.341487,8.2,110.98,[4477.39,-923.24,110.0,0.072]],[8,"DHL","depot",[44648306],14606296,16109097,6974582,4694.3,-966.52,-0.939431,-0.342737,12.8,324.88,[4666.11,-976.8,110.0,0.141]],[9,"ACTION","depot",[17961634,17961790],15395814,1857172,15198179,8048.45,-4771.84,-0.77576,-0.631028,13.1,112.44,[8025.18,-4790.77,129.1,0.146]],[10,"FRAMATOME","factory",[44601797,44601798,44601799,44601795],11255497,2058125,11781581,-4940.48,-6624.8,0.986868,0.161529,8.1,42.14,[-4910.87,-6619.95,279.3,0.07]],[11,"MSD","pharma",[44500296,44500459],13686228,1608836,7435899,-4944.63,974.6,-0.999416,0.034157,11.0,86.47,[-4974.61,975.63,88.0,0.114]],[12,"EOLANE","factory",[44265240],14936035,2712464,15066077,1583.15,2837.09,0.648715,0.761032,5.9,31.0,[1602.61,2859.92,319.6,0.036]],[13,"SAINT LAURENT","factory",[44263941,44263940,44264666,44264005,44265216],14606037,3423299,15197919,506.38,2748.2,0.241645,0.970365,5.5,97.29,[513.63,2777.31,346.0,0.03]],[14,"FARMEA","pharma",[44263979,44263974,44264003],15197663,3636628,6646911,366.8,3165.15,0.013288,0.999912,11.0,37.76,[367.2,3195.15,359.2,0.114]],[15,"INTER COSMÉTIQUE","pharma",[44263959,44263961,44263958,44265226],13028042,10179174,7434105,757.18,3053.21,-0.978499,0.206252,8.4,39.38,[727.83,3059.4,78.1,0.075]],[16,"BIOWATTS","heat",[44812866,44812865,44812858,44812864,3742383,44812867],6780528,9414727,6581621,-109.54,3060.8,-0.467067,0.884222,24.2,17.6,[-123.55,3087.32,27.8,0.096,6]],[17,"MONPLAISIR","heat",[19826972,21066486],9992547,8862759,10921899,1895.15,-2622.81,-0.90397,-0.427596,12.7,50.24,[1868.03,-2635.64,115.3,0.081,3.4]],[18,"HAUTS DE SAINT-AUBIN","heat",[44301772],14080989,3706259,14671063,-846.88,-3027.55,-0.673407,-0.739272,8.7,9.88,[-867.08,-3049.72,137.7,0.033,3]],[19,"BOUVET","factory",[44144097],14212060,3166602,14672608,-9381.62,-10459.1,-0.577682,0.816262,8.1,35.41,[-9398.95,-10434.61,35.3,0.07]],[20,"ROUSSEAU","wood",[44142457,44142460,44142515,44142461,44142400,12257389,12257384],11962199,7817003,8026487,-9025.22,-7967.69,0.199442,-0.97991,5.5,27.86,[-9020.63,-7990.23,191.5,0.04]],[21,"SLTS","factory",[44499095,44506458,44499093,44499092],7767448,15575338,8225936,-9096.35,-872.14,-0.990331,0.138723,5.3,42.07,[-9119.13,-868.95,82.0,0.036]],[22,"PARKER  ·  ARTUS","factory",[44961933],14541532,7179080,14343134,-2038.97,-2196.87,0.777927,-0.628354,4.3,75.89,[-2015.64,-2215.72,231.1,0.012]],[23,"CRÉDIT MUTUEL","glass",[44279305],12629146,3233398,7764604,5.95,-555.52,-0.889386,-0.457157,13.2,51.5,[-20.73,-569.24,117.2,0.147]],[24,"CNP ASSURANCES","glass",[44279816],15461093,2647426,6908274,223.46,-838.97,-0.535777,0.844359,23.9,96.32,[207.38,-813.64,32.4,0.241]],[25,"ASSURANCE MALADIE","office",[44286658],14079949,1277847,9471100,1193.56,162.22,0.448806,-0.893629,6.8,151.79,[1207.02,135.41,206.7,0.05]],[26,"ANGERS LOIRE HABITAT","office",[44285195],13881026,12873794,10000019,1315.86,-5.47,0.860451,0.509533,13.7,15.33,[1341.67,9.81,300.6,0.155]],[27,"CITÉ ADMINISTRATIVE","civic",[44272463,44272686,44272702,44272196],14603197,3622772,8881547,356.66,731.27,0.656705,0.754148,9.6,9.83,[367.16,743.34,319.0,0.173]],[28,"ADEME","civic",[44257627],12894905,5015651,6976380,-3439.08,1378.83,0.950743,0.309981,11.4,48.4,[-3410.55,1388.13,288.1,0.12]],[29,"ATOS  ·  BULL","glass",[44259147],12437455,2251409,13948890,-4030.41,-121.41,-0.974159,0.225863,10.3,36.37,[-4059.63,-114.63,76.9,0.104]],[30,"DE LATTRE","office",[44265923],13219735,7823690,8681843,1152.04,2256.68,0.923397,-0.383847,4.4,35.6,[1179.74,2245.17,247.4,0.013]],[31,"CARRÉ D’ORGEMONT","glass",[19824722,19824667],14079697,5859461,7567747,904.59,2993.63,-0.987265,0.159087,13.3,30.45,[874.97,2998.4,80.8,0.149]],[32,"FIDUCIAL","office",[44264951,44264017],13354170,4550293,7434870,670.44,1788.44,-0.642128,0.766597,5.1,18.97,[651.18,1811.43,40.0,0.024]],[33,"MÉTÉO-FRANCE","civic",[44505278],14999766,2319262,8093569,-4485.53,-915.11,-0.824374,0.566045,2.3,8.14,[-4510.26,-898.13,55.5,-0.017]],[34,"TECHNOCAMPUS","glass",[21320518,3742162],13018749,5396130,9149354,4662.62,-2805.18,-0.628122,-0.778115,5.9,49.54,[4643.78,-2828.52,141.1,0.036]],[35,"INOVALYS","office",[44293956,44293945],12500923,3571066,6841963,-3828.68,-1440.34,-0.948567,-0.316577,4.7,47.26,[-3857.13,-1449.84,108.5,0.018]],[36,"ARBORESCENCE","tower",[19824755],14275785,11897172,13287088,151.11,-777.52,0.545547,-0.83808,9.9,29.75,[167.47,-802.66,213.1,0.097]],[37,"CHU ANGERS","hospital",[44275590,44297805,44297700,11034222,44297769,44296142,44298065,11034206,20717945],14078662,2652563,10000020,-389.72,-1392.4,-0.927295,-0.374332,20.6,108.67,[-417.54,-1403.63,112.0,0.129,5]],[38,"L’ATOLL","atoll",[40024154,40024155,40024156,40024153],14737625,9281379,8751505,-5247.95,-1682.25,-0.995522,0.094535,11.6,44.96,[-5277.82,-1679.41,84.6,0.123]],[39,"GRAND MAINE","mall",[44259840,44259839],14474714,3702394,7566973,-3054.91,93.18,-0.066962,-0.997756,9.0,46.96,[-3056.92,63.25,176.2,-0.045,5.5]],[40,"FLEUR D’EAU","mall",[44277669],7963262,10965582,8487812,12.38,-181.89,-0.654048,0.756453,15.1,29.3,[5.84,-174.33,40.8,0.27]],[41,"RIVE SUD","mall",[44620465],9015962,3111023,13882832,1986.36,7976.18,0.171485,0.985187,8.8,40.13,[1991.51,8005.74,350.1,0.081]],[42,"ESPACE ANJOU","mall",[44290764,12351986],14868702,13124408,7564915,2398.39,362.81,-0.502095,0.864812,14.0,20.77,[2383.33,388.75,30.1,0.159]],[43,"ATHLÉTIS","sport",[44409594,44409596,44409595],14737882,3239051,15000801,2088.14,3254.04,-0.416131,0.909305,8.5,39.49,[2075.66,3281.32,24.6,0.076]],[44,"LA BALEINE BLEUE","pool",[44647873],11573880,3966879,8027008,5224.15,-393.44,-0.148991,-0.988838,6.5,58.17,[5219.68,-423.1,171.4,0.046]],[45,"CAMILLE MUFFAT","pool",[44605126],14277322,3178154,10856872,-4649.51,-7321.96,0.195268,-0.98075,3.7,22.56,[-4643.65,-7351.38,191.3,-0.07,3.8]],[46,"JEAN-BOUIN","pool",[44280885],12437453,3706545,6515059,1808.09,1203.51,0.922592,0.385778,11.4,26.7,[1835.77,1215.08,292.7,0.12]],[47,"ÉVENTARD","track",[44930611,44930527],14210761,12220225,7697531,3644.53,-2867.16,0.849968,0.526834,6.2,28.53,[3670.03,-2851.36,301.8,0.041]]]
const sites=rows.map(([i,name,type,ids,body,line,roof,x,y,nx,ny,h,w,cam])=>({i,name,type,ids,body,line,roof,x,y,nx,ny,h,w,cam}))
const byId=new Map()
for(const site of sites)for(const id of site.ids)byId.set(id,site)
commerces(byId)
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const color=(n,t=1)=>[t*(n>>16)/255,t*((n>>8)&255)/255,t*(n&255)/255]
const keep=(v,a,b)=>Math.max(a,Math.min(v,b))
const steel=0x456071,dark=0x2b4052,grey=0x8298a1,white=0xf5f2e9,water=0x4c879e
export function toitPole(id){return byId.get(id)?.roof}
function material(c,w,h,s,L,H) {
 const {i,type,body,line}=s,box=(x,y,b,d,k)=>{c.fillStyle=k;c.fillRect(x,y,b,d)}
 const cold=hex(line),warm=hex(body)
 c.scale(w/L,h/H)
 box(0,0,L,H,warm)
 if(type==='parking'){
   box(0,0,L,H,'#34414c')
   for(let y=H;y>0;y-=2.94){
    box(0,y-.92,L,.92,'#abb6b8')
    box(0,y-.85,L,.11,'#e1e2d9')
    for(let i=0;i<5;i++)box(0,y-1.01-i*.17,L,.044,'#aab6b6')
   }
   for(let x=0;x<L;x+=4.5)box(x,0,.26,H,'#dcd7ca')
   return
 }
 const factory=i<23||i===29||type==='depot'
 const open=type==='mall'||type==='atoll'||type==='pool'||type==='sport'||type==='track'
 const zone=factory?4.1:open?3.5:2.5
 const glass=(x,y,w,h,t=0)=>{
   box(x,y,w,h,'#233c51')
   box(x+.07,y+.07,w-.14,h*.57,t%3===0?'#527b89':t%3===1?'#7798a4':'#426479')
   box(x+.07,y+h*.63,w-.14,h*.22,'#345768')
   box(x+w*.16,y+.06,.075,h*.86,'#fff8dd44')
   if(w>1.3)box(x+w*.5,y,.068,h,'#85969a')
 }
 const n=Math.max(1,Math.round(L/zone)),b=L/n
 if(factory||open||i===34) {
   const wood=i===17||i===20||i===44||i===34
   for(let x=0;x<L;x+=wood?.26:.42){
    box(x,0,wood?.061:.037,H,wood?'#48341f44':'#34506433')
    box(x+.055,0,.043,H,'#fffffc47')
   }
   for(let y=.4;y<H;y+=2.15)box(0,y,L,.044,'#233b483a')
   box(0,H-.69,L,.69,wood?'#685f52':'#6d7780')
   box(0,.15,L,i===7?.13:.28,cold)
   for(let j=0;j<n;j++){
    const x=j*b
    box(x,0,.12,H,'#3645503e')
    if(b<1.32)continue
    if(i===44){glass(x+.04,H*.35,b-.09,.87,j);continue}
    if(i===40){
      box(x,.2,b-.03,H*.3,['#537277','#8e5344','#91a08e','#687375'][j%4])
      glass(x+.09,H*.32,b-.18,H*.28,j)
    }
    if(open||i===34){
     glass(x+.08,H-3.54,b-.16,2.96,j)
     if(type==='track')glass(x+.05,.54,b-.11,H-4.28,j)
    }else if(type==='depot'||type==='trucks'){
     const d=Math.min(3.12,b-.21),m=x+(b-d)*.5
     box(m,H-4.34,d,3.8,'#2c3941');box(m+.23,H-4.08,d-.46,3.12,'#74828b')
     for(let q=0;q<7;q++)box(m+.22,H-4+q*.45,d-.44,.043,'#48555d')
     box(m+.44,H-3.27,d-.88,.32,'#233848')
     box(m+.52,H-4.33,d-1,.21,cold)
     box(m+.16,H-1.11,.16,.62,'#f3c458');box(m+d-.32,H-1.11,.16,.62,'#f3c458')
    }else if(i===17||i===16){
     if(j%4===0)glass(x+.26,H*.13,.68,H*.58,j)
     if(j%3===1)for(let k=0;k<11;k++)box(x+.4,H-2.8+k*.16,b-.8,.094,'#36413e')
    }else if(i===21&&j%4===0)box(x+.1,1,b-.15,H-1.2,cold)
    else if(H>3.1)glass(x+.18,Math.max(.66,H*.48-1),b-.36,Math.min(1.05,H*.22),j)
   }
 }else{
   const nb=i===23?4:i===24?7:i===30?3:keep(Math.round(H/3.15),1,12)
   const hh=H/nb
   for(let k=0;k<nb;k++){
    const y=k*hh
    box(0,y,L,.14,'#f7f3e7')
    if(i===24||i===25)box(0,y+hh*.17,L,hh*.68,'#304655')
    for(let j=0;j<n;j++){
     const x=b*j
     if(b<.84)continue
     const inset=i===24||i===25?.065:i===23?.14:i===36?.29:.21
     glass(x+inset,y+hh*.2,b-inset*2,hh*(i===23?.74:.64),j+k)
     if(i===24&&j%5===k%4)box(x,y+.13,b,hh-.1,warm)
     if(i===25||i===23)box(x+.08,y+hh*.48,b-.1,.08,'#b4bdb9')
     if(i===36)box(x-.1,y,.26,hh,'#eeeeea')
     if(i===37&&(j+1)%5===0)box(x-.03,y,.1,hh,cold)
    }
    box(0,y+hh-.16,L,.16,i===36?'#dbc6a0':'#fcf9e9')
   }
 }
 box(0,H-.32,L,.32,'#415468')
 box(0,0,L,.089,'#fcf5e3')
}
export function murPole(z,id,A,B,floor){
 const s=byId.get(id)
 if(!s)return false
 const [x,y]=A,dx=B[0]-x,dy=B[1]-y,L=Math.hypot(dx,dy)
 if(L<.01)return true
 const u=dx/L,v=dy/L
 const a=[x,y,Math.min(floor,z.level(x,y))-.25],b=[B[0],B[1],Math.min(floor,z.level(B[0],B[1]))-.25]
 const top=Math.min(A[2],B[2]),base=Math.min(floor,top-.1)
 const H=keep(top-base,1.2,45)
 const shadow=.89-.072*v+.073*u
 const off=keep((z.x-x)*u+(z.y-y)*v,0,L),dist=Math.hypot(z.x-x-off*u,z.y-y-off*v)
 if(L<.55||dist>121&&!z.aerial){z.quad(a,b,B,A,color(s.body,shadow));return true}
 // Éviter les bandes vitrées en biais sur les grandes façades.
 const F=[x,y,base],G=[B[0],B[1],base],C=[x,y,top],D=[B[0],B[1],top]
 z.quad(a,b,G,F,color(s.body,shadow*.74))
 if(top<A[2])z.tri(C,D,A,color(s.body,shadow))
 if(top<B[2])z.tri(C,D,B,color(s.body,shadow))
 const count=Math.ceil(L/29)
 const T=Math.round(L/count*2)*.5,V=Math.round(H*2)*.5
 const uv=z.page.piece('eco/w/'+s.i+'/'+T+'/'+V,keep(Math.round(T*14),29,445),keep(Math.round(V*14),36,330),(c,w,h)=>material(c,w,h,s,T,V))
 function lerp(o,p,t){return o.map((q,j)=>q+t*(p[j]-q))}
 for(let j=0;j<count;j++){
  const t=j/count,k=(j+1)/count
  z.quad(lerp(F,G,t),lerp(F,G,k),lerp(C,D,k),lerp(C,D,t),color(uv?0xffffff:s.body,shadow),uv)
 }
 if((dist<60||z.aerial&&z.m.s>2.5)&&H>2){
  // The atlas encodes outer boundaries clockwise. Physical details are
  // centred on the edge so their lips remain visible from the street.
  const pt=(d,t,h)=>[x+d*u-v*t,y+d*v+u*t,h]
  const h0=(A[2]+B[2])/2
  if(Math.abs(A[2]-B[2])<.9)z.box(...pt(.5*L,0,h0-.23),L,.31,.23,s.type==='atoll'?white:s.body,Math.atan2(v,u))
  if(s.i===38||s.i===36||s.i===23||s.i===42||s.i===34||s.i===17){
   const btm=Math.min(a[2],b[2]),step=s.i===38?.91:s.i===17?.6:s.i===42?7.5:2.65
   for(let j=.1;j<L;j+=step){
    if(Math.abs(off-j)>52)continue
    const top=A[2]+(B[2]-A[2])*j/L
    const k=s.i===38?white:s.i===42?s.line:s.body
    if(s.i===38){
      z.bar(pt(j,0,btm+1.9),pt(j+.8,0,top-.12),.115,k,5)
    }else z.box(...pt(j,0,btm),.16,.4,top-btm,k,Math.atan2(v,u))
   }
  }
  if(s.i===36&&L>4){
   for(let h=floor+3;h<h0-.9;h+=3){
    z.box(...pt(L*.5,0,h),L,1.8,.18,white,Math.atan2(v,u))
    for(const k of [-.87,.87]){
     z.box(...pt(L*.5,k,h+.94),L,.06,.085,steel,Math.atan2(v,u))
     for(let j=0;j<L;j+=.65)z.bar(pt(j,k,h),pt(j,k,h+.97),.032,steel,4)
    }
   }
  }
 }
 return true
}
function entrance(z,s){
 if(entreeDediee(s.ids[0]))return
 const {x,y,nx,ny,i,name,h,type,line,body}=s
 const a=Math.atan2(-nx,ny)
 const Z=z.z(x,y)
 const p=(u,v,t)=>[x+ny*u+nx*v,y-nx*u+ny*v,Z+t]
 const box=(u,v,t,l,d,b,k)=>z.box(...p(u,v,t),l,d,b,k,a)
 const bar=(r,f,w,k,n=6,m=w)=>z.bar(p(...r),p(...f),w,k,n,m)
 const width=keep(s.w*.66,4,13),b=keep(width*.55,2.9,6.1),top=Math.min(3.6,h*.57)
 const door=keep(top,2.1,3.4),depth=keep(b*.47,1.3,2.65)
 const bg=i===8?0xf9d54a:i===38?0x2d464c:i===34?0x5556a2:line
 // Architectural frames, projecting fascia and side glazing
 box(0,.105,-.2,b+.55,.32,door+.31,dark)
 for(const j of [-1,1]){
  box(j*b*.25,.3,.04,b*.48,.11,door-.17,water)
  box(j*b*.25,.38,.16,b*.45,.09,door*.42,0x325369)
  box(j*.18,.47,.74,.088,.12,.65,white)
  box(j*(b*.5+.12),.47,-.25,.25,.95,door+.49,bg)
  box(j*b*.5,depth-.15,-.4,.15,.18,door+.43,steel)
 }
 box(0,depth*.5,door,b+.8,depth+.2,.22,steel)
 box(0,depth*.5,door+.19,b+.9,depth+.3,.15,white)
 const signW=keep(name.length*.57+1.55,Math.min(4.5,width),width),signH=Math.min(1.64,.8+signW*.085)
 const side=type==='tower'||type==='office'||h<4
 const l=side?-b*.5-1.92:0,F=side?1.13:.35
 const base=side?1.25:door+.48
 const length=side?3.3:signW,ht=side?.94:signH
 if(side)box(l,F,0,length+.12,.26,base+.1,steel)
 box(l,F,base,length,.25,ht,bg)
 const uv=z.page.piece('eco/sign'+i,550,98,(c,w,t)=>{
  c.fillStyle=hex(bg);c.fillRect(0,0,w,t)
  c.fillStyle=i===8? '#cf2126':i===1||i===21?'#132b33':'#fffdf4'
  c.font='800 '+(name.length>15?54:69)+'px sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(name,w*.5,t*.53,w*.94)
 })
 if(uv)z.quad(p(l-length/2,F+.14,base),p(l+length/2,F+.14,base),p(l+length/2,F+.14,base+ht),p(l-length/2,F+.14,base+ht),undefined,uv)
 if(s.i===37||i===44||i===40||i===42||i===43||i===24||i===23||i===36||i===28||i===34||i===38){
  for(const j of [-1,1]){
   bar([j*(b/2+.63),3.1,-.28],[j*(b/2+.63),3.1,.81],.084,steel)
   bar([j*(b/2+.63),3.1,.71],[j*(b/2+.63),3.1,.82],.09,white)
  }
 }
 if(i===0||i===8||i===9||i===5){
  const u=i===0?-10:11
  box(u,7,.99,2.52,10,3.1,white)
  box(u,7,.49,2.28,10,.56,dark)
  box(u,13.3,.52,2.55,2.5,2.75,bg)
  box(u,13.5,2,2.59,2.24,1.02,0x2b4353)
  box(u,14.58,.85,1.74,.1,1,dark)
  for(const t of [-1,1]){
   box(u+t*.98,14.58,.76,.39,.1,.23,white)
   for(const v of [3.1,4.2,5.3,11.3,13.5]){
    bar([u+t*1.04,v,.49],[u+t*1.31,v,.49],.53,0x283237,11)
    bar([u+t*1.3,v,.49],[u+t*1.34,v,.49],.29,grey,11)
   }
  }
 }
 if(i===3){
  // Two silos, west side of Cointreau, read from orthophotography
  for(const [xx,yy]of [[3429.83,-976.52],[3427.28,-965.27]]){
   const zz=z.z(xx,yy),c=t=>[xx,yy,zz+t]
   z.bar(c(0),c(8.7),4.45,0xb9c7ce,32)
   z.bar(c(8.7),c(9.9),4.48,0xe2e4df,32,.48)
   for(let t=1;t<9;t+=1.38)z.bar(c(t),c(t+.08),4.49,steel,32)
  }
 }
 if(i===16||i===17||i===18){
  for(const u of [-2.2,0,2.2]){
   const k=i===16?35:i===18?23:20
   bar([u,-8,0],[u,-8,k],.86,grey,14,.71)
   for(let j=k-3;j<k;j+=1.5)bar([u,-8,j],[u,-8,j+.26],.8,white,14)
  }
 }
 if(i===38||i===47||i===42||i===37||i===43){
  for(let n=-3;n<=3;n++)box(n*3.4,1.85,door+.16,3.42,3.9,.26,i===47?0xcd8447:white)
  for(const j of [-10.2,-6.8,6.8,10.2])bar([j,3.25,-.32],[j,3.25,door+.35],.114,steel)
 }
}
export function poles(z){
 for(const s of sites)if(z.close(s.x,s.y,119)){
  if(s.ids[0]===19824755)continue
  if(z.aerial)z.code=z.codes.get(s.ids[0])||0
  entrance(z,s)
 }
}
export function polesPlan(c,m){
 if(m.s<.62)return
 for(const s of sites){
  const {x,y,nx,ny}=s
  if(Math.hypot(x-m.X,y-m.Y)>Math.hypot(m.w,m.h)/m.s+45)continue
  c.save();c.translate(x,y);c.rotate(Math.atan2(-nx,ny))
  const w=keep(s.w*.47,4,8)
  c.fillStyle='#445664';c.fillRect(-w/2,-.12,w,2.36)
  c.fillStyle=hex(s.line);c.fillRect(-w/2,1.55,w,.86)
  c.fillStyle='#fff9eb';c.fillRect(-w/2,1.5,w,.14)
  if(m.s>2.2){
   c.fillStyle='#67818e';c.fillRect(-w/2-.59,2.6,.29,.29);c.fillRect(w/2+.29,2.6,.29,.29)
  }
  c.restore()
 }
}
