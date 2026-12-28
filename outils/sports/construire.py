"""Générer le modèle léger et les tables d’audit des surfaces sportives."""
from geometry import *
import csv
from collections import defaultdict
from scipy.spatial import cKDTree
data=national()
dico={'terrain-de-football':'foot','terrain-de-rugby':'rugby','terrain-de-handball':'hand','terrain-de-volley-ball':'volley',
      'terrain-de-petanque':'boules','court-de-tennis':'tennis','terrain-de-basket-ball':'basket','multisports-city-stades':'multi',
      'terrain-de-beach-volley':'beach','piste-de-padel':'padel','terrain-de-foot-5x5':'foot','skatepark':'skate','carriere':'cheval',
      'bassin-sportif-de-natation':'bassin','bassin-ludique-de-natation':'bassin','stade-d-athletisme':'anneau'}
index=cKDTree([[r['x'],r['y']]for r in data])
def assoc(c,kind,lim):
    result=[]
    for i in index.query_ball_point(c,lim):
        p=data[i]
        if p['equip_nature']not in ('Découvert','Découvrable','Extérieur couvert','Site artificiel'):continue
        genre=dico.get(p['type_slug'])
        if not genre or kind!=genre and kind!='terrain':continue
        result.append((math.hypot(p['x']-c[0],p['y']-c[1]),i))
    if result:return data[min(result)[1]]
d=osm()
g=list(national_map())
pics={p.stem:json.loads(p.read_text())for p in cache.glob('E*.json')}
ptree=cKDTree([[r['x'],r['y']]for r in pics.values()])
pkeys=list(pics)
def pic(c):
    dist,j=ptree.query(c,p=np.inf)
    return pkeys[j] if dist<162 else None
def write(name,fields,rows):
    with (DOC/(name+'.csv')).open('w',encoding='utf-8',newline='')as f:
        out=csv.writer(f,lineterminator='\n');out.writerow(fields.split());out.writerows(rows)
def norm(p):
    coords=np.array(p)
    return coords.round(2).tolist()
def make(k,o,poly,lanes=0):
    c,L,W,a=rect(poly)
    angle=a
    raw=o['t']
    limit=14 if L<40 else min(39,L*.32)
    match=assoc(c,k,limit)
    if k=='terrain'and match:k=dico[match['type_slug']]
    surf=raw.get('surface','')
    if L<.9 or W<.52:return
    frac=poly.area/(W*L)
    # Un champ de jeu est inscrit à l’intérieur de la zone de dégagement.
    length,width=L-.16,W-.16
    if k in ('basket','hand','tennis','padel','multi','rugby','foot','volley','beach','hockey'):
        if frac<.81 or W<3.3 or L<6 or L>150 or W>94:
            k='terrain'
        else:
            dims={'basket':(28,15),'tennis':(23.77,10.97),'padel':(20,10),'hand':(40,20),
                  'foot':(105,68),'rugby':(100,68),'volley':(18,9),'beach':(16,8),'hockey':(91.4,55)}
            if k in dims:
                x,y=dims[k]
                if match and k in ('foot','rugby','basket','hand'):
                    u,v=match['equip_long']or 0,match['equip_larg']or 0
                    if .72*L<=u<=L+.9 and .72*W<=v<=W+.9 and .45<v/u<.83 and u<=x*1.1:x,y=u,v
                if k=='foot'and L>112 and x>110:x,y=105,68
                length,width=min(length,x),min(width,y)
            if k=='basket'and L<20 and W>10:k='demi'
    if k=='bassin':
        # Les bassins de loisirs ne reçoivent pas de lignes de nage.
        if o['id']=='w432809691':
            # L'extension d'accès au nord n'entre pas dans la largeur des lignes.
            c=np.array([-985.135,-2650.30]);angle=0
            length=49.75;width=20.89;lanes=8
        if o['id']in ('w134916358','w134829674'):lanes=5
    if k=='anneau':
        lanes=lanes or (8 if o['id'].endswith(('874222','848406')) else 6 if W>79 else 3)
    if k=='sprint':lanes=lanes or max(2,min(8,round(W/1.22)))
    if k=='terrain'and W>70 and L>125 and raw.get('sport')=='athletics':return
    shape=poly.simplify(.13,preserve_topology=True)
    loc=local_coords(np.array(shape.exterior.coords)[:-1],c,angle)
    return dict(id=o['id'],k=k,c=c,l=L,w=W,a=angle,u=length,v=width,r=norm(loc.ravel()),surface=surf,
                n=lanes,city=o['city'],img=pic(c),m=match,poly=poly,frac=frac)
def local_coords(arr,c,a):
    cs,sn=math.cos(a),math.sin(a)
    return (arr-c)@np.array([[cs,-sn],[sn,cs]])
def point(k,o,c,l,w,a=0):
    return dict(id=o['id'],k=k,c=c,l=l,w=w,a=a,u=l,v=w,r=[],surface='',n=0,city=o['city'],img=pic(c),m=None,poly=s.Point(c))
def open_path(o,k):
    line=s.LineString(o['p']).simplify(.24)
    if line.length<2:return
    c=np.array(line.centroid.coords[0])
    obj=point(k,o,c,2*max(np.linalg.norm(np.array(line.coords)-c,axis=1)),2)
    obj['r']=norm((np.array(line.coords)-c).ravel())
    obj['surface']=o['t'].get('surface','')
    return obj
sports={'soccer':'foot','tennis':'tennis','volleyball':'volley','beachvolleyball':'beach','basketball':'basket',
        'handball':'hand','multi':'multi','rugby_union':'rugby','rugby_league':'rugby','table_tennis':'table',
        'hockey':'hockey','padel':'padel','boules':'boules','equestrian':'cheval','skateboard':'skate','athletics':'terrain'}
rows=[]
def push(v):
    if v:rows.append(v)
for o in d:
    t=o['t'];p=o['p'];k=t.get('leisure');sp=t.get('sport','');c=np.array(p[0])
    if t.get('indoor')=='yes'or t.get('building')or t.get('covered')=='yes':continue
    if k=='fitness_station':
        if len(p)<3:
            code=t.get('fitness_station')
            v=point('fitness',o,c,2,1.4)
            v['surface']=code or ''
            push(v)
        continue
    if k=='pitch'and len(p)<3:
        if sp=='table_tennis':push(point('table',o,c,2.74,1.525))
        continue
    if k=='track'and len(p)>1:
        if p[0]!=p[-1]or 'horse' in sp or 'cycling'in sp or 'bmx'in sp:
            push(open_path(o,'hippique' if 'horse'in sp else 'cycle'));continue
    if len(p)<4 or p[0]!=p[-1]:continue
    poly=s.Polygon(p)
    if not poly.is_valid or poly.area<.5:continue
    if k=='pitch':
        kind='multi' if ';' in sp and not 'cycling'in sp else sports.get(sp,'terrain')
        push(make(kind,o,poly))
    elif k=='swimming_pool'and poly.area>110 and t.get('access')not in ('no','private'):
        push(make('bassin',o,poly))
    elif k=='track':
        c,L,W,a=rect(poly)
        if W>15 and L>75:push(make('anneau',o,poly,3 if W<74 else 4))
        elif W>=2:push(make('sprint'if W<12 else 'piste',o,poly,int(t.get('lanes',0))))
    elif t.get('golf')in ('bunker','green','tee','fairway','rough','driving_range'):push(make(t['golf'],o,poly))
# Les tracés OSM les plus fins priment sur un complexe qui englobe plusieurs terrains.
def shape_index():
    return s.STRtree([r['poly']for r in rows])
tree=shape_index()
ign_refs={}
for o in g:
    p=s.Polygon(o['p']).buffer(0)
    if p.geom_type!='Polygon' or p.area<5:continue
    c,L,W,a=rect(p)
    kind={'Piste de sport':'anneau'if W>30 else 'sprint','Terrain de tennis':'tennis',
          'Bassin de natation':'bassin','Carrière équestre':'cheval'}.get(o['t']['nature'],'terrain')
    if L>450:kind='hippique'
    found=[]
    for i in tree.query(p):
        r=rows[i]
        if (kind in ('anneau','sprint','hippique'))!=(r['k']in ('anneau','sprint','hippique')):continue
        v=r['poly']
        if v.area>.01 and p.intersection(v).area>.29*min(p.area,v.area):found.append(r['id'])
    if found:
        ign_refs[o['id']]=' '.join(sorted(found));continue
    obj=make(kind,o,p)
    if not obj:continue
    if kind=='hippique':obj=open_path(o,kind)
    if obj['k']=='terrain' and o['t']['nature']=='Grand terrain de sport' and L>78 and .45<W/L<.76 and obj['frac']>.93:
        ref=assoc(c,'foot',65)
        if ref:
            obj=make('foot',o,p)
            obj['m']=ref
    if obj['k']=='terrain' and not obj['m']:continue
    if kind=='tennis'and not obj['m'] and not assoc(c,'tennis',36):continue
    if obj['k']=='bassin'and not assoc(c,'bassin',45):continue
    ign_refs[o['id']]=o['id']
    push(obj)
# Ajouter les mâts de projecteurs relevés à moins de 16 mètres d'une surface.
tree=shape_index()
for o in d:
    if o['t'].get('tower:type')!='lighting':continue
    c=np.array(o['p'][0]);i=tree.nearest(s.Point(c))
    r=rows[i]
    if r['poly'].distance(s.Point(c))<16 and r['k']in ('foot','rugby','terrain','tennis','multi','anneau','hand','basket'):
        v=point('projecteur',o,c,1,1,math.atan2(*(r['c']-c)[::-1]))
        push(v)
print('genres',len(rows),Counter(o['k']for o in rows),len(set(o['city']for o in rows)),Counter(o['k']for o in rows if o['id'].startswith('TERR')))
print('images',len(pics),sum(o['img'] is not None for o in rows),'matches',sum(o['m'] is not None for o in rows))
