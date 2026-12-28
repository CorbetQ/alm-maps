"""Extraction des empreintes sportives IGN présentes dans le modèle des bâtiments."""
from contexte import *
import sys,gzip
def salles(path):
    d={}
    for row in gzip.open(path):
        for i,p,n,r,polys in json.loads(row)[1]:
            if p.get('u')!='Sportif'and p.get('n')!='Tribune':continue
            if i not in d or len(polys[0])>len(d[i]['p']):d[i]=dict(id=i,props=p,p=polys[0])
    (cache/'salles.json').write_text(json.dumps(list(d.values())))
    for a in d.values():
        if a['props'].get('n')=='Tribune':
            b=s.Polygon(a['p'])
            print(a['id'],*np.mean(a['p'],axis=0).round(),round(b.area),*np.linalg.norm(np.diff(np.array(b.minimum_rotated_rectangle.exterior.coords),axis=0),axis=1).round()[:2],a['props']['h'])
if __name__=='__main__':salles(sys.argv[1])
