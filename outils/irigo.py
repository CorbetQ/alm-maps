#!/usr/bin/env python3
"""Compile le GTFS Irigo pour la recherche hors ligne d'Angers Loire Carte.
Usage : python3 outils/irigo.py chemin/gtfs.zip [app/src/main/assets/irigo.bin]
Python 3.11 sans dépendance tierce. Base dérivée Irigo / ALM, ODbL 1.0.
"""
import csv
from collections import defaultdict, Counter
from datetime import date, timedelta
from hashlib import sha256
from io import BytesIO, TextIOWrapper
from math import hypot, ceil
from pathlib import Path
from statistics import median
import struct
import sys
import zipfile

src = Path(sys.argv[1])
target = Path(sys.argv[2]) if len(sys.argv)>2 else Path('app/src/main/assets/irigo.bin')
print('Source',src.name,sha256(src.read_bytes()).hexdigest())
gtfs = zipfile.ZipFile(src)
def rows(name):
    with gtfs.open(name+'.txt') as fil:
        yield from csv.DictReader(TextIOWrapper(fil,encoding='utf-8-sig',newline=''))

def when(s):
    h,m,v=map(int,s.split(':'))
    return (h*60+m)*60+v

def coord(lat,lon):
    return round(float(lat)*1e6),round(float(lon)*1e6)

def dist(a,b):
    return hypot((a[0]-b[0])*.11117, (a[1]-b[1])*.07535)

def scaled(point):
    return point[0]*.11117,point[1]*.07535

def segment(a,b,p):
    x,y=a
    dx,dy=b[0]-x,b[1]-y
    t=max(0,min(1,((p[0]-x)*dx+(p[1]-y)*dy)/max(.000001,dx*dx+dy*dy)))
    return (x+t*dx-p[0])**2+(y+t*dy-p[1])**2,t

def compress(path):
    if len(path)<3: return path
    kept={0,len(path)-1}
    check=[(0,len(path)-1)]
    while check:
        a,b=check.pop()
        if b<=a+1:continue
        u,v=scaled(path[a]),scaled(path[b])
        error,i=max((segment(u,v,scaled(path[k]))[0],k) for k in range(a+1,b))
        if error>1.0:
            kept.add(i)
            check += [(a,i),(i,b)]
    return [path[i] for i in sorted(kept)]

def match(stations,path):
    """Associe chaque arrêt au tracé GTFS dans son sens. Les distances sont en mètres."""
    if len(path)<2:return stations,list(range(len(stations))),[],True
    pp=list(map(scaled,path))
    # Programmation dynamique. Pour finir au segment j, choisir la meilleure
    # position déjà atteinte sur les segments k <= j, même en cas de boucle.
    previous=[0.0]*(len(pp)-1)
    history=[]
    for stop in stations:
        s=scaled(stop)
        best=float('inf')
        node=None
        row=[]
        score=[]
        for i in range(len(previous)):
            if previous[i]<best:
                best=previous[i]
                node=i
            e,t=segment(pp[i],pp[i+1],s)
            row.append((node,t,e))
            score.append(best+e)
        previous=score
        history.append(row)
    i=min(range(len(previous)),key=previous.__getitem__)
    choice=[]
    for row in reversed(history):
        k,t,e=row[i]
        a,b=path[i:i+2]
        pt=(round(a[0]+t*(b[0]-a[0])),round(a[1]+t*(b[1]-a[1])))
        choice.append((i+t,e**.5,pt))
        i=k
    choice.reverse()
    errors=[e for _,e,_ in choice]
    if max(errors)>100:
        return stations,list(range(len(stations))),errors,True
    line=[]
    index=[]
    for j,(pos,e,pt) in enumerate(choice):
        if j:
            old=choice[j-1][0]
            line.extend(path[int(old)+1:ceil(pos)])
        index.append(len(line))
        line.append(pt)
    return line,index,errors,False

# Exclure les renforts scolaires et circuits dédiés. Conserver express, navette et nuit.
routes={r['route_id']:r for r in rows('routes')
        if (r['route_id'].isdigit() and int(r['route_id'])<100)
        or r['route_id'] in {'A','B','C','NavM','N1','N2'}}
trips={r['trip_id']:r for r in rows('trips') if r['route_id'] in routes}
calls=defaultdict(list)
for r in rows('stop_times'):
    trip=r['trip_id']
    if trip not in trips:continue
    flags=(1 if r['pickup_type'] not in {'','0'} else 0)|(2 if r['drop_off_type'] not in {'','0'} else 0)
    calls[trip].append((int(r['stop_sequence']),r['stop_id'],when(r['arrival_time']),when(r['departure_time']),flags))
for k,v in calls.items():
    v.sort()
    assert len(v)>=2 and all(r[2]<=r[3] for r in v) and all(a[3]<=b[2] for a,b in zip(v,v[1:])),k
assert calls.keys()==trips.keys()
stopIds=sorted({x[1] for lst in calls.values() for x in lst})
stopIndex={sid:i for i,sid in enumerate(stopIds)}
stops={z['stop_id']:(z['stop_name'],coord(z['stop_lat'],z['stop_lon'])) for z in rows('stops')}
shapes=defaultdict(list)
needed={t['shape_id'] for t in trips.values()}
for r in rows('shapes'):
    if r['shape_id'] in needed:
        shapes[r['shape_id']].append((int(r['shape_pt_sequence']),coord(r['shape_pt_lat'],r['shape_pt_lon'])))
shapes={s:compress([p for i,p in sorted(v)]) for s,v in shapes.items()}

info=next(rows('feed_info'))
first=date.fromisoformat(info['feed_start_date'])
end=date.fromisoformat(info['feed_end_date'])
allDays=[first+timedelta(days=i) for i in range((end-first).days+1)]
assert 7<=len(allDays)<365
services=sorted({r['service_id'] for r in trips.values()})
days={s:bytearray(len(allDays)) for s in services}
weekdays='monday tuesday wednesday thursday friday saturday sunday'.split()
for r in rows('calendar'):
    s=r['service_id']
    if s not in days:continue
    for i,d in enumerate(allDays):
        if date.fromisoformat(r['start_date'])<=d<=date.fromisoformat(r['end_date']):
            days[s][i]=int(r[weekdays[d.weekday()]])
for r in rows('calendar_dates'):
    s=r['service_id']
    i=(date.fromisoformat(r['date'])-first).days
    if 0<=i<len(allDays) and s in days:
        days[s][i]=int(r['exception_type']=='1')

# L'en-tête peut dépasser la fin du service sur les lignes urbaines et tram.
tram={r['service_id'] for r in trips.values() if routes[r['route_id']]['route_type']=='0'}
valid=[i for i in range(len(allDays)) if any(days[s][i] for s in tram)]
assert valid[0]==0 and len(valid)>7
duration=valid[-1]+1
last=allDays[duration-1]
print('Fenêtre commune',first,last,duration,'jours, dernière date du fichier',end)
print(len(routes),'lignes',len(trips),'courses',len(stopIds),'arrêts',sum(map(len,calls.values())),'passages')
count=sum(sum(days[t['service_id']][:duration]) for t in trips.values())
tramCount=sum(sum(days[t['service_id']][:duration]) for t in trips.values() if routes[t['route_id']]['route_type']=='0')
print('Courses datées',count,'dont',tramCount,'trams')
if first==date(2026,12,10) and last==date(2027,2,21):assert tramCount==34393

out=BytesIO()
def put(fmt,*v):out.write(struct.pack('>'+fmt,*v))
def string(s):
    b=s.encode()
    put('H',len(b))
    out.write(b)
put('IIHH',0x49524732,(first-date(1970,1,1)).days,duration,len(stopIds))
coords=[stops[s][1] for s in stopIds]
for i,sid in enumerate(stopIds):
    name,p=stops[sid]
    string(name)
    put('ii',*p)
    near=sorted((ceil(dist(p,q)),j) for j,q in enumerate(coords)
                if i!=j and abs(p[0]-q[0])<2350 and dist(p,q)<=250)
    put('H',len(near))
    for meters,j in near:put('HH',j,meters)

put('H',len(services))
serviceIdx={s:i for i,s in enumerate(services)}
for s in services:out.write(days[s][:duration])
patterns={}
events=[]
for k,t in sorted(trips.items()):
    name=t['route_id']
    key=(name,t['trip_headsign'],t['shape_id'],tuple((stopIndex[r[1]],r[4])for r in calls[k]))
    pattern=patterns.setdefault(key,len(patterns))
    events.append((calls[k][0][2],serviceIdx[t['service_id']],pattern,k))
put('H',len(patterns))
matched={}
errors=[]
gaps=set()
for name,headsign,shape,places in patterns:
    route=routes[name]
    string(('Tram ' if route['route_type']=='0' else 'Bus ')+route['route_short_name'])
    string(headsign or stops[stopIds[places[-1][0]]][0])
    key=(shape,tuple(p for p,f in places))
    if key not in matched:
        matched[key]=match([coords[p] for p,f in places],shapes.get(shape,[]))
    path,indices,es,gap=matched[key]
    if gap:gaps.add((name,shape,round(max(es,default=0))))
    errors.extend(es)
    put('BH',gap,len(places))
    for i,(p,f) in enumerate(places):put('HBH',p,f,indices[i])
    put('H',len(path))
    for point in path:put('ii',*point)
print(len(patterns),'variantes. Écart médian des arrêts au tracé',round(median(errors),1),'m. Replis schématiques',sorted(gaps))
put('I',len(events))
for t,s,p,k in sorted(events):
    put('IHH',t,s,p)
    for _,_,arr,dep,_ in calls[k]:put('HH',arr-t,dep-t)
target.parent.mkdir(parents=True,exist_ok=True)
target.write_bytes(out.getvalue())
print(target,target.stat().st_size,sha256(target.read_bytes()).hexdigest())
