"""Compléments OSM par tronçon de routes.bin, sans service en ligne."""
import argparse, collections, gzip, json, math, struct, zlib
from pathlib import Path
from routes_build import xy

def reperes(pbf, sortie):
    import osmium as o
    flux=o.FileProcessor(str(pbf), o.osm.NODE).with_filter(o.filter.TagFilter(('natural','tree'),('highway','street_lamp')))
    with open(sortie,'wb') as f:
        for obj in flux:
            if not obj.location.valid():continue
            lon,lat=obj.location.lon,obj.location.lat
            if -.812 < lon < -.244 and 47.317 < lat < 47.655:
                f.write(struct.pack('>Bff',int(obj.tags.get('natural')=='tree'),*xy(lon,lat)))

def construire(cache,index,graph,reps,out):
    from scipy.spatial import cKDTree
    import numpy as np
    # Active links follow the exact order of the routing graph.
    raw=Path(graph).read_bytes()
    magic,vertices,count,points,name_count=struct.unpack_from('>4s4i',raw)
    assert magic==b'ALC1' and Path(index).stat().st_size==24*count
    refs=list(struct.iter_unpack('>3q',Path(index).read_bytes()))
    ways={};nodes={}
    for row in map(json.loads,gzip.open(cache)):
        if row[0]=='w':ways[row[1]]=row[2]
        if row[0]=='n':nodes[row[1]]=row[2]
    off=44
    for _ in range(name_count):off+=2+struct.unpack_from('>H',raw,off)[0]
    off+=vertices
    ptr=off+count*24
    samples=[];start=[]
    for i in range(count):
        start.append(len(samples))
        n=struct.unpack_from('>H',raw,off+24*i+8)[0]
        pts=list(struct.iter_unpack('>ff',raw[ptr:ptr+n*8]))
        ptr+=n*8
        for a,b in zip(pts,pts[1:]):
            k=max(1,math.ceil(math.dist(a,b)/9))
            for j in range(k):
                t=(j+.5)/k
                samples.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    start.append(len(samples))
    pts=list(struct.iter_unpack('>Bff',Path(reps).read_bytes()))
    def near(kind,radius):
        group=[(x,y) for t,x,y in pts if t==kind]
        print('Arbres' if kind else 'Lampadaires',len(group))
        tree=cKDTree(group)
        seen=tree.query(samples,distance_upper_bound=radius)[0]<radius
        return np.add.reduceat(seen,start[:-1])/np.diff(start)
    lamps=near(0,18)
    trees=near(1,7)
    bad={'dirt','earth','ground','unpaved','sand','mud','grass','gravel','woodchips','cobblestone'}
    good={'paved','asphalt','concrete','paving_stones','concrete:plates'}
    data=[];signs=[];stats=collections.Counter()
    for i,(ident,a,b) in enumerate(refs):
        tag=ways[ident];way=tag['highway']
        ends=[nodes.get(a,{}),nodes.get(b,{})]
        surf=tag.get('surface')
        chair=tag.get('wheelchair')
        lit=tag.get('lit')
        try: steep=abs(float(tag.get('incline','').strip('%')))>=8
        except ValueError:steep=False
        step=any(t.get('kerb')=='raised' or t.get('wheelchair')=='no' for t in ends)
        slow=way in {'footway','path','pedestrian','living_street','track','corridor'}
        rough=surf in bad or tag.get('smoothness') in {'bad','very_bad','horrible','very_horrible'}
        bits=[chair=='no' or step or steep or way=='steps' or surf in {'mud','sand'},chair=='yes',surf in good,
              lit in {'yes','24/7'},lit=='no',lit!='no' and lamps[i]>=.5,trees[i]>=.33,slow,
              tag.get('sidewalk')=='no',way in {'motorway_link','trunk_link'},rough,chair=='limited']
        data.append(sum(1<<j for j,v in enumerate(bits) if v))
        for j,v in enumerate(bits):
            if v:stats[1<<j]+=1
        for r,side in enumerate(('forward','backward')):
            # Unqualified lane/destination tags only describe one-way traffic.
            one=tag.get('oneway','yes' if way.startswith('motorway') else 'no')
            unique=one in ('-1','reverse') if r else one in ('yes','true','1')
            def field(k):return tag.get(k+':'+side,tag.get(k,'') if unique else '')
            turn=field('turn:lanes')
            if not 2<=len(turn.split('|'))<=8 or len(turn)>180:turn=''
            sign=field('destination:ref') or field('destination')
            entry=ends[r]
            exit_no=''
            if way in {'motorway_link','trunk_link'} and entry.get('highway')=='motorway_junction':
                exit_no=entry.get('ref','')
                sign=sign or entry.get('exit_to','')
            sign=' · '.join(sign.split(';')[:2])[:65]
            if sign or turn or exit_no:
                signs.append((2*i+r,turn,sign,exit_no[:12]))
                for text,k in zip([turn,sign,exit_no],['flèches','direction','numéro']):
                    if text:stats[k]+=1
    print(stats)
    with open(out,'wb') as f:
        f.write(struct.pack('>4sIII',b'MOB1',count,zlib.crc32(raw),len(signs)))
        f.write(struct.pack('>'+str(count)+'H',*data))
        for arc,*record in signs:
            f.write(struct.pack('>I',arc))
            for s in record:
                b=s.encode('utf8')
                f.write(struct.pack('>H',len(b))+b)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for key in ('cache','index','graph','reperes','sortie'):p.add_argument(key)
    p.add_argument('--pbf')
    args=p.parse_args()
    if args.pbf:reperes(args.pbf,args.reperes)
    construire(args.cache,args.index,args.graph,args.reperes,args.sortie)
