"""Compiler les registres de contrôle, avec liens vers les images et sans les redistribuer."""
import csv
from collections import defaultdict, Counter
from hashlib import sha256
from reseau import *
from profils import voisin
from detection import dirloc
from appliquer import safe

DOC.mkdir(parents=True,exist_ok=True)
items=json.loads((cache/'placements.json').read_text())
photos=json.loads((cache/'choix.json').read_text())
dalles={p.stem:json.loads(p.read_text())for p in sorted(cache.glob('04??_????.json'))}
parcours={k:[i for i,v in aliases.items()if v==k]for k in segments}
def geo(p):return [round(float(v),7)for v in ll(*p)]
def write(name,cols,rows):
    with (DOC/name).open('w',encoding='utf-8',newline='')as f:
        out=csv.writer(f,lineterminator='\n')
        out.writerow(cols.split())
        out.writerows(rows)

def sources():
    for k,images in photos.items():
        line=segments[k]
        for r in images:
            image=cache/r['name']
            assert sha256(image.read_bytes()).hexdigest()==r['sha256']
            p=s.Point(r['x'],r['y'])
            yield [k,r['name'],r['type'],*geo(p.coords[0]),round(line.project(p),1),round(line.distance(p),1),r.get('date'),r.get('author','IGN'),r.get('licence','etalab-2.0'),r.get('a'),r.get('precision'),r['sha256'],r['url']]

write('photos.csv','segment fichier type longitude latitude abscisse_m distance_axe_m date auteur licence azimut_deg precision_annoncee_m sha256 url',sources())
write('lidar.csv','dalle points_source points_bande segments sha256 url',
    ([d,x['total'],x['points'],' '.join(k for k in segments if d in voisin(k)),x['sha256'],x['url']] for d,x in dalles.items()))

counts=defaultdict(Counter)
def rows():
    assert len(items['actions'])==len(items['rows'])
    for r in items['rows']:
        key=str(r['uid'])
        k,evidence=items['actions'][key]
        old=items['before'].get(key)
        p=r['xy'][0]
        delta=math.dist(p,old['xy'][0]) if old else None
        kind='mât' if r['kind']=='support' else 'lampe'
        act='ajout' if not old else 'pied' if delta else 'forme' if evidence=='silhouette' else 'réglage'
        if not old or delta:assert safe(p),key
        counts[k][(kind,act)]+=1
        counts[k][act]+=1
        counts[k][kind]+=1
        line=segments[k]
        pt=s.Point(p)
        t=line.project(pt)
        x,y=np.array(p)-line.interpolate(t).coords[0]
        v=dirloc(line,t)
        h=y*v[0]-x*v[1]
        shape=r.get('form') or ('traverse'if 'span'in r else 'console')
        def ref(kind):
            choices=(z for z in photos[k]if z['type']==kind)
            name=min(choices,key=lambda z:math.dist(p,[z['x'],z['y']]))
            return name['name'],round(math.dist(p,[name['x'],name['y']]),1)
        yield [k,r['uid'],r['id'],kind,shape,act,evidence,*geo(p),round(t,1),round(h,1),r['h'],r.get('arm'),int(bool(r.get('shared'))),*(geo(old['xy'][0])if old else ['','']),old['h'] if old else '',round(delta,2)if delta else None,ref('IGN')[0],*ref('Panoramax')]
write('implantations.csv','segment uid id objet variante action indice longitude latitude abscisse_m decalage_droit_m hauteur_m bras_m sur_mat longitude_avant latitude_avant hauteur_avant_m deplacement_m ortho_proche photo_proche distance_camera_m',sorted(rows(),key=lambda z:(z[0],z[9],z[1])))

def links(k,kind):
    return [r for r in photos[k]if r['type']==kind]
def table():
    for label,k in aliases.items():
        c=counts[k]
        yield [label,k,*names[k],round(segments[k].length,1),len(links(k,'IGN')),len(links(k,'Panoramax')),c['mât'],c['lampe'],c['mât','ajout'],c['lampe','ajout'],c['pied'],c['réglage'],c['forme']]
write('interstations.csv','parcours segment depart arrivee longueur_m ortho rue mats lampes nouveaux_mats nouvelles_lampes pieds_recales reglages_seuls formes_seules',table())

def link(k,kind):
    images=links(k,kind)
    ref=min(images,key=lambda v:abs(segments[k].project(s.Point(v['x'],v['y']))-segments[k].length/2))
    return f"[{len(images)}]({ref['url']})"
lines=[]
for k,v in segments.items():
    c=counts[k]
    lines.append(f"| {' · '.join(parcours[k])} | {' → '.join(names[k])} | {round(v.length)} | {c['mât']} | {c['lampe']} | {c['mât','ajout']} / {c['lampe','ajout']} | {c['pied']} | {c['réglage']} | {link(k,'IGN')} | {link(k,'Panoramax')} |")
root=Path(__file__).with_name('notice.md').read_text()
(DOC/'README.md').write_text(root.replace('<!-- TABLE -->','\n'.join(lines)))
