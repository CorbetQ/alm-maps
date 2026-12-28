"""Télécharger les positions publiques des photos, sans les images elles-mêmes."""
import argparse,json,math,threading,requests,time,concurrent.futures as cf
from pathlib import Path
import numpy as np
import shapely as sh
root=Path(__file__).resolve().parents[3]
data=root/'app/src/main/assets/atlas/data'
cities=json.loads((data/'territoire.json').read_text())['cities']
R=6378137*math.cos(math.radians(47.47))
X=R*math.radians(-.555)
Y=-R*math.asinh(math.tan(math.radians(47.47)))
length=2*math.pi*R
def local(lon,lat):return R*np.radians(lon)-X,-R*np.arcsinh(np.tan(np.radians(lat)))-Y
def geo(x,y):return np.degrees((x+X)/R),np.degrees(np.arctan(np.sinh(-(y+Y)/R)))
def footprint(city):
    return sh.union_all([sh.make_valid(sh.Polygon(np.column_stack(local(*np.array(r).T)))) for r in city['border'] if len(r)>2])
def limits():
    polygons=[footprint(c) for c in cities]
    return polygons,sh.union_all(polygons)
def keys():
    _,zone=limits();zone=zone.buffer(65)
    a,b,c,d=zone.bounds;size=length/32768
    tiles={}
    targets=[(0,0),(-543,-120),(-1050,-2670),(2580,-3200),(-5300,-2370),(130,-175),(-1925,-147),(-1430,-650),(-938,-430),(-520,-310),(450,-750),(7050,2230)]
    targets.extend([local(*c['center'])for c in cities])
    first=set((int((x+X+length/2)//size),int((y+Y+length/2)//size))for x,y in targets)
    for i in range(math.floor((a+X+length/2)/size),math.ceil((c+X+length/2)/size)):
        x=i*size-X-length/2
        for j in range(math.floor((b+Y+length/2)/size),math.ceil((d+Y+length/2)/size)):
            y=j*size-Y-length/2
            if sh.intersects(zone,sh.box(x,y,x+size,y+size)):
                tiles[i,j]=(0 if (i,j)in first else 1,min(math.dist((x+size/2,y+size/2),q)for q in targets))
    return sorted(tiles,key=tiles.get)
thread=threading.local()
def collect(folder,workers=4):
    folder.mkdir(exist_ok=True,parents=True)
    def grab(tile):
        i,j=tile;fn=folder/f'{i}-{j}.mvt'
        if fn.is_file():return 'cache'
        if not hasattr(thread,'session'):
            thread.session=requests.Session()
            thread.session.headers.update({'User-Agent':'ALM-Grand-Maine/2.5 cartographie locale'})
        for k in range(3):
            try:
                url='https://api.panoramax.xyz/api/map/'+('2/' if k!=1 else '')+f'15/{i}/{j}.mvt'
                r=thread.session.get(url,timeout=14)
                status=r.status_code
                if status in (200,204) and (len(r.content)==0 or r.content[:1]==b'\x1a'):
                    fn.write_bytes(r.content)
                    time.sleep(.12)
                    return 'images' if len(r.content) else 'vide'
                if status==429:time.sleep(int(r.headers.get('Retry-After',12)))
            except requests.RequestException:status='réseau'
            time.sleep(.35)
        return status
    import collections
    tiles=keys();print(len(tiles),'dalles',flush=True)
    counts=collections.Counter()
    with cf.ThreadPoolExecutor(workers)as pool:
        for i,k in enumerate(pool.map(grab,tiles)):
            counts[k]+=1
            if i%50==0:print(i,counts,flush=True)
    print(counts)
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('dossier',type=Path)
    cli.add_argument('--connexions',type=int,default=4)
    args=cli.parse_args()
    collect(args.dossier/'tiles',args.connexions)
