"""Contrat de livraison des 29 communes. Python 3.11+, sans dépendances."""
import csv, gzip, json, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOC = ROOT/'docs'
def inventaire():
    with gzip.open(DOC/'saint-aubin/controle/inventaire.csv.gz','rt') as f:
        return {int(r['id_bdtopo']):r['insee'] for r in csv.DictReader(f,delimiter=';')}

def lignes(path):
    with gzip.open(path,'rt') as f:
        for row in f:
            yield json.loads(row)

def bilan(base):
    communes = {c['code']:c['name'] for c in json.loads(
        (ROOT/'app/src/main/assets/atlas/data/territoire.json').read_text())['cities']}
    assert len(communes)==29
    rows = {k:Counter() for k in communes}
    styles = {k:set() for k in communes}
    ids = inventaire()
    assert len(ids)==165383
    source = set()
    for key, batch in lignes(base/'tuiles.gz'):
        for i,p,_,_,_ in batch:
            assert i not in source
            source.add(i)
            c = ids[i]
            r = rows[c]
            assert p['mur'] in ['tuffeau','enduit','schiste','bois','bardage']
            assert p['dessus'] in ['ardoise','tuile','zinc']
            r['enveloppes']+=1
            r[p['mur']]+=1
            r[p['dessus']]+=1
            if p['prototype']:
                r['kits']+=1
                styles[c].add(p['prototype'])
    assert source==ids.keys() and set.union(*styles.values())==set(range(1,51))
    lids = set()
    for i,v,q,edges in lignes(base/'versants.gz'):
        assert i not in lids
        lids.add(i)
        r = rows[ids[i]]
        r['toits_ajustes']+=1
        r['triangles_ajustes']+=len(q)//3
        r['coiffes']+=sum((v[a*3]-v[b*3])**2+(v[a*3+1]-v[b*3+1])**2>=3.4**2 for a,b in edges)
    with (DOC/'ardoisieres/voirie.csv').open(encoding='utf-8-sig') as f:
        a={r['code_insee']:r for r in csv.DictReader(f,delimiter=';') if r['code_insee']}
    with (DOC/'maine/audit-communes.csv').open(encoding='utf-8-sig') as f:
        b={r['commune']:r for r in csv.DictReader(f,delimiter=';')}
    assert a.keys()==rows.keys() and b.keys()==set(communes.values())
    cols='enveloppes kits styles tuffeau enduit schiste bois bardage ardoise tuile zinc toits_ajustes triangles_ajustes coiffes axes km courbes retraits_avant_sup_20cm retraits_apres_sup_20cm'.split()
    with (base/'communes.csv').open('w',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f,delimiter=';',lineterminator='\n')
        out.writerow(['insee','commune']+cols)
        for k,r in rows.items():
            name=communes[k]
            assert a[k]['commune']==name
            r['styles']=len(styles[k])
            for key in cols[-5:]:
                v=b[name][key] if key in ['axes','km'] else a[k][key]
                r[key]=float(v) if key=='km' else int(v)
            assert r['toits_ajustes'] and r['coiffes'] and r['kits'] and r['axes'] and r['courbes']
            assert float(a[k]['max_apres_m'])<=.200001 and r['retraits_apres_sup_20cm']==0
            assert r['enveloppes']==sum(r[k] for k in cols[3:8])==sum(r[k] for k in cols[8:11])
            out.writerow([k,name]+[r[s] for s in cols])
    total=sum(rows.values(),Counter())
    print(total)
    assert total['axes']==33383 and total['kits']==88431
    assert total['toits_ajustes']==4135 and total['coiffes']==5798
    if '--verifier' in sys.argv:
        assert (base/'communes.csv').read_bytes()==(DOC/'ardoisieres/communes.csv').read_bytes()
        assert (base/'voirie.csv').read_text()==(DOC/'ardoisieres/voirie.csv').read_text()

if __name__=='__main__':
    bilan(Path(sys.argv[1]))
