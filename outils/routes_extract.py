"""Extraction préliminaire, sans dépendance de réseau à l'exécution."""
import argparse, json, gzip
import osmium as o
p=argparse.ArgumentParser()
p.add_argument('pbf')
p.add_argument('cache')
args=p.parse_args()
def inside(loc):
    return loc.valid() and -.812 < loc.lon < -.244 and 47.317 < loc.lat < 47.655
ways=set()
f=o.FileProcessor(args.pbf).with_locations().with_filter(o.filter.KeyFilter(
    'highway','restriction','restriction:motorcar','restriction:motor_vehicle','restriction:bicycle','barrier','access','foot','ford'))
with gzip.open(args.cache,'wt',compresslevel=2) as s:
    def emit(*values):
        s.write(json.dumps(values,separators=(',',':'),ensure_ascii=False)+'\n')
    emit('version',f.header.get('osmosis_replication_timestamp'))
    for obj in f:
        if obj.is_node():
            if inside(obj.location):
                emit('n',obj.id,dict(obj.tags))
        elif obj.is_way() and 'highway' in obj.tags and len(obj.nodes)>1:
            if not (inside(obj.nodes[0].location) or inside(obj.nodes[-1].location)
                or len(obj.nodes)>8 and any(inside(n.location) for n in obj.nodes)):
                continue
            ways.add(obj.id)
            emit('w',obj.id,dict(obj.tags),[(n.ref,n.location.x,n.location.y) for n in obj.nodes if n.location.valid()])
        elif obj.is_relation() and obj.tags.get('type','').startswith('restriction'):
            if any(m.type=='w' and m.ref in ways for m in obj.members):
                emit('r',obj.id,dict(obj.tags),[(m.type,m.ref,m.role) for m in obj.members])
    print(len(ways),'ways extracted')
