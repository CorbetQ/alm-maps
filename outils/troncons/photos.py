"""Revue photographique le long de la voie. Aucun cliché n'est embarqué par l'atlas."""
from reseau import *
from concurrent.futures import ThreadPoolExecutor
import requests,time,hashlib,io
from PIL import Image
def get(url,path):
    if path.exists():return True
    for i in range(3):
        try:
            time.sleep(.45+2*i)
            with requests.get(url,timeout=22) as r:
                if r.status_code==404:return False
                r.raise_for_status()
                if path.suffix=='.jpg':
                    Image.open(io.BytesIO(r.content)).verify()
                    path.write_bytes(r.content)
                else:
                    pts=[]
                    for item in r.json()['features']:
                        p=item['properties']
                        if not item.get('assets',{}).get('sd'):continue
                        if p.get('license') not in ('etalab-2.0','cc-by-sa-4.0','CC-BY-SA-4.0'):continue
                        x,y=xy(*item['geometry']['coordinates'][:2])
                        pts.append(dict(id=item['id'],x=round(x,3),y=round(y,3),a=p.get('view:azimuth'),angle=p.get('pers:interior_orientation',{}).get('field_of_view'),date=p['datetime'][:10],author=p.get('geovisio:producer',''),precision=p.get('quality:horizontal_accuracy'),url=item['assets']['sd']['href'],licence=p['license']))
                    path.write_text(json.dumps(pts))
                return True
        except Exception as e:
            if i>=2:print(path.name,str(e)[:140])
    return False
def portions(k):
    line=segments[k]
    n=math.ceil(line.length/166)
    for i in range(n):
        pos=(i+.5)*line.length/n
        yield k+'-'+str(i+1),line.interpolate(pos).coords[0]
def photo(k):
    line=segments[k]
    images=[]
    for stem,(x,y) in portions(k):
        left,right=X+(x-115)/f,X+(x+115)/f
        bottom,top=Y-(y+115)/f,Y-(y-115)/f
        url='https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX='+'%2C'.join('%.5f'%v for v in (left,bottom,right,top))+'&WIDTH=1536&HEIGHT=1536&STYLES='
        img=cache/(stem+'.jpg')
        if get(url,img):
            images.append(dict(type='IGN',x=x,y=y,url=url,step=230/1536,name=img.name,sha256=hashlib.sha256(img.read_bytes()).hexdigest()))
        cand={}
        for host in ['panoramax.ign.fr','panoramax.openstreetmap.fr']:
            url='https://'+host+'/api/search?bbox='+','.join('%0.7f'%v for v in [*ll(x-98,y+98),*ll(x+98,y-98)])+'&limit=100'
            file=cache/(stem+'-tous-'+host+'.json')
            if get(url,file):
                for v in json.loads(file.read_text()):
                    if math.hypot(v['x']-x,v['y']-y)>110:continue
                    p=s.Point(v['x'],v['y'])
                    d=line.distance(p)
                    if d>28 or not 1<line.project(p)<line.length-1:continue
                    cost=math.hypot(v['x']-x,v['y']-y)+d*2+(0 if v.get('angle')==360 else 26)+max(0,2025-int(v['date'][:4]))*8+150*(k.startswith('B') and v['date']<'2023-07')
                    cand[v['id']]=(cost,v)
            if any(cost<85 and v.get('angle')==360 for cost,v in cand.values()):break
        for _,v in sorted(cand.values(),key=lambda z:z[0]):
            if any(a.get('id')==v['id'] for a in images):continue
            img=cache/(v['id']+'.jpg')
            if get(v['url'],img):
                images.append(dict(type='Panoramax',name=img.name,sha256=hashlib.sha256(img.read_bytes()).hexdigest(),**v))
                break
    (cache/(k+'.json')).write_text(json.dumps(images))
    print(k,len(images),[a['date'][:4] for a in images if 'date'in a])
if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(photo,segments))
