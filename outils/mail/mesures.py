"""Conserver deux observations concordantes séparées d'au moins 2,6 m pour chaque mur."""
import json,gzip,sys,csv,math
from pathlib import Path
from collections import defaultdict, Counter
from itertools import combinations
from io import StringIO

root=Path(sys.argv[1])
target=Path('docs/mail')
target.mkdir(exist_ok=True,parents=True)
A=Path('app/src/main/assets/atlas')
def archive(path,columns,lines):
    stream=StringIO()
    w=csv.writer(stream,delimiter=';',lineterminator='\n')
    w.writerow(columns.split())
    w.writerows(lines)
    (target/path).write_bytes(gzip.compress(stream.getvalue().encode('utf-8-sig'),mtime=0))
def tons(k):
    return ''.join(f'{v:02x}' for v in k)
seen=defaultdict(list)
records={}
results=[]
views={}
for base,lic,server in [(root,'Etalab-2.0','ign'),(root/'osm','CC-BY-SA-4.0','openstreetmap')]:
    photos=json.loads((base/'angles.json').read_text())
    pans=json.loads((base/'pans.json').read_text())
    for file in sorted((base/'samples').glob('*.json')):
        idx,sha,readings=json.loads(file.read_text())
        id,x,y,day,az,name=photos[idx]
        assert id==file.stem
        url='https://panoramax.'+server+'.fr/api/pictures/'+id+'/sd.jpg'
        records[id]=[id,day,name,lic,x,y,az,url,sha,len(readings)]
        for row,r,g,b,ratio,dark in readings:
            code,num,pan,*_=pans[row]
            seen[(code,num,pan)].append((id,x,y,r,g,b,ratio,dark))
for key,group in sorted(seen.items()):
    best=None
    for a,b in combinations(group,2):
        if math.hypot(a[1]-b[1],a[2]-b[2])<2.6:continue
        diff=[x-y for x,y in zip(a[3:6],b[3:6])]
        # Luminance et chromaticité séparées. Exclure les écarts de végétation et d'exposition.
        if max(map(abs,diff))>32 or max(diff)-min(diff)>18 or abs(a[-1]-b[-1])>32:continue
        cost=max(map(abs,diff))+max(diff)-min(diff)-.22*(a[6]+b[6])
        if best and best[0]<=cost:continue
        best=(cost,a,b)
    if not best:continue
    cost,a,b=best
    color=[round((x+y)/2) for x,y in zip(a[3:6],b[3:6])]
    results.append([*key,tons(color),a[0],tons(a[3:6]),a[6],b[0],tons(b[3:6]),b[6]])
    views[key[1],key[2]]=tons(color)
print(len(records),'vues SD,',len(seen),'pans observés,',len(results),'pans concordants,',len(set(k[0] for k in views)),'objets',Counter(r[0] for r in results))
archive('angles.csv.gz','photo date auteur licence est_m sud_m cap_deg panorama sha256 selections',records.values())
archive('mesures.csv.gz','insee id pan rgb photo1 rgb1 taux1 photo2 rgb2 taux2',results)
def encode():
    ids=defaultdict(list)
    for (num,k),rgb in views.items():
        ids[num].append(f'{k}:0x{rgb}')
    return ',\n'.join(str(num)+':{'+','.join(vals)+'}' for num,vals in sorted(ids.items()))
(A/'mesures.js').write_text('// Pans observés sur deux vues SD concordantes. Sources et licences dans docs/mail/angles.csv.gz\nconst pans={\n'+encode()+'\n}\nexport function panPhoto(id,k){return pans[id]?.[k]||0}\n')
