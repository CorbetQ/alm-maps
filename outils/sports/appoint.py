"""Étendre la vérification aux installations OSM en dehors des premiers cadrages."""
from construire import rows,cache
from sources import photo,ThreadPoolExecutor
import json
p=cache/'appoint.json'
if not p.exists():
    a=[]
    for r in rows:
        if r['img']:continue
        x,y=r['c']
        if not any(abs(x-i)<133 and abs(y-j)<133 for _,i,j in a):
            a.append(('EX'+str(len(a)),round(float(x),3),round(float(y),3)))
    p.write_text(json.dumps(a))
q=json.loads(p.read_text())
print(len(q))
with ThreadPoolExecutor(max_workers=2)as pool:list(pool.map(photo,q))
