"""Recherche locale des vues et vérification de leur fiche STAC originale."""
from collecter import *
import csv,sys,gzip,io
from pathlib import Path
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
work=Path(sys.argv[1])
photos=work/'photos';photos.mkdir(exist_ok=True)
users=work/'users';users.mkdir(exist_ok=True)
def load():
    with (work/'all.csv').open() as f:return list(csv.reader(f,delimiter=';'))
def fiche(id):
    fn=users/(id+'.json')
    if fn.is_file():return json.loads(fn.read_text())
    for k in range(2):
        try:
            r=requests.get('https://api.panoramax.xyz/api/users/'+id,timeout=12);r.raise_for_status()
            v=r.json();fn.write_bytes(r.content)
            return v
        except requests.RequestException:time.sleep(.6)
def acteurs():
    ids=[u[0]for u in json.load(open(work/'users.json')) if u[0]]
    with cf.ThreadPoolExecutor(4)as pool:
        for i,k in zip(ids,pool.map(fiche,ids)):
            if k:print(i,k['label'])
            else:print(i,'indisponible')
def telecharger(v):
    pid=v['id']
    jpg=photos/(pid+'.jpg');src=photos/(pid+'.json')
    if jpg.is_file()and src.is_file():return True
    for k in range(2):
        try:
            if not src.is_file():
                r=requests.get('https://api.panoramax.xyz/api/pictures/'+pid,timeout=12)
                r.raise_for_status();q=r.json();assert q['id']==pid;src.write_bytes(r.content)
            q=json.load(open(src));link=q['assets']['sd']['href']
            if not link.startswith('https://'):continue
            local=Path('/workspace/v8/pano')/(pid+'.jpg')
            if local.is_file():jpg.write_bytes(local.read_bytes());return True
            r=requests.get(link,timeout=20);r.raise_for_status()
            im=Image.open(io.BytesIO(r.content));im.verify()
            jpg.write_bytes(r.content);time.sleep(.2);return True
        except Exception as e:
            if k:print('échec',pid,str(e)[:72])
            time.sleep(.6)
    return False
def selection():
    a=load();xy=np.array([(float(r[1]),float(r[2]))for r in a]);tree=cKDTree(xy)
    commandes=[]
    def choisir(label,x,y,dir=None,typ='',ref='',limit=65):
        ids=tree.query_ball_point([x,y],limit)
        scores=[]
        for i in ids:
            row=a[i];xx,yy=xy[i];distance=math.hypot(x-xx,y-yy)
            if distance<4 or not row[4]: continue
            an=math.degrees(math.atan2(x-xx,yy-y))%360;da=abs((an-float(row[4])+180)%360-180)
            if da>44 and row[5]!='equirectangular':continue
            delta=0 if dir==None else abs((an-dir+180)%360-180)
            if delta>47:continue
            if any(math.hypot(v['x']-xx,v['y']-yy)<12 for v in commandes):continue
            scores.append((abs(distance-16)+delta*.68+da*.036+(2026-int(row[3][:4]))*.85,i,an))
        if not scores: return
        _,i,an=min(scores);r=a[i]
        commandes.append(dict(id=r[0],x=float(r[1]),y=float(r[2]),nom=label,cap=round(an,2),cible=[float(x),float(y)],type=typ,ref=ref))
    axes=json.load(gzip.open(data/'ouvrages.bin'))
    for tag in ['tunnel','covered','cut']:
        for r in axes:
            if r['kind']!=tag:continue
            for i,j in [(0,1),(-1,-2)]:
                x,y=r['xy'][i];u,v=r['xy'][j]
                choisir(r.get('name')or r.get('ref')or str(r['id']),x,y,math.degrees(math.atan2(u-x,y-v))%360,tag,r['id'],90)
    for c in cities:choisir(c['name'],*local(*c['center']),typ='centre',ref=c['code'],limit=140)
    return commandes
def photoslot(commands,name):
    (work/(name+'.json')).write_text(json.dumps(commands,ensure_ascii=False))
    print(name,len(commands),flush=True)
    with cf.ThreadPoolExecutor(5)as pool:
        for i,ok in enumerate(pool.map(telecharger,commands)):
            if i%12==0:print('progression',i,ok,flush=True)
if __name__=='__main__':
    if sys.argv[2]=='auteurs':acteurs()
    if sys.argv[2]=='ouvrages':photoslot(selection(),'ouvrages')
