import {feuillage,hiverPlan} from './saisons.js'
// Échangeur 16, talus et abords d'AquaVita. Les points des alignements sont
// lus sur BD ORTHO IGN, vue de 682 × 368 m, 4 pixels par mètre. Les intervalles
// entre les couronnes d'un massif continu sont interpolés, les hauteurs estimées.
import {tree} from './objets.js'
import {color} from './formes.js'

const palette=[0x638d4c,0x78a451,0x659746,0x508550,0x76a55e,0x83a957]
const sites=[]
function plant(x,y,h,r){
 sites.push([-1274+x*.25,-2943+y*.25,h,r,sites.length])
}
function row(x,y,X,Y,count,h,r){
 for(let i=0;i<count;i++){
  const t=i/(count-1),k=sites.length
  plant(x+t*(X-x)+1.4*Math.sin(k*7),y+t*(Y-y)+1.5*Math.cos(k*11),h*(1+.11*Math.cos(k*3)),r*(1+.13*Math.sin(k*2)))
 }
}
// Talus sud. Quatre manchons de végétation dense et des trouées dégagées.
row(729,1124,939,1018,12,4.2,2.7)
row(808,1071,1024,990,12,2.45,2.12)
row(925,1018,1237,899,16,5.25,3.35)
row(1059,953,1358,817,18,3.12,2.33)
row(1232,894,1452,789,11,5.7,3.3)
row(1436,802,1682,699,11,1.63,1.57)
row(1700,712,1924,599,11,4.7,3.1)
row(1801,694,1940,618,8,2.4,2.1)
row(1981,601,2224,463,10,3.9,2.6)
row(2014,650,2162,561,8,5.24,2.92)
// Le versant du dépôt reste largement herbeux.
row(810,863,960,792,8,1.18,1.43)
row(1080,728,1221,641,7,1.42,1.42)
row(1221,641,1403,545,7,1.15,1.26)
row(1582,442,1750,371,7,1.62,1.76)
row(1830,325,1921,245,6,1.47,1.47)
row(225,1002,345,1022,7,4.5,2.92)
row(1864,32,1927,151,8,6.1,3.15)
row(2113,202,2177,35,10,4.7,2.7)
// Dépôt, bretelles et îlots de giratoire.
row(221,398,311,646,10,1.6,1.15)
row(355,271,573,206,11,1.74,1.43)
row(628,197,978,27,17,1.5,1.4)
for(const [x,y] of [[311,494],[336,545],[357,581],[387,552],[405,522],[385,476],
 [607,131],[613,156],[1011,34],[2311,34],[2348,64],[2393,15],
 [2350,477],[2388,505],[2420,467],[2454,389],[2485,498],[2513,454],
 [2353,560],[2394,541],[2425,590],[2484,537],[2360,628],[2406,610],
 [2254,742],[2269,788],[2300,754],[2340,771],[2316,806],[2290,711]])plant(x,y,5.6,2.28)
row(2321,436,2470,390,9,3.3,2.5)
row(2104,907,2178,833,4,6.14,2.5)
row(2134,944,2211,868,4,6.14,2.5)
// Place et parking. Les bandes centrales de stationnement restent libres.
row(1417,943,1410,1032,6,1.7,1.27)
row(1437,913,1557,870,8,1.24,1.4)
row(1510,898,1510,940,4,1.27,1.4)
row(1580,876,1580,940,5,1.27,1.38)
row(1875,1110,1873,1190,6,1.45,1.67)
row(1920,1283,1920,1388,7,1.5,1.42)
for(const [x,y] of [[1600,1038],[1568,1083],[1570,1154],[1569,1215],[1604,1277],
 [1660,1089],[1660,1150],[1661,1215],[1666,1279],[1669,1334],[1722,1089],
 [1723,1150],[1724,1215],[1728,1280],[1788,1089],[1788,1150],[1789,1215],
 [1791,1280],[1851,1073],[1846,1146],[1844,1210],[1948,1386]])plant(x,y,5.9,2.4)
row(1578,1420,1900,1420,11,4.5,1.95)
row(1578,1450,1900,1450,11,4.6,1.95)
row(2013,1234,1998,1435,8,5.7,2.42)
row(2041,1215,2197,1221,9,2.18,1.78)
export const nombrePlantations=sites.length
export const portiquesA11=[[51,-23,-9.25,1],[37,-7.63,5.62,-1]]
const angle=Math.atan2(-.4312,.902)
const local=(x,y)=>[-932+.902*x+.4312*y,-2758-.4312*x+.902*y]
function portique(z,x,y,Y,sign){
 const mid=(y+Y)/2,[X,Q]=local(x,mid)
 if(z.aerial?!z.inView(X,Q,10,10):!z.close(X,Q,z.R+10))return
 const sol=v=>z.z(...local(x,v))
 const top=Math.max(sol(y),sol(Y),sol(mid),sol(mid+3),sol(mid-3))+6.08
 const box=(u,v,b,l,w,h,k)=>z.box(...local(x+u,v),b,l,w,h,k,angle)
 const bar=(u,v,b,U,V,B,r,k)=>z.bar([...local(x+u,v),b],[...local(x+U,V),B],r,k,4)
 const metal=0x9caeb3,edge=0x59707c,ivory=0xf6f7ee
 for(const v of [y,Y]){
  const h=sol(v)
  box(0,v,h-.34,.94,.86,.75,0xabb2ad)
  box(0,v,h+.41,.53,.60,.12,edge)
  box(0,v,h+.5,.4,.34,top-h-.1,metal)
  box(.205,v,h+.5,.046,.2,top-h-.14,edge)
  box(0,v,top-.2,.61,.56,.63,ivory)
  const d=v===y?1:-1
  bar(0,v,top-1.08,0,v+1.24*d,top,.088,metal)
 }
 box(0,mid,top-.09,.52,Y-y+.64,.57,metal)
 for(const dz of [-.09,.49])box(0,mid,top+dz,.66,Y-y+.78,.077,ivory)
 // Les faces sont tournées vers le trafic amont. Les pictogrammes signalent
 // une direction et ne prétendent pas reproduire le libellé de la signalétique.
 for(const [k,v,w]of [[0,sign>0?y+3.1:Y-3.1,3.32],[1,mid+sign*1.72,6.27]]){
  const level=top-.49
  box(.43*sign,v,level,.24,w,1.94,ivory)
  box(.58*sign,v,level+.095,.08,w-.19,1.74,k?0x17538d:0x146858)
  for(const s of [-1,1])box(.25*sign,v+s*w*.32,level+.08,.13,.09,1.75,edge)
  for(const d of k?[-1.42,1.42]:[0]){
   const u=sign*.644,a=v+d,b=level+.92,t=a+(k?0:-.43*sign)
   bar(u,a,b-.47,u,t,b+.47,.085,ivory)
   for(const g of [-1,1])bar(u,t,b+.47,u,t+.33*g+(k?0:.18*sign),b+.14+(k?0:.12*g*sign),.08,ivory)
  }
 }
}
function bush(z,x,y,h,r,k){
 const b=z.z(x,y)-.12,n=7,c=palette[k%6],tip=[x+.14*r,y-.12*r,b+h]
 let a,first
 for(let i=0;i<=n;i++){
  const t=i*Math.PI*2/n+.127*k,d=r*(1+.09*Math.sin(i*3+k))
  const p=i===n?first:[x+d*Math.cos(t),y+d*Math.sin(t),b+h*(.37+.1*Math.sin(t*3))]
  if(i===0)first=p
  else{
   const u=[a[0],a[1],b],v=[p[0],p[1],b]
   z.tri(a,p,tip,color(c,.89+.1*Math.cos(t+2)))
   z.quad(u,v,p,a,color(c,.65+.12*Math.cos(t+2)))
  }
  a=p
 }
}
function nearby(m){
 return Math.abs(m.X+933)<350+Math.hypot(m.w,m.h/(m.cp||1))*.5/m.s&&Math.abs(m.Y+2759)<200+Math.hypot(m.w,m.h/(m.cp||1))*.5/m.s
}
function existing(F,x,y){
 return F.tree?.some(t=>Math.abs(t.X-x)<2.1&&Math.abs(t.Y-y)<2.1)
}
export function berges3D(z){
 const m=z.m
 if(!nearby(m))return
 const old=z.code
 if(z.aerial)z.code=0
 if(m.layers.streets&&m.layers.furniture)for(const p of portiquesA11)portique(z,...p)
 if(m.layers.trees)for(const [x,y,h,r,k] of sites){
  if(z.aerial?!z.inView(x,y,r+1,h+1):!z.close(x,y,z.R+r))continue
  if(existing(z.F,x,y))continue
  if(z.aerial&&(m.s<1.65||h>=3.3))z.crowns.push([x,y,h,r])
  else if(h>=3.3)tree(z,x,y,h,r,k)
  else bush(z,x,y,h,r,k)
 }
 if(z.aerial)z.code=old
}
export function bergesPlan(m,F){
 if(!m.layers.trees||!nearby(m)||m.layers.groundPhoto||m.layers.recorded)return
 const c=m.c
 c.save()
 for(const [x,y,h,r,k] of sites){
  if(existing(F,x,y))continue
  const blob=(dx,dy,R,paint)=>{
   c.fillStyle=paint;c.beginPath();c.arc(x+dx,y+dy,R,0,Math.PI*2);c.fill()
  }
  const teinte=h>=3.3?feuillage(m.saison,x,y):null
  if(teinte===0){hiverPlan(c,x,y,r);continue}
  blob(h*.32,h*.27,r,'#27443535')
  blob(0,0,r,'#'+(teinte||palette[k%6]).toString(16))
  blob(-r*.21,-r*.22,r*.69,'#eaffe82b')
 }
 c.restore()
}

// Sous le calque de voirie, dans le même repère orthophotographique que les
// arbustes. Les places et les bandes PMR déjà cartographiées restent prioritaires.
export function parvisAquaVita(m,F){
 const {layers:L,s,c}=m
 if(s<.19||!nearby(m)||!L.streets||L.photo||L.groundPhoto||L.recorded||L.cutaway)return
 const reach=Math.hypot(m.w,m.h/(m.cp||1))*.5/s
 if(Math.abs(m.X+828)>reach+100||Math.abs(m.Y+2653)>reach+100)return
 c.save()
 c.transform(.25,0,0,.25,-1274,-2943)
 c.lineJoin='round';c.lineCap='butt'
 const area=(outline,col,edge)=>{
  const p=new Path2D(outline)
  c.fillStyle=col;c.fill(p)
  if(edge){c.lineWidth=1.65;c.strokeStyle=edge;c.stroke(p)}
 }
 // Les deux cours septentrionales. Aire de réserve et cour du centre aquatique.
 area('M1422 931 Q1425 916 1450 916 L1554 875 1630 853 Q1655 847 1655 866 L1655 966 1423 966Z','#99a7ae','#828e92')
 area('M1421 972 L1503 972 1502 1068 1420 1048Z','#97a4ad','#7b8b92')
 area('M1424 928 Q1524 878 1630 855 L1638 860 1572 879 1589 945 1576 945 1568 882 1510 904 1514 945 1503 945 1499 906 1448 925Z','#a0bb70','#cdd4bc')
 area('M1556 1054 L1581 1030 1784 1032 Q1826 1040 1851 1065 L1858 1200 1882 1215 1908 1232 1912 1396 1557 1399Z','#9aa8ad','#77878c')
 area('M1852 1072 Q1885 1096 1880 1197 L1855 1197Z M1907 1248 L1924 1244 1923 1380 1912 1392Z','#a1bd76','#d1d9bc')
 // Les terre-pleins restent verts sous les arbres entre les deux files.
 c.fillStyle='#a5c878'
 for(const [x,w] of [[1635,42],[1700,42],[1764,42],[1828,20]]){
  for(const y of [1082,1145,1210])c.fillRect(x,y,w,11)
 }
 for(const x of [1578,1643,1707,1772,1835,1883])c.fillRect(x,1276,x>1800?20:42,12)
 for(const x of [1578,1643])c.fillRect(x,1328,42,12)
 const rows=(x,y,n,width,step,angle=0)=>{
  c.save();c.translate(x,y);c.rotate(angle)
  c.fillStyle='#b4bebe';c.fillRect(0,0,width,n*step)
  if(s>1.3&&!m.moving){
   c.beginPath()
   for(let i=0;i<=n;i++){c.moveTo(0,i*step);c.lineTo(width,i*step)}
   if(width>=38){c.moveTo(width*.5,0);c.lineTo(width*.5,n*step)}
   c.strokeStyle='#fffcdf';c.lineWidth=Math.max(.48,2.4/s);c.stroke()
  }
  c.restore()
 }
 // Les places de la réserve sont indicatives. Les deux accès, les haies et
 // les largeurs de circulation restent libres, y compris au niveau des virages.
 rows(1451,941,4,19.5,10.2,-Math.PI/2)
 rows(1552,894,5,20,10.1,-.04)
 rows(1631,862,9,20,10.2,-.01)
 rows(1424,979,6,19.5,10.4)
 rows(1479,979,8,20,10.2)
 if(!F.street){
  for(const x of [1637,1701,1764,1828]){
   const w=x===1828?20:40
   rows(x,1092,4,w,10.1)
   rows(x+1,1157,5,w,10.05)
  }
  for(const x of [1578,1643,1707,1772,1835,1883]){
   const w=x>=1835?20:40
   rows(x,1247,3,w,10.1)
   if(x<1700){
    rows(x+1,1288,4,w,10.1)
    rows(x+1,1340,5,w,10.1)
   }else rows(x+1,1288,10,w,10.1)
  }
  for(const y of [1090,1153,1213])rows(1570,y+32,4,32,10.2,-Math.PI/2)
 }
 if(L.shadows){
  area('M1423 966 L1507 967 1507 1067 1494 1063 1494 984 1423 978Z','#30425130')
  area('M1422 915 Q1497 885 1572 868 L1655 851 1656 862 1574 881 Q1498 898 1422 929Z','#334d472b')
 }
 // Le disque très clair du giratoire reste minéral. Le pavage à grande
 // échelle du module sols est dessiné ensuite et remplace ce fond.
 for(const [radius,col] of [[67.5,'#817f77'],[66,'#f9f2df'],[63,'#e4d6c5'],[53,'#e8dccb']]){
  c.beginPath();c.arc(1997,1091,radius,0,Math.PI*2);c.fillStyle=col;c.fill()
 }
 if(s>1.3&&!m.moving){
  c.beginPath()
  for(let i=0;i<34;i++){
   const a=i*Math.PI/17,u=Math.cos(a),v=Math.sin(a)
   c.moveTo(1997+53*u,1091+53*v);c.lineTo(1997+64*u,1091+64*v)
  }
  c.strokeStyle='#ab998f80';c.lineWidth=.52;c.stroke()
 }
 c.restore()
}
