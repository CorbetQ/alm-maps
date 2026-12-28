"""Médianes, 95e centiles et contrôle des empreintes de deux mesures."""
import argparse
import json
import math
from pathlib import Path
from statistics import median

base = Path(__file__).resolve().parents[1] / 'docs/performances'
parser = argparse.ArgumentParser(description=__doc__)
for name in ('avant', 'apres'):
    parser.add_argument('--'+name, type=Path, default=base/(name+'.json'))
parser.add_argument('--plans', type=Path)
args = parser.parse_args()
before, after = [json.loads(p.read_text()) for p in (args.avant,args.apres)]
assert not before['erreurs'] and not after['erreurs']
assert before['chromium']==after['chromium']
def views(report):
    return [v for trial in report['mesures'] for v in trial['vues']]
a, b = map(views, (before,after))
assert [(v['trial'],v['vue']) for v in a]==[(v['trial'],v['vue']) for v in b]
def sample(rows,key):
    data=[]
    for row in rows:
        series=row[key]
        data.extend(series if isinstance(series,list) else [series])
    return len(data),median(data),sorted(data)[math.ceil(len(data)*.95)-1]
print('Indicateur         n      médiane avant / après       p95 avant / après  (ms)')
for key in ('gps','fixe2D','geste2D','fixe3D','geste3D','worker','stabilisation'):
    n,x,p=sample(a,key)
    m,y,q=sample(b,key)
    assert n==m
    print(f'{key:16}{n:4}     {x:9.2f} / {y:9.2f}   {p:9.2f} / {q:9.2f}')
for key in ('overlay','pixel3D','pick','depth','pixel2D'):
    diff=[x['vue'] for x,y in zip(a,b) if x[key]!=y[key]]
    print(key,len(a)-len(diff),'/',len(a),'identiques',diff)
    # Le plan indépendant peut différer sur le dernier demi-pixel de l’écran.
    # Comparaison stricte ci-dessous, en réinitialisant le même canevas.
    if key!='pixel2D':
        assert not diff
if args.plans:
    check=json.loads(args.plans.read_text())
    assert not check['erreurs']
    assert [v['vue'] for v in views(check)]==[v['vue'] for v in b]
    for v in views(check):
        plan=v['plan']
        assert plan['ancien']==plan['direct']==plan['cache'] and not plan['pixels'],v['vue']
    print('Plans sur le même état chargé',len(b),'/',len(b),'identiques')
