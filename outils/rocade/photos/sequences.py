"""Contrôler la licence communiquée pour chaque séquence STAC."""
from voir import *
from collections import Counter
if __name__=='__main__':
    dst=work/'sequences';dst.mkdir(exist_ok=True)
    ids=Counter(r[-1] for r in load())
    def lire(item):
        sid,_=item
        fichier=dst/(sid+'.json')
        if not fichier.exists():
            if not hasattr(thread,'session'):thread.session=requests.Session()
            for k in range(2):
                try:
                    r=thread.session.get('https://api.panoramax.xyz/api/collections/'+sid,timeout=14)
                    if r.status_code==429:time.sleep(15)
                    r.raise_for_status()
                    o=r.json()
                    assert o['id']==sid
                    fichier.write_text(json.dumps({key:o.get(key)for key in ('id','title','license','providers')}))
                    time.sleep(.16);break
                except Exception:time.sleep(.45)
        if fichier.exists():return json.load(open(fichier))['license']
        return 'à contrôler'
    c=Counter()
    with cf.ThreadPoolExecutor(5)as pool:
        for i,k in enumerate(pool.map(lire,ids.most_common())):
            c[k]+=1
            if i%100==0:print(i,c,flush=True)
    print(c,flush=True)
