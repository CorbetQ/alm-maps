"""Choix par analogie avec les prototypes photographiés, en privilégiant la morphologie."""
from pathlib import Path
import math, gzip, json, base64, sys, re
from collections import Counter
import numpy as np
root=Path(__file__).resolve().parents[2]
atlas=root/'app/src/main/assets/atlas'
out=Path(sys.argv[1])
styles=json.loads(Path(__file__).with_name('styles.json').read_text())
assert [s['id'] for s in styles]==list(range(1,51))
blocks={int(k):int(v,16) for k,v in json.loads((out/'limites.json').read_text()).items()}
fronts=json.loads((out/'entrees.json').read_text())
dims=json.loads((out/'dimensions.json').read_text())
reserved={v['bid'] for v in json.loads((atlas/'data/visites.json').read_text())}
reserved.update(json.loads((root/'outils/reperes/nouveaux.json').read_text()))
reserved.update(v.get('building') for v in json.loads((atlas/'data/textures/textures.json').read_text()).values())
for a in json.JSONDecoder().raw_decode((atlas/'poles.js').read_text().split('const rows=')[1].lstrip())[0]:reserved.update(a[3])
R=6378137*math.cos(math.radians(47.47))
def xy(ll):
    x,y=ll
    my=lambda lat:math.asinh(math.tan(math.radians(lat)))
    return R*math.radians(x+.555), R*(my(47.47)-my(y))
def width(s):
    k=s['id']
    return 2.67 if k in (10,16,19,20,39) else 5.85 if k>=47 else 4.35 if k in (28,32,35,37,42,45,46) else 3.64 if k in (6,11,12,13,23,24,30,31,34,36) else 3.15
def fit(rows):
    x,y,levels,w,ar,rise,typ,central,close,west=np.array(rows).T
    scores=[]
    for s in styles:
        i=s['id']
        dist=np.minimum.reduce([np.hypot(x-u,y-v) for u,v in map(xy,s['points'])])
        # Une adresse proche est un indice. Un pavillon bas ne devient pas une tour.
        score=.9*np.minimum(4,abs(levels-s['niveaux']))+1.6*abs(np.log(w/(s['travees']*width(s))))
        score+=1.02*np.minimum(3,np.log1p(dist/180))+.77*(dist>5400)
        if s['couverture']=='terrasse': score+=np.minimum(2.8,rise*.89)
        else: score+=1.18*(rise<.5)+.28*(rise<1)
        if i in (20,39):score+=30*((dist>35)|(levels>4)|(ar>175))
        if i in (10,15,16,17,19,25,27,29):score+=.42*(1-close)
        if i in (6,7,9,11,12,13):score+=1.35*central+.43*close
        if i in (28,32,37):score+=12*(typ!=4)
        if i in (2,3,18,27,29,41):score+=.48*(1-central)
        if i in (16,20,39):score+=.3*(1-west)
        if i>=47:score+=np.maximum(0,(560-ar)/120)
        if 39<=i<45:score+=np.minimum(4,np.maximum(0,ar-400)/200)
        if i in (23,24,31):score+=np.maximum(0,(220-ar)/65)
        if i in (34,36):score+=.78*(ar<120)
        match=(typ==1 if i<=20 else (typ==4 if i in (28,32,37) else typ==2) if i<=38 else typ==3)
        scores.append(np.where(match,score,np.inf))
    return np.argmin(np.array(scores),axis=0)+1
records={}
counts=Counter()
sectors=Counter()
samples={}
for line in gzip.open(out/'tuiles.gz'):
    tile,rows=json.loads(line)
    candidates=[];ids=[]
    for i,p,d,c,rings in rows:
        mask=blocks.get(i,0)
        h,rise,zone=dims[str(i)]
        if h<.62*p['h'] or h>p['h']+2.25:h=p['h']
        edge,source,w=fronts.get(str(i),[-1,0,0])
        x,y=map(lambda a:(min(a)+max(a))/2,zip(*rings[0]))
        ar=p['m2']
        levels=p.get('e') or max(1,round(h/3.14))
        if not 2.16<=h/levels<=4.75:levels=max(1,round(h/3.12))
        role=0
        if i in reserved or p['n'] not in ('Indifférenciée','Industriel, agricole ou commercial') or p['u'] in ('Religieux','Sportif','Agricole','Industriel'):
            pass
        elif p['u']=='Annexe' or ar<15 or h<2.35 or edge<0:
            pass
        elif source==3:role=3
        elif p['u']=='Commercial et services':
            role=4 if levels>=3 and ar>=430 and rise<1.6 else 3
        elif p['u']=='Indifférencié' and (ar<41 or h<2.72 or ar>460 and levels<3):
            pass
        elif p['u']=='Résidentiel' or p['u']=='Indifférencié':
            role=2 if levels>=4 or (levels>=3 and ar>94) or (ar>300 and levels>1) else 1
        records[i]=[0,mask,edge,source,h,rise]
        if role:
            candidates.append([x,y,levels,w,ar,rise,role,d in (3,9),int(mask!=0),d==3])
            ids.append(i)
    if ids:
        for i,typ,entry in zip(ids,fit(candidates),candidates):
            t=int(typ)
            records[i][0]=t
            counts[t]+=1
            if len(samples.setdefault(t,[]))<4:samples[t].append([i,*entry[:2]])
anchors=json.loads(Path(__file__).with_name('ancrages.json').read_text())
applied=[]
for r in anchors:
    i,t=r['id'],r['style']
    if i in reserved or records[i][2]<0:continue
    assert len(r['vues'])>=2 and all(v['stabilite']>=15 for v in r['vues'])
    old=records[i][0]
    if old:counts[old]-=1
    counts[t]+=1
    records[i][0]=t
    applied.append(i)
corners=json.loads(Path(__file__).with_name('beaurepaire.json').read_text())['styles']
for key,style in corners.items():
    i=int(key)
    assert i not in reserved and records[i][2]>=0
    if records[i][0]:counts[records[i][0]]-=1
    counts[style]+=1
    records[i][0]=style
def put(n):
    assert n>=0
    while n>127:
        raw.append(128+(n&127));n>>=7
    raw.append(n)
# Delta ID, style, pan+source, masque des parois, gouttière et écart au faîte.
raw=bytearray()
last=0
for i,(style,mask,k,source,h,rise) in sorted(records.items()):
    put(i-last);last=i
    raw.append(style)
    put((k+1)*4+source);put(mask);put(max(0,round(h*10)));put(round(rise*10))
assert len(records)==165383
names=[]
for s in styles:
    c={k:s[k] for k in ('id','nom','type','travees','niveaux','couverture','lucarnes','balcons','volets','bandeaux','pignon')}
    c.update({k:int(s[k][1:],16) for k in ('toit','mur','accent','cadre')})
    c.update(pas=width(s),moderne=s['couverture']=='terrasse' or s['id'] in (6,7,9,11,12,13,26))
    names.append(c)
(atlas/'styles-angers.js').write_text('// Généré par outils/architecture/repartir.py · IGN, OSM et références Panoramax\nexport const styles='+json.dumps([None,*names],ensure_ascii=False,separators=(',',':'))+"\nexport const cases='"+base64.b64encode(raw).decode()+"'\n")
summary=dict(json.loads((out/'bilan.json').read_text()),ancrages=applied,angles=list(corners),styles=dict(sorted(counts.items())),total=sum(counts.values()),proteges=sum(v.bit_count() for v in blocks.values()),autres=len(records)-sum(counts.values()))
(root/'docs/architecture/bilan.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
(out/'samples.json').write_text(json.dumps(samples))
print(len(records),len(raw),summary)
