"""Qualifier les teintes et publier les données compactes et leurs index."""
from construire import *
from PIL import Image
from shapely.geometry.polygon import orient

def shades():
    groups=defaultdict(list)
    for r in rows:
        key=r['img']
        if key and r['k']in ('terrain','basket','demi','hand','tennis','foot','rugby','multi','padel','sprint','skate','cheval','boules'):groups[key].append(r)
    for key,group in groups.items():
        ref=pics[key]
        img=Image.open(cache/(key+'.jpg'))
        img.draft('RGB',(374,374))
        im=np.asarray(img)
        for r in group:
            # Grille régulière au centre pour éviter les haies et la peinture périphérique.
            a=r['a'];u,v=np.meshgrid(np.linspace(-.38,.38,11)*r['l'],np.linspace(-.38,.38,9)*r['w'])
            x=r['c'][0]-ref['x']+u*math.cos(a)-v*math.sin(a)
            y=r['c'][1]-ref['y']+u*math.sin(a)+v*math.cos(a)
            h,w=im.shape[:2]
            mask=(np.abs(x)<169)&(np.abs(y)<169)
            red,green,blue=np.median(im[(h*(.5+y[mask]/340)).astype(int),(w*(.5+x[mask]/340)).astype(int)],axis=0)
            r['hue']='brique'if red>green+14 and red>blue+14 else 'vert'if green>red+6 and green>blue else 'bleu'if blue>red+14 else 'sable' if red>blue+18 else 'gris'
def buildings():
    source=json.loads((cache/'salles.json').read_text())
    seats=[]
    halls=[]
    doc=[]
    ignore={44282390,44284109,19576128,44284210,44284433}
    for r in source:
        v=s.Polygon(r['p']).buffer(0)
        if not v.area or v.geom_type!='Polygon':continue
        c,L,W,a=rect(v)
        x,y=c
        code=city(*ll(*c))
        if not code:continue
        id=r['id'];p=r['props'];h=p['h']
        label='volume conservé'
        matches=[data[i]for i in index.query_ball_point(c,min(112,L*.86))if data[i]['equip_nature']in ('Intérieur','Découvrable','Extérieur couvert') and v.distance(s.Point(data[i]['x'],data[i]['y']))<5]
        if id==44640694:label='coupole Tournesol'
        elif id in ignore:label='gradins Kopa'
        elif p['n']=='Tribune':
            # Orienter la face ouverte vers l’aire de jeu la plus proche.
            target=min((r for r in rows if r['k']in ('foot','rugby','anneau','multi','tennis','cheval')and r['l']>18),key=lambda q:np.linalg.norm(q['c']-c))
            u,w=local_coords(np.array([target['c']]),c,a)[0]
            if abs(w)>abs(u)*.55 and 8<abs(w)<135 and L>12 and 4<W<25 and v.area>.77*L*W:
                if w<0:a+=math.pi
                seats.append([id,*norm(c),round(a,5),round(L,1),round(W,1),round(h,1)])
                label='gradins orientés'
        elif L>=17 and W>=9 and h>3.6 and matches:
            # Au droit du plus long pan de façade dégagé. Les équipements d’intérieur
            # restent rattachés au volume réel sans dessiner un second terrain dessus.
            q=np.array(orient(v,sign=1).exterior.coords)
            d=np.diff(q,axis=0);j=np.argmax(np.linalg.norm(d,axis=1));direction=d[j]
            length=np.linalg.norm(direction)
            if length>10 and id not in (3786220,):
                water=any(a['equip_type_famille']=='Bassin de natation' for a in matches)
                pt=(q[j]+q[j+1])*.5
                halls.append([id,*norm(pt),round(math.atan2(*direction[::-1]),5),round(length,1),h,int(water)])
                label='brise-soleil aquatique'if water else 'brise-soleil de salle'
        doc.append([id,code,cities[code],p['n'],label,*np.round(ll(x,y),7),h,' '.join(sorted(a['equip_numero']for a in matches)),pic(c)])
    print('tribunes',seats)
    print('salles',len(halls),Counter(r[4]for r in doc))
    write('batiments','id insee commune type intervention longitude latitude hauteur_m rapprochements_data_es orthophoto',doc)
    return seats,halls
def dump():
    DOC.mkdir(parents=True,exist_ok=True)
    seats,halls=buildings()
    order=['hippique','cycle','rough','fairway','driving_range','bunker','green','tee','terrain','anneau','piste','sprint']
    rows.sort(key=lambda r:(order.index(r['k'])if r['k'] in order else len(order),r['id']))
    def entry(r):
        return [r['id'],r['k'],*norm(r['c']),round(r['a'],5),*norm([r['l'],r['w'],r['u'],r['v']]),r['n'],r.get('hue',''),r['surface'],r['r']]
    def fmt(items):return '[\n '+',\n '.join(json.dumps(a,ensure_ascii=False,separators=(',',':'))for a in items)+'\n]'
    js='// © contributeurs OpenStreetMap ODbL 1.0, IGN et ministère des Sports LO 2.0. Voir docs/sports.\n'
    js+='export const aires='+fmt(map(entry,rows))+'\nexport const gradins='+fmt(seats)+'\nexport const salles='+fmt(halls)+'\n'
    (A/'sites-sportifs.js').write_text(js)
    def audit(r):
        ref=r['m']or {}
        return [r['id'],r['city'],cities[r['city']],r['k'],*np.round(ll(*r['c']),7),*norm([r['l'],r['w'],r['u'],r['v']]),r['n'],r['surface'],r.get('hue',''),r.get('img'),ref.get('equip_numero'),ref.get('inst_nom')]
    write('aires','id insee commune modele longitude latitude emprise_l emprise_b jeu_l jeu_b couloirs surface_osm estimation_couleur orthophoto data_es installation_proche',map(audit,rows))
    write('data-es','equipement installation insee commune site nom type nature longueur largeur surface_sol',
        ([r[k]for k in ('equip_numero','inst_numero','new_code','new_name','inst_nom','equip_nom','equip_type_name','equip_nature','equip_long','equip_larg','equip_sol')]for r in data))
    write('terrains-ign','cleabs insee nature precision_planimetrique_m correspondances',
        ([r['id'],r['city'],r['t']['nature'],r['t']['precision_planimetrique'],ign_refs.get(r['id'],'')] for r in g))
    cameras={p.stem:json.loads(p.read_text())for p in cache.glob('I*.json')}
    write('vues','reference type longitude latitude auteur licence date sha256 url',
        ([k,'Panoramax'if k.startswith('I')else'BD ORTHO',*np.round(ll(v['x'],v['y']),7),v['author'],v['license'],v.get('date',''),v['sha256'],v['url']]for k,v in sorted({**pics,**cameras}.items())))
    print('vues',len(pics),len(cameras),len({v['url']for v in cameras.values()}),sum('hue'in r for r in rows))
    write('communes','insee commune data_es aires_modelisees aires_vue_ign batiments_sportifs',
          ([k,v,sum(r['new_code']==k for r in data),sum(r['city']==k for r in rows),sum(r['city']==k and bool(r.get('img'))for r in rows),
           sum(r[1]==k for r in list(csv.reader((DOC/'batiments.csv').open()))[1:])]for k,v in cities.items()))
if __name__=='__main__':
    shades()
    dump()
