"""Recensement Data ES et contrôle visuel par BD ORTHO et Panoramax."""
from contexte import *
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import requests,time,hashlib,io
import threading
def national():
    path=cache/'data-es.json'
    if not path.exists():
        query="new_code in ("+', '.join("'"+k+"'"for k in cities)+")"
        url='https://equipements.sports.gouv.fr/api/explore/v2.1/catalog/datasets/data-es/exports/json'
        r=requests.get(url,params={'where':query},timeout=90)
        r.raise_for_status()
        path.write_bytes(r.content)
    data=json.loads(path.read_text())
    for r in data:
        p=r['equip_coordonnees']
        r['x'],r['y']=xy(p['lon'],p['lat'])
    return data
def areas():
    data=national()
    pts=[]
    for r in sorted(data,key=lambda d:-(d.get('equip_surf')or 0)):
        x,y=r['x'],r['y']
        if not (-21000<x<22500 and -20000<y<18500):continue
        if any(abs(x-a)<110 and abs(y-b)<110 for _,a,b in pts):continue
        pts.append((r['equip_numero'],round(x,3),round(y,3)))
    return pts
def street_sites():
    data=national()
    choice={}
    for r in data:
        k=r['inst_numero']
        if k not in choice or (r.get('equip_surf')or 0)>(choice[k].get('equip_surf')or 0):choice[k]=r
    picked={}
    for code in cities:
        local=[r for r in choice.values()if r['new_code']==code]
        for r in sorted(local,key=lambda a:-(a.get('equip_surf')or 0))[:2]:picked[r['inst_numero']]=r
        for r in local:
            if any(w in r['inst_nom'].lower()for w in ('stade','kopa','patinoire','iceparc','piscine','aquavita','jean bouin','sportif du lac','vélodrome','salle de sport','rené guy','centre nautique')):picked[r['inst_numero']]=r
    return [(k,r['x'],r['y'])for k,r in picked.items()]
local=threading.local()
def get(url,path):
    if path.exists():return True
    if not hasattr(local,'session'):local.session=requests.Session()
    for i in range(3):
        try:
            time.sleep(.48+2*i)
            with local.session.get(url,timeout=32)as r:
                if r.status_code==404:return False
                r.raise_for_status()
                if path.suffix=='.jpg':
                    Image.open(io.BytesIO(r.content)).verify()
                path.write_bytes(r.content)
                return True
        except Exception as e:
            if i>=2:print(path.name,str(e)[:120])
    return False
def photo(pt):
    key,x,y=pt
    name=key+'.jpg'
    img=cache/name
    info=cache/(key+'.json')
    if info.exists():return
    if key[0]!='I':
        bbox='&BBOX='+'%2C'.join('%.5f'%v for v in (X+(x-170)/f,Y-(y+170)/f,X+(x+170)/f,Y-(y-170)/f))
        url='https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857'+bbox+'&WIDTH=1536&HEIGHT=1536&STYLES='
        if get(url,img):
            info.write_text(json.dumps(dict(author='IGN',license='etalab-2.0',x=x,y=y,url=url,sha256=hashlib.sha256(img.read_bytes()).hexdigest())))
    else:
        for host in ['panoramax.ign.fr','panoramax.openstreetmap.fr']:
            url='https://'+host+'/api/search?bbox='+','.join('%0.7f'%v for v in [*ll(x-120,y+120),*ll(x+120,y-120)])+'&limit=100'
            file=cache/(key+'-'+host+'.search')
            if not get(url,file):continue
            pts=[]
            for item in json.loads(file.read_text())['features']:
                p=item['properties']
                if not item.get('assets',{}).get('sd')or p['license'].lower()not in ('cc-by-sa-4.0','etalab-2.0'):continue
                a,b=xy(*item['geometry']['coordinates'][:2])
                dist=math.hypot(a-x,b-y)
                if dist>138:continue
                az=p.get('view:azimuth')
                angle=p.get('pers:interior_orientation',{}).get('field_of_view') or 0
                align=abs((math.degrees(math.atan2(x-a,b-y))-(az or 0)+180)%360-180)
                if align>63 and angle!=360:continue
                score=dist+max(0,2025-int(p['datetime'][:4]))*7+(0 if angle==360 else 45)
                pts.append((score,dict(id=item['id'],x=round(a,2),y=round(b,2),date=p['datetime'][:10],author=p.get('geovisio:producer',''),license=p['license'],url=item['assets']['sd']['href'])))
            for _,p in sorted(pts,key=lambda a:a[0]):
                if get(p['url'],img):
                    info.write_text(json.dumps(dict(**p,sha256=hashlib.sha256(img.read_bytes()).hexdigest())))
                    return
if __name__=='__main__':
    a,b=areas(),street_sites()
    print(len(a),len(b))
    with ThreadPoolExecutor(max_workers=4)as pool:
        list(pool.map(photo,b[:38]+a+b[38:]))
