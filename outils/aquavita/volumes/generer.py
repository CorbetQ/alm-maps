"""Toitures déduites, sans substitution aux maillages LiDAR. Python 3, Shapely 2.2."""
from pathlib import Path
import base64,csv,gzip,io,json,pickle,sys,struct
from collections import Counter
import numpy as np
import shapely as sh
from shapely.affinity import affine_transform

root=Path(__file__).resolve().parents[3]
atlas=root/'app/src/main/assets/atlas'
docs=root/'docs/aquavita'
communes=json.loads((root/'docs/saint-aubin/controle/bilan.json').read_text())['communes']
# Les 41 emprises documentées dans la galerie de Saint-Aubin ont leur propre scène.
dedies={20856644,21066986,20718025,21066710,21066544,20718243,21066858,21066210,21322691,
 12256577,21067047,20716255,21067573,21322595,21066714,20719068,20715700,21322599,21066468,
 20718287,21066628,20720209,20720212,20720210,20720211,20720216,20720217,20714612,20720219,
 20720220,20720213,20720222,20720214,20720218,20720215,20720223,20720224,20720221,12253753,
 12253830,20719373}
def batiments(cache):
    # Fichiers locaux de mesures.py, jamais des fichiers externes.
    for file in sorted(cache.glob('81*.pkl')):
        for row in pickle.loads(file.read_bytes())[1]:
            if row[5]=='bdtopo' and row[0] not in dedies:yield row

terrain=atlas/'data/terrain'
grilles=json.loads((terrain/'terrain.json').read_text())
dalles={}
def sol(x,y):
    for name,p in reversed(grilles.items()):
        u=(x-p['x'])/p['step'];v=(y-p['y'])/p['step']
        if not (0<=u<p['width']-1 and 0<=v<p['height']-1): continue
        a=int(u)//p['cw'];b=int(v)//p['ch']
        src=terrain/f"{name}-{b*p['nx']+a}.bin"
        if src not in dalles:
            width=min(p['cw']+1,p['width']-a*p['cw'])
            dalles[src]=np.frombuffer(gzip.decompress(src.read_bytes()),'<i2').reshape(-1,width).cumsum(axis=0)*.1
        z=dalles[src];u-=a*p['cw'];v-=b*p['ch']
        i,j=int(u),int(v);u-=i;v-=j
        return float(np.array([1-v,v])@z[j:j+2,i:i+2]@np.array([1-u,u]))
    raise ValueError((x,y))

def profil(i,p,shape,length,width,obs,sol,px,xy,rot,center):
    h=max(.55,p['h']);e=p.get('e',0);usage=p['u'];nat=p['n']
    agricole=usage=='Agricole' or nat=='Serre'
    hall=agricole or usage in ('Industriel','Sportif') or nat.startswith('Industriel')
    niveaux=max(1,e);n=1;mode='typologie'
    z=obs[:,2].astype(float)-sol
    # Une grande emprise de plusieurs niveaux peut avoir un égout très bas.
    # Les retours au sol et les pointes végétales ne suffisent jamais à la relever.
    if e>=4 and len(z)>=80:
        bas,med,haut=np.percentile(z,[20,50,80])
        if med>h+3 and 2.5*e<med<3.45*e and haut-bas<1.3:
            h=med;mode='niveau MNS'
    if nat=='Serre':
        n=max(1,round(width/(7.3 if h<=2.1 else 6.2)))
        if i==21322401:n=8
        t='tunnel' if h<=2.1 else 'chapelles'
        return t,h,min(width/n*.25,1.9 if t=='tunnel' else 1.15),n,mode
    if nat in ('Silo','Tour, donjon'):return 'pavillon',h,min(width*.32,3.8),1,mode
    if nat=='Tribune':
        if len(z)>200 and np.percentile(z,85)-np.percentile(z,15)<1:
            h=float(np.median(z))-.32;mode='niveau MNS'
        return 'auvent',h,.64,1,mode
    # Confronter les profils simples à toutes les cellules intérieures. Même
    # avec accord, le nombre de pans et les débords restent hypothétiques.
    if len(z)>=20 and width>=2 and mode=='typologie':
        system=np.column_stack((px,np.ones(len(px))))
        loc=np.column_stack((obs[:,:2],np.ones(len(z))))@np.linalg.lstsq(system,xy,rcond=None)[0]
        u,v=((loc-center)@rot).T
        masque=sh.contains_xy(shape.buffer(-.44),u,v)
        z=z[masque];v=v[masque]
        if len(z)>=12:
            bas,med,haut=np.percentile(z,[15,50,85])
            if abs(med-h)<1.9 and haut-bas<.47 and p['m2']>=40:
                return 'acrotère',max(.65,med-.14),.2,1,'plateau MNS'
            if abs(med-h)<4 and med>h-.4 and haut-bas>.42:
                opts=[]
                for name,xx in [('deux pans',1-abs(v*2/width)),('appentis',v/width+.5),('appentis inversé',.5-v/width)]:
                    k,b=np.polyfit(xx,z,1)
                    if .35<k<min(width*.58,5.6) and abs(b-h)<1.55 and b>.75:
                        err=np.abs(z-k*xx-b)
                        opts.append((np.percentile(err,75),name,k,b))
                if opts:
                    err,name,k,b=min(opts)
                    if err<min(.39,k*.24):return name,b,k,1,'pente MNS'
    if niveaux>=3 or usage=='Commercial et services' and p['m2']>=45 or len(sh.get_parts(shape))>1 or shape.area<width*length*.55 and width>3:
        return 'acrotère',h,.2,1,mode
    if hall and width>4:
        n=max(1,round(width/(11 if agricole else 20)))
        if i==20717092:n=3
        if width>24 and not agricole and h>8:return 'acrotère',h,.26,1,mode
        return 'halles',h,min(width/n*.115,2.4),n,mode
    if width<2.1 or p['m2']<9 or usage=='Annexe' and width<3.6:
        return 'appentis',h,max(.05,min(.46,width*.135)),1,mode
    if p['m2']>80 and length<width*1.7 and shape.area>.84*width*length:
        return 'croupes',h,min(width*.29,3.8),1,mode
    return 'deux pans',h,min(width*(.39 if nat in ('Eglise','Château') else .24),3.7),1,mode


# Calages particuliers. Les coupes sont définies en mètres dans le cadre
# principal des emprises et s'arrêtent aux contours, y compris les patios.
# Ces plateaux et ces lignes de faîtage interprètent des groupes de cellules.
axes={44280386:(.819189,.573524),21066309:(-.87168,-.49007),
      44962128:(.396048,.918230),44961999:(-.846666,-.532125)}
def gradins(i,shape):
    segments=[]
    def line(*points):segments.append(sh.LineString(points))
    def box(*bounds):segments.append(sh.box(*bounds).boundary)
    if i==44280386:
        # Deux ailes et un retour de cour. Cages et acrotères sont interprétés.
        boxes=[(-50,16,-16,45,14.95),(-50,-18,-9,6,17.65),(-50,6,-17,16,17.65),
               (-9,-23,12.6,6,28.35),(-9,-47,30,-23,22.95),(21,-12,45,26.8,20.36)]
        boxes[:0]=[(-27,4,-23,9,19.65),(-23,19,-19,23,17.15),(3,-29,7,-25,25),
                    (3,-6,8,0,30.55),(22,5,25,11,22.9)]
        for x,y,u,v,_ in boxes:box(x,y,u,v)
        def height(x,y):
            h=next((z for a,b,c,d,z in boxes if a<x<c and b<y<d),1.38)
            return lambda u,v:h
    if i==21066309:
        boxes=[(-70,6,-36.5,26,9.3),(-32,47.5,34,65,6.1),(44,-40,70,-8,5.4),
               (21.5,-51,70,-4.7,9.35),(-37,23,21.5,34,12.85),(-37,-34,21.5,-25,12.8)]
        for x,y,u,v,_ in boxes:box(x,y,u,v)
        def height(x,y):
            h=next((z for a,b,c,d,z in boxes if a<x<c and b<y<d),12.28)
            return lambda u,v:h
    if i==44962128:
        # Deux ailes hautes et corps bas. Les hausses de 3 m sont estimées.
        line((6.4,9.1),(8.2,-3.5),(10,-30));line((6,12),(4,30))
        line((-51,12),(-42,12),(-26,-3.5),(1,1.3),(8.2,-3.5))
        line((-42,12),(-43,25));line((-26,-3.5),(-29,-14))
        line((-26,-3.5),(-23.5,3.2),(-22,6));line((1,1.3),(6.4,9.1),(5,30))
        line((8.2,-3.5),(6,2),(55,9))
        line((5,8),(44,14.5),(55,9));line((44,14.5),(51,25))
        line((-42,12),(-54,12))
        def height(x,y):
            if y<.15*x+.95 and (x>7.5-.16*y or x>-.5 and y<-10):return lambda u,v:1.72
            if x>7.5-.16*y:return lambda u,v:13.05+max(0,3.22-.46*max(abs(v-7.15-.167*u),u-44))
            def roof(u,v):
                s=sh.distance(sh.Point(u,v),spine)
                return 17.68+max(0,3.46-.49*s)
            spine=sh.LineString([(-42,12),(-26,-3.5),(1,1.3)])
            return roof
    if i==44961999:
        line((-50,-8),(-20,-6),(-20,1),(17,3),(29,-10),(29,-25))
        line((-50,-.4),(-34,.1),(-20,1.2),(-20,1))
        line((-20,1.2),(-20,20));line((-34,.1),(-43,9));line((-34,.1),(-44,-8))
        line((-20,1),(-14,8),(22,10),(32,-.7),(36,-7))
        line((-14,8),(-21,15));line((22,10),(17,3));line((22,10),(26,20))
        line((32,-.7),(45,0))
        def height(x,y):
            if (x<-20 and y<.0667*x-4.666) or (x>=-20 and y<.0541*x+2.081 and y<-1.0833*x+21.416):return lambda u,v:1.94
            spine=sh.LineString([(-34,.1),(-20,1.2)]) if x<-20 else sh.LineString([(-14,8),(22,10),(32,-.7)])
            return lambda u,v:17.1+max(0,3.15-.45*sh.distance(sh.Point(u,v),spine))
    pieces=sh.get_parts(sh.polygonize([sh.union_all([shape.boundary,*segments])]))
    return [(g,height(*g.representative_point().coords[0])) for g in pieces if g.area>.00001 and shape.contains(g.representative_point())]

def mesh(row):
    i,c,p,rings,px,_,g,_,_,obs=row
    poly=sh.symmetric_difference_all([sh.make_valid(sh.Polygon(r)) for r in rings])
    rect=sh.oriented_envelope(poly)
    corners=np.array(rect.exterior.coords)
    edges=np.diff(corners,axis=0);lens=np.linalg.norm(edges,axis=1)
    L,W=lens.max(),lens.min()
    center=corners[:4].mean(0)
    if not g:g=sol(*center)
    a,b=edges[lens.argmax()]/L
    if i in axes and np.dot([a,b],axes[i])<0:a,b=-a,-b
    rot=np.array([[a,-b],[b,a]])
    shape=affine_transform(poly,[a,b,-b,a,*(-center@rot)])
    kind,h,r,n,mode=profil(i,p,shape,L,W,obs,g,px,np.vstack(rings),rot,center)
    cuts=[shape]
    if kind=='acrotère' or kind=='pavillon':
        margin=min(.27,W*.08) if kind=='acrotère' else W*.39
        inside=shape.buffer(-margin,join_style='mitre')
        if inside.is_empty:
            kind='appentis';r=.13
        else:
            cuts=[shape.difference(inside),inside]
            base=inside.buffer(.00001)
            def zz(x,y):return h+r*int(sh.contains_xy(base,x,y)==(kind=='pavillon'))
    if kind=='croupes':
        wing=min(W*.44,L*.32);s=L*.5-wing
        def intersect(coords):return shape.intersection(sh.Polygon(np.array(coords)*1.002))
        cuts=[]
        for d in (-1,1):
            cuts.append(intersect([(-s,0),(s,0),(L/2,d*W/2),(-L/2,d*W/2)]))
            cuts.append(intersect([(s*d,0),(d*L/2,-W/2),(d*L/2,W/2)]))
        def zz(x,y):return h+r*max(0,min(1-abs(y)*2/W,(L*.5-abs(x))/wing))
    elif kind in ('appentis','appentis inversé','auvent'):
        def zz(x,y):return h+r*(.5+y/W*(-1 if kind=='appentis inversé' else 1))
    elif kind in ('tunnel','halles','chapelles','deux pans'):
        divisions=n*(8 if kind=='tunnel' else 2)
        cuts=[shape.intersection(sh.box(-L,-W if k==0 else W*(k/divisions-.5),L,W if k==divisions-1 else W*((k+1)/divisions-.5))) for k in range(divisions)]
        def zz(x,y):
            t=abs(((y/W+.5)*n)%1*2-1)
            return h+r*((1-t*t)**.62 if kind=='tunnel' else 1-t)
    elif kind=='pavillon' and len(cuts)==1:raise ValueError(i)
    if i in axes:
        pieces=gradins(i,shape);mode='paliers MNS'
        kind='ailes à croupes' if i in (44962128,44961999) else 'terrasses étagées'
    else:pieces=[(c,zz) for c in cuts]
    xyz={};faces=[];area=0
    for part,profile in pieces:
        for tri in sh.get_parts(sh.constrained_delaunay_triangles(part)):
            pts=np.array(tri.exterior.coords)[:3]
            xy=np.rint((pts@rot.T+center)*1000).astype(int).tolist()
            (x,y),(u,v),(s,t)=xy;det=(u-x)*(t-y)-(v-y)*(s-x)
            if abs(det)<21:continue
            area+=abs(det)/2e6
            idx=[]
            for (x,y),(u,v) in zip(xy,pts):
                z=round(profile(u,v)*100)
                k=(x,y,z if i in axes else 0)
                if k not in xyz:xyz[k]=(len(xyz),z)
                idx.append(xyz[k][0])
            faces.append(idx if det>0 else idx[::-1])
    assert faces and abs(area-poly.area)<max(.012,.002*poly.area),(i,kind,area,poly.area)
    vertices=[(x,y,z) for (x,y,_),(j,z) in xyz.items()]
    raw=struct.pack('<hHH',round(g*100),len(vertices),len(faces))
    raw+=b''.join(struct.pack('<iih',*v) for v in vertices)+b''.join(struct.pack('<HHH',*f) for f in faces)
    return base64.b64encode(raw).decode(),[i,communes[c]['code'],p['m2'],*center.round(2),p['h'],round(g,2),len(obs),mode,kind,n,min(v[2] for v in vertices)/100,max(v[2] for v in vertices)/100,len(vertices),len(faces)]

if __name__=='__main__':
    data={};rows=[]
    for row in batiments(Path(sys.argv[1])):
        encoded,stats=mesh(row)
        data[row[0]]=encoded;rows.append(stats)
    assert len(data)==len(rows)==7714
    (atlas/'profils-estimes.js').write_text('// IGN, Licence Ouverte 2.0 • outils/aquavita/volumes/generer.py\nexport const profils='+json.dumps(data,sort_keys=True,separators=(',\n',':'))+'\n')
    text=io.StringIO()
    w=csv.writer(text,delimiter=';')
    w.writerow('id_bdtopo insee surface_m2 x_m y_m reference_m sol_m points mode forme travees bas_m haut_m sommets triangles'.split())
    w.writerows(sorted(rows))
    (docs/'volumes.csv.gz').write_bytes(gzip.compress(text.getvalue().encode(),mtime=0))
    for k in [8,9]:print(Counter(v[k] for v in rows))
    for k in [7,13,14]:print(sum(v[k] for v in rows))
