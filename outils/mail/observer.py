"""Reprojeter les murs sur des panoramas SD. Écarter les couleurs peu fiables."""
from pathlib import Path
import numpy as np
from PIL import Image
from io import BytesIO
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict, Counter
import requests,json,sys,threading,hashlib,time,math,os

root=Path(sys.argv[1])
host='panoramax.openstreetmap.fr' if root.name=='osm' else 'panoramax.ign.fr'
photos=json.loads((root/'angles.json').read_text())
pans=json.loads((root/'pans.json').read_text())
out=root/'samples'
out.mkdir(exist_ok=True)
group=defaultdict(list)
place=defaultdict(list)
score=Counter()
for i,row in enumerate(pans):
    for j,k in enumerate(row[-1]):
        group[k].append(i)
        score[k]+=1/(1+j*.38)
    place[row[0]].append(i)
def analyse(im,cam,i):
    _,_,_,x,y,X,Y,h,_=pans[i]
    _,cx,cy,day,az,_=cam
    t=np.linspace(.18,.82,35)
    u=x+(X-x)*t-cx
    v=cy-y-(Y-y)*t
    bottom=min(2.4,.51*h)
    z=np.linspace(bottom,min(.85*h,9.),26)
    col=np.floor((.5+(np.arctan2(u,v)-np.radians(az))/(2*np.pi))*im.width).astype(int)%im.width
    line=np.floor((.5-np.arctan2(z[:,None]-2.1,np.hypot(u,v)[None,:])/np.pi)*im.height).astype(int)
    if np.ptp(line)<8 or len(set(col))<15:return
    p=np.asarray([im.getpixel((int(a),int(b))) for a,b in zip(np.tile(col,26),line.ravel())],float)
    r,g,b=p.T
    lum=p.mean(axis=1)
    keep=(lum>67)&(lum<241)&(r>=g-6)&(b<=r+12)&(g<=b+37)&(g>r-66)&(abs(b-r)<90)
    if np.mean(keep)<.36:return
    lo,hi=np.percentile(lum[keep],[45,90])
    ok=keep&(lum>=lo)&(lum<=hi)
    tone=np.median(p[ok],axis=0)
    if np.std(lum[ok])>22:return
    return [i,*map(round,tone),round(100*np.mean(keep)),round(100*np.mean(lum<.64*tone.mean()))]
local=threading.local()
caches=[Path(d) for d in sys.argv[3:]]
def run(k):
    cam=photos[k];id=cam[0];file=out/(id+'.json')
    if file.exists():return 'cache'
    try:
        if not hasattr(local,'session'):
            local.session=requests.Session()
            local.session.headers.update({'User-Agent':'AngersLoireCarte/2.9 (github.com/CorbetQ/alm-maps)'})
        for d in caches:
            p=d/(id+'.jpg')
            if p.exists() and Image.open(p).size==(2048,1024):
                data=p.read_bytes()
                break
        else:
            time.sleep(.65 if root.name=='osm' else .25)
            res=local.session.get('https://'+host+'/api/pictures/'+id+'/sd.jpg',timeout=(6,15))
            if res.status_code==429:
                time.sleep(20)
            if res.status_code!=200:return res.status_code
            data=res.content
        im=Image.open(BytesIO(data)).convert('RGB')
        if im.width!=2*im.height:return 'format'
        values=[a for i in group[k] if (a:=analyse(im,cam,i))]
        file.write_text(json.dumps([k,hashlib.sha256(data).hexdigest(),values]))
        return 'ok'
    except Exception as e:
        if not (root/'err').exists():(root/'err').write_text(repr(e))
        return 'error'
# Deux vues par mur, en privilégiant les photographies partagées et les communes moins couvertes.
ranking={}
for c,ids in place.items():
    ranking[c]=sorted(ids,key=lambda i:-sum(score[k] for k in pans[i][-1][:2]))
order={}
for n in range(max(map(len,ranking.values()))):
    for ids in ranking.values():
        if n<len(ids):
            for k in pans[ids[n]][-1][:2]:order[k]=None
for k in sorted(score,key=score.get,reverse=True):order[k]=None
print(len(order),flush=True)
stats=Counter()
with ThreadPoolExecutor(max_workers=1 if root.name=='osm' else 6) as pool:
    for i,status in enumerate(pool.map(run,list(order)[:int(sys.argv[2])])):
        stats[status]+=1
        if i%50==9:print(i+1,stats,flush=True)
print(stats)
