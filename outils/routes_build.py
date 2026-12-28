"""Construit le graphe orienté ALC à partir de la sortie de routes_extract.py."""
import argparse, collections, gzip, json, math, struct
from pathlib import Path
import shapely as s

WALK,BIKE,CAR=1,2,4
LAT,LON=47.47,-.555
SY=math.pi*6371008.8/180
SX=SY*math.cos(math.radians(LAT))
def xy(lon,lat):
    return ((lon-LON)*SX,(lat-LAT)*SY)
yes={'yes','designated','permissive','official'}
no={'private','no','customers','permit','destination','delivery','forestry','agricultural',
    'emergency','use_sidepath','separate','dismount','family'}
def access(t,mode,default):
    keys={WALK:('foot','access'), BIKE:('bicycle','vehicle','access'), CAR:('motorcar','motor_vehicle','vehicle','access')}[mode]
    for k in keys:
        v=t.get(k)
        if v in no:return False
        if v in yes:
            return default if k=='access' else True
    return default

def direction(t,mode):
    implied='yes' if t.get('junction')=='roundabout' or t['highway']=='motorway' else 'no'
    d=t.get('oneway',implied)
    if mode==WALK:d=t.get('oneway:foot','no')
    if mode==CAR:d=t.get('oneway:motorcar',t.get('oneway:motor_vehicle',d))
    if mode==BIKE:
        opposite=any(v.startswith('opposite') for k,v in t.items() if k.startswith('cycleway'))
        d=t.get('oneway:bicycle','no' if opposite else d)
    if d=='reversible':return 0,0
    return (0 if d in ('-1','reverse') else mode,0 if d in ('yes','1','true') else mode)

def node(t):
    barrier=t.get('barrier','')
    sealed={'hedge','fence','block','debris','log','rope','jersey_barrier','hampshire_gate'}
    foot=access(t,WALK,barrier not in sealed)
    bike=access(t,BIKE,barrier not in sealed|{'kissing_gate','turnstile','stile'})
    car=access(t,CAR,barrier in ('','no','kerb','cattle_grid','entrance','toll_booth','height_restrictor'))
    if barrier in sealed|{'bollard','cycle_barrier','wicket_gate','swing_gate'}:car=False
    if t.get('ford') in yes:foot=bike=car=False
    return ((WALK*foot)|(BIKE*bike)|(CAR*car),{'traffic_signals':1,'stop':2,'give_way':3}.get(t.get('highway'),0))

streets={'motorway':109,'motorway_link':53,'trunk':83,'trunk_link':42,'primary':50,'primary_link':34,
         'secondary':43,'secondary_link':30,'tertiary':36,'tertiary_link':29,'unclassified':36,
         'residential':25,'living_street':15,'service':13}
slow={'path','footway','steps','bridleway','pedestrian','cycleway','track','corridor'}
def profile(t):
    h=t['highway']
    service=t.get('service')
    if (h not in streets and h not in slow or t.get('area')=='yes' or t.get('ford') in yes or
        t.get('construction') or t.get('indoor') in yes or t.get('smoothness')=='impassable'
        or service in ('emergency_access','slipway','bus','drive-through','testing')):return
    fast=h.startswith(('motorway','trunk')) or t.get('motorroad')=='yes'
    foot=access(t,WALK,not fast and h not in ('cycleway','bridleway') and t.get('sidewalk')!='separate')
    bike=access(t,BIKE,not fast and h not in ('footway','steps','bridleway','corridor'))
    car=access(t,CAR,h in streets and service not in ('driveway','shared_driveway'))
    if h in ('steps','cycleway','footway','corridor'):car=False
    if h=='steps':bike=False
    if h.startswith('motorway'):foot=bike=False
    f=b=0
    for permitted,mode,key in ((foot,WALK,'foot'),(bike,BIKE,'bicycle'),(car,CAR,'motor_vehicle')):
        if permitted:
            df,db=direction(t,mode)
            if t.get(key+':forward') not in no:f |= df
            if t.get(key+':backward') not in no:b |= db
    if not f|b:return
    steps=h=='steps'
    ring=t.get('junction')=='roundabout'
    rough=t.get('surface') in ('unpaved','dirt','earth','sand','mud','grass','gravel','ground','woodchips','cobblestone')
    cycle=(h=='cycleway' or t.get('bicycle')=='designated'
        or any(k.startswith('cycleway') and v in ('lane','track','opposite_lane','opposite_track') for k,v in t.items()))
    speed=t.get('maxspeed','')
    car_speed=streets.get(h,9)
    if speed.isdigit() and 0<int(speed)<=130:car_speed=min(car_speed,round(int(speed)*.85))
    if rough:car_speed=min(car_speed,15)
    if ring:car_speed=min(car_speed,23)
    speeds=(24 if steps else 39 if rough else 47,
            10 if h=='pedestrian' else 19 if rough else 25 if h in ('footway','track','path') else 33 if cycle else 30,
            max(car_speed,3))
    major=h.startswith(('primary','secondary','trunk'))
    walk_factor=(100 if h in slow else 110 if h in ('living_street','residential') else 160 if major else 123)
    if t.get('sidewalk')=='no':walk_factor=205
    bike_factor=(100 if cycle else 180 if major else 135 if h in ('tertiary','service') else 113)
    car_factor=155 if h=='service' else 100
    flags=(int(steps)|int(ring)<<1|int(t.get('toll')=='yes')<<2|int(fast)<<3|int(cycle)<<4)
    if t.get('footway')=='crossing' or t.get('cycleway')=='crossing':flags|=32
    if t.get('bridge','no')!='no':flags|=64
    if t.get('tunnel','no')!='no':flags|=128
    name=t.get('name') or t.get('ref','')
    return f,b,name,speeds,(walk_factor,bike_factor,car_factor),flags

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('cache')
    parser.add_argument('territory')
    parser.add_argument('out')
    parser.add_argument('--index-osm', help='Index facultatif pour mobilite.py')
    args=parser.parse_args()
    border=json.loads(Path(args.territory).read_text())['border']
    zone=s.union_all([s.Polygon([xy(*p) for p in ring]) for ring in border]).buffer(1650)
    s.prepare(zone)
    restrictions=[]; barriers={}; ways=[]; counts=collections.Counter(); loc={}
    roads=collections.defaultdict(set)
    for typ,*item in map(json.loads,gzip.open(args.cache)):
        if typ=='version': print(item); continue
        i,t,*rest=item
        if typ=='n':
            nt=node(t)
            if nt!=(7,0):barriers[i]=nt
        elif typ=='r':
            restrictions.append((i,t,rest[0]))
            for k,ref,_ in rest[0]:
                if k=='n':counts[ref]+=2
        else:
            p=profile(t)
            if not p:continue
            coords=rest[0]; ids=[v[0] for v in coords]
            if len(ids)<2:continue
            points=[xy(x*1e-7,y*1e-7) for _,x,y in coords]
            if not s.intersects_xy(zone,*points[0]) and not any(s.intersects_xy(zone,*pt) for pt in points[1:]): continue
            counts.update(ids)
            loc.update(zip(ids,points))
            ways.append((i,ids,p))
            if p[2] and t['highway'] in streets:
                for n in ids:roads[n].add(p[2])
    # Les voies coupées conservent leurs sommets intermédiaires comme géométrie.
    links=[]; adj=collections.defaultdict(list)
    for way,ids,p in ways:
        # Donner le nom de la chaussée traversée uniquement si le nœud
        # topologique fournit une association unique.
        if p[-1]&32 and not p[2]:
            cross={name for node in ids for name in roads.get(node,())}
            if len(cross)==1:p=(*p[:2],cross.pop(),*p[3:])
        last=0
        for j in range(1,len(ids)):
            if j<len(ids)-1 and counts[ids[j]]==1 and ids[j] not in barriers and j-last<150:continue
            ns=ids[last:j+1]
            last=j
            a,b=ns[0],ns[-1]
            f,r,*data=p
            allowed=barriers.get(a,(7,))[0]&barriers.get(b,(7,))[0]
            f&=allowed; r&=allowed
            if not f|r:continue
            shape=[loc[n] for n in ns]
            length=sum(math.dist(p1,p2) for p1,p2 in zip(shape,shape[1:]))
            if length<.01:continue
            if f:adj[a].append((b,f))
            if r:adj[b].append((a,r))
            links.append([way,a,b,shape,f,r,*data,length])
    def reachable(graph,mode):
        found={root}; queue=[root]
        while queue:
            for d,mask in graph.get(queue.pop(),()):
                if mode&mask and d not in found:
                    found.add(d); queue.append(d)
        return found
    # Choisir la principale composante accessible dans les deux sens pour chaque mode.
    rev=collections.defaultdict(list)
    for a,dests in adj.items():
        for b,f in dests:rev[b].append((a,f))
    root=max(adj,key=lambda n:len(adj[n]) if math.hypot(*loc[n])<1600 and sum(x==7 for _,x in adj[n])>1 and any(x==7 for _,x in rev[n]) else -1)
    connected=collections.Counter()
    for mode in (WALK,BIKE,CAR):
        group=reachable(adj,mode)&reachable(rev,mode)
        print('mode',mode,len(group))
        assert len(group)>10000
        for n in group:connected[n]|=mode
    del adj,rev
    active=[]; out=collections.defaultdict(list); byway=collections.defaultdict(list)
    nodes={}; names={'':0}; grid=collections.defaultdict(set)
    shapes=[]; edge_data=[]
    for way,a,b,shape,f,r,name,speeds,rates,flags,length in links:
        m=connected[a]&connected[b]
        f&=m;r&=m
        if not f|r:continue
        pos=len(active)
        for k,n in enumerate((a,b)):
            arc=pos*2+k
            if (r if k else f):
                out[n].append(arc)
                byway[way].append(arc)
        active.append((a,b,f,r,way,shape))
        edge_data.append((nodes.setdefault(a,len(nodes)),nodes.setdefault(b,len(nodes)),len(shape),names.setdefault(name,len(names)),
                          *speeds,flags,f|(r<<3),*rates,length))
        shapes.extend(shape)
        for (x,y),(xx,yy) in zip(shape,shape[1:]):
            for cx in range(math.floor(min(x,xx)/320),math.floor(max(x,xx)/320)+1):
                for cy in range(math.floor(min(y,yy)/320),math.floor(max(y,yy)/320)+1):
                    grid[cx,cy].add(pos)
    print(len(active),'links',len(shapes),'points',len(nodes),'nodes',len(names),'names')
    def start(arc): return active[arc//2][arc%2]
    def end(arc): return start(arc^1)
    def modes(arc):return active[arc//2][2+(arc%2)]
    rules=set(); reasons=collections.Counter(); unresolved=[]
    for ident,t,members in restrictions:
        kind=t.get('restriction','')
        via=[ref for k,ref,r in members if k=='n' and r=='via']
        middle=[ref for k,ref,r in members if k=='w' and r=='via']
        source=[ref for k,ref,r in members if k=='w' and r=='from']
        target=[ref for k,ref,r in members if k=='w' and r=='to']
        mask=CAR if 'bicycle' in t.get('except','').split(';') else CAR|BIKE
        if not any(w in byway for w in source+target):
            reasons['off network']+=1
            continue
        if not via and not middle:
            reasons['no via']+=1; unresolved.append(ident);continue
        def chains(seq,stage,seen):
            a=seq[-1]
            if via and end(a) not in via:return
            for b in out[end(a)]:
                w=active[b//2][4]
                if stage==len(middle) and w in target:
                    # Un demi-tour sur une même voie vise son arc inverse et non sa continuation.
                    if kind=='no_u_turn' and not middle and active[a//2][4]==w and a^1!=b:continue
                    yield (*seq,b)
                if b//2 in seen:continue
                if stage<len(middle) and w==middle[stage]:
                    yield from chains((*seq,b),stage+1,seen|{b//2})
                if stage and w==middle[stage-1]:
                    yield from chains((*seq,b),stage,seen|{b//2})
        found=False
        for w in source:
            for a in byway.get(w,()):
                for seq in chains((a,),0,{a//2}):
                    choices=[seq[-1]] if kind.startswith('no_') else [k for k in out[start(seq[-1])] if k!=seq[-1]]
                    for choice in choices:
                        the_rule=(*seq[:-1],choice)
                        bits=mask
                        for q in the_rule: bits &= modes(q)
                        if bits:
                            rules.add((bits,the_rule)); found=True
        reasons['matched' if found else 'inactive or ambiguous']+=1
        if not found:unresolved.append(ident)
    print('restrictions',len(rules),reasons)
    print('without active transition',unresolved)
    print('length km',*(round(sum(e[-1] for e in edge_data if e[8]&(k|k<<3))/1000,1) for k in (WALK,BIKE,CAR)))
    with open(args.out,'wb') as stream:
        def emit(fmt,*a):stream.write(struct.pack('>'+fmt,*a))
        minx=min(x for x,y in grid);maxx=max(x for x,y in grid)
        miny=min(y for x,y in grid);maxy=max(y for x,y in grid)
        emit('4s10i',b'ALC1',len(nodes),len(active),len(shapes),len(names),len(rules),minx,miny,maxx-minx+1,maxy-miny+1,sum(map(len,grid.values())))
        for text in names:
            b=text.encode('utf8');emit('H',len(b));stream.write(b)
        stream.write(bytes(barriers.get(n,(7,0))[1] for n in nodes))
        for values in edge_data:emit('iiHH8Bf',*values)
        for xy_pair in shapes:emit('ff',*xy_pair)
        for bits,arcs in sorted(rules):emit('BB'+'i'*len(arcs),bits,len(arcs),*arcs)
        for cy in range(miny,maxy+1):
            for cx in range(minx,maxx+1):
                ids=sorted(grid[cx,cy]);emit('H'+'i'*len(ids),len(ids),*ids)
    if args.index_osm:
        with open(args.index_osm,'wb') as refs:
            for a,b,_,_,way,_ in active:
                refs.write(struct.pack('>3q',way,a,b))
    print(Path(args.out).stat().st_size,'octets')

if __name__=='__main__':main()
