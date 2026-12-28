"""Conserver une fiche de provenance par scène. Les bornes incendie et les murs d'A02 n'informent pas les supports."""
from photos import *
extras={'A02':['31ddd2d'],'A03':['c9aa22b','dd70e2c','c1bd258'],'A24':['b54ebcc','91c919e'],'B16':['9e63833','320e5ba']}
def select(k):
    images=json.loads((cache/(k+'.json')).read_text())
    if k=='A02':images=[v for v in images if v['type']=='IGN']
    for code in extras.get(k,[]):
        candidates=[v for p in cache.glob(k+'-*-tous-*.json')for v in json.loads(p.read_text()) if v['id'].startswith(code)]
        if not candidates:continue
        v=candidates[0]
        img=cache/(v['id']+'.jpg')
        if get(v['url'],img) and all(j['name']!=img.name for j in images):
            images.append(dict(type='Panoramax',name=img.name,sha256=hashlib.sha256(img.read_bytes()).hexdigest(),**v))
    return images
if __name__=='__main__':
    pics={k:select(k) for k in segments}
    items=[v for a in pics.values() for v in a]
    (cache/'choix.json').write_text(json.dumps(pics,ensure_ascii=False))
    print(len(items),sum(v['type']=='IGN'for v in items),len({v['url']for v in items if v['type']=='Panoramax'}),[k for k,img in pics.items()if all(v['type']=='IGN'for v in img)])
