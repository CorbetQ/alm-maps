"""Contrôle local d'une interstation en superposant les propositions aux vues IGN."""
import csv,sys
from PIL import Image,ImageDraw
from reseau import *

def planche(k,rows):
    k=aliases[k]
    img=Image.open(cache/(k+'.png')).convert('RGB')
    drawn=ImageDraw.Draw(img)
    step=(img.width-1)/segments[k].length
    for r in rows:
        if r['segment']!=k:continue
        x=step*float(r['abscisse_m'])
        y=126+6*float(r['decalage_droit_m'])
        if r['action']=='pied':
            p=xy(float(r['longitude_avant']),float(r['latitude_avant']))
            a=segments[k].project(s.Point(p))
            c=segments[k].interpolate(a).coords[0]
            v=np.subtract(segments[k].interpolate(a+.5).coords[0],segments[k].interpolate(max(0,a-.5)).coords[0])
            u,w=np.subtract(p,c)
            old=(a*step,126+6*(w*v[0]-u*v[1])/np.linalg.norm(v))
            drawn.line([old,(x,y)],fill='#fff5b8',width=2)
            drawn.ellipse((old[0]-2,old[1]-2,old[0]+2,old[1]+2),fill='#fff5b8')
        shape=drawn.rectangle if r['objet']=='mât' else drawn.ellipse
        size=6 if r['objet']=='mât' else 4
        color='#18efff' if r['objet']=='mât' else '#ff49bc'
        shape((x-size,y-size,x+size,y+size),fill=color if r['action']=='ajout' else None,outline=color,width=2)
    for t in range(0,int(segments[k].length),10):
        x=t*step
        drawn.text((x,232),str(t),fill='white',stroke_width=1,stroke_fill='black')
    drawn.text((5,2),k+'   IGN BD ORTHO   |   OSM   |   Licence Ouverte 2.0, ODbL 1.0',fill='white',stroke_width=1,stroke_fill='black')
    img.save(cache/(k+'-controle.png'))

if __name__=='__main__':
    with (DOC/'implantations.csv').open() as f:rows=list(csv.DictReader(f))
    for k in sys.argv[1:]or segments:planche(k,rows)
