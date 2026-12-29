"""Tramway de fin 1900. Repères documentaires puis raccordements dans le plan métrique.
Régénérer avec python3 outils/chrono/tram1900.py. Aucune dépendance externe.
"""
from pathlib import Path
import math,json,sys
from collections import defaultdict
from functools import lru_cache

ICI=Path(__file__).resolve().parent
destination=ICI.parents[1]/'app/src/main/assets/chrono/tram1900.json'
rad=math.pi/180
R=6378137*math.cos(47.47*rad)
origine=math.asinh(math.tan(47.47*rad))
def plan(p):
    x,y=p
    return complex(R*(x+.555)*rad,R*(origine-math.asinh(math.tan(y*rad))))
def geo(p):
    return [round(p.real/R/rad-.555,9),round(math.atan(math.sinh(origine-p.imag/R))/rad,9)]

def axes(l):
    ident=l['id']
    p=list(map(plan,l['points']))
    # Rue de la Gare. La ligne I se prolonge au-delà de la tête des lignes II et III.
    # Leur origine commune est prise sur la tangente de sortie du parvis.
    if ident in ('I','I bis'):
        p[19]=complex(-131.0,536.23)
    if ident in ('II','III'):
        p[0]=complex(-131.0,536.23)
    # Relevé du couloir Boreau, dans la section incurvée avant la place Ney.
    if ident=='I':
        p[56:58]=[complex(x,y) for x,y in [
            (658.18,-562.1),(677.36,-590.87),(706.67,-632.16),(747.18,-689.63),
            (751.55,-695.47),(785.16,-745.35),(795.6,-766.63),(805.02,-788.92),
            (809.83,-800.65),(813.48,-813.1),(823.99,-846.23),(830.49,-859.95),
            (844.55,-886.08),(850.05,-895.95)]]
    # Chaussée Saint-Pierre. Les voies de IV et V gagnent le centre de la
    # place, tandis que I passe sur le bord nord-ouest vers Lenepveu.
    rue=[complex(169.82,-115.68),complex(187,-134)]
    if ident in ('I','I bis'):
        # La diagonale de la place des Halles, aujourd'hui place Imbach.
        # Passer entre les façades de la rue Lenepveu avant de rejoindre
        # la diagonale du plan de 1899, et non à travers le front bâti.
        p[45:53]=[complex(446,-409.5),complex(486,-405),complex(522,-405)]
        p[37:40]=rue+[plan([-.55222,47.47142])]
        del p[35]
        del p[15]
        p[8:11]=[complex(27,1070)]
    if ident in ('IV','V'):
        if ident=='IV':
            # Suivre le quai National de la place Molière au pont du Centre.
            # Les axes de référence du pont et du quai sont aussi dans voirie-temps.js.
            p[11:19]=[complex(-97,-437),complex(-112,-420),complex(-136,-380),
                      complex(-184,-333),complex(-203,-318)]
            del p[4]
        p[1:3]=[complex(207,-138),*reversed(rue)]
    if ident in ('II','III'):
        del p[19],p[7],p[4]
    if ident=='É':
        # Rejoindre la courbe progressive de la rue David-d'Angers.
        p[39:39]=[complex(1932.82,4122.53),complex(1954.60,4181.88),complex(1971.73,4229.04)]
    if ident=='T':
        del p[94],p[64]
    if ident in ('VI','T','É'):
        # Éviter les sommets parasites à l'angle d'Alsace et de Saumur.
        if ident=='VI':
            # Intersection de la direction de Saumur et de l'axe de Bressigny.
            p[4:7]=[complex(291,233.5)]
        del p[2]
    # Une tangente commune au terminus dans la place évite une cassure
    # entre la voie de la Chaussée et la direction de la rue d'Alsace.
    if ident in ('IV','V'):p.insert(1,p[0]-complex(14,5.7))
    if ident in ('VI','T','É'):p.insert(1,p[0]+complex(14,5.7))
    return p

def canon(a,b):
    return (a,b) if (a.real,a.imag)<(b.real,b.imag) else (b,a)

def preparer(lignes):
    # Même sommet et même rayon pour les itinéraires parcourus en sens opposés.
    # Limiter les tangentes des virages successifs sans dépasser l'alignement
    # disponible. Chaque extrémité de tronçon partage sa réserve entre services.
    brut=defaultdict(float)
    angles={}
    for points in lignes:
        for a,b,c in zip(points,points[1:],points[2:]):
            d=(c-b)/(b-a)
            angle=math.atan2(d.imag,d.real)
            theta=abs(angle)
            if theta<.022:continue
            radius=min(140,max(17 if abs(b)<1100 else 28,21/max(theta,.01)))
            if abs(b-complex(291,233.5))<1:radius=16
            longueur=radius*math.tan(theta*.5)
            angles[a,b,c]=(angle,longueur)
            for x in a,c:brut[b,x]=max(brut[b,x],longueur)
    def ratio(a,b):
        return min(1,(abs(a-b)-.21)/(brut[a,b]+brut[b,a])) if brut[a,b]+brut[b,a]>0 else 1
    coupes=defaultdict(set)
    rayons=[]
    @lru_cache(None)
    def arc(a,b,c):
        if (a,b,c) not in angles:return (b,)
        if a!=canon(a,c)[0] and (c,b,a) in angles:return tuple(reversed(arc(c,b,a)))
        angle,L=angles[a,b,c]
        L*=min(ratio(a,b),ratio(b,c))
        if L<.14:return (b,)
        t=(b-a)/abs(b-a)
        r=L/math.tan(angle/2)
        entree=b-t*L;sortie=b+(c-b)*L/abs(c-b)
        centre=entree+1j*t*r
        if abs(angle)>.08:rayons.append((abs(r),round(b.real),round(b.imag),round(math.degrees(angle))))
        # Flèche inférieure à 2 cm et variation d'orientation < 4 degrés.
        step=min(math.radians(3.8),math.sqrt(.15/abs(r)))
        n=max(2,math.ceil(abs(angle)/step))
        coupes[canon(a,b)].add(entree)
        coupes[canon(b,c)].add(sortie)
        return (entree,*(centre+(entree-centre)*complex(math.cos(angle*j/n),math.sin(angle*j/n)) for j in range(1,n)),sortie)
    morceaux=[[(pts[0],)]+[arc(a,b,c) for a,b,c in zip(pts,pts[1:],pts[2:])]+[(pts[-1],)] for pts in lignes]
    print('Arcs calculés',len(rayons),'rayons les plus courts (m, x, y, angle)',sorted(rayons)[:6])
    trace=[]
    for pts,sections in zip(lignes,morceaux):
        out=[pts[0]]
        for a,b,section in zip(pts,pts[1:],sections[1:]):
            # Découper explicitement les parties communes aux aiguillages.
            # Une ligne droite et une bifurcation partagent alors exactement
            # les mêmes tronçons jusqu'au début du virage.
            debut,fin=abs(out[-1]-a),abs(section[0]-a)
            for q in sorted(coupes[canon(a,b)],key=lambda p:abs(p-a)):
                if debut+.015<abs(q-a)<fin-.015:out.append(q)
            out.extend(section)
        trace.append(out)
    return trace

if __name__=='__main__':
    lignes=json.loads((ICI/'noeuds1900.json').read_text())
    geos=preparer([axes(l) for l in lignes])
    # À la gare, arrêter II et III sur le rail de I, juste après la courbe
    # du parvis. Ne pas prolonger par une deuxième amorce rectiligne.
    voie=dict(zip((l['id'] for l in lignes),geos))
    for k in ('II','III'):
        p=voie[k]
        i=next(i for i,v in enumerate(p) if v in voie['I'])
        del p[:i]
    from ralliement import places
    annexes,circuit=places(voie)
    valeurs=[{'id':'tour' if not i else 'accès-'+str(i),'points':list(map(geo,g)),
              'circuit':i==0,'fixe':i>0} for i,g in enumerate(circuit)]
    fichier=destination.parents[1]/'atlas/ralliement-1925.js'
    js='// Visite locale, géométrie approximative. Voir outils/chrono/ralliement.py.\nexport const place1925='+json.dumps(valeurs,ensure_ascii=False,separators=(',',':'))+'\n'
    if '--verifier' in sys.argv:assert fichier.read_text()==js
    else:fichier.write_text(js)
    for ligne in lignes:
        if ligne['id'] in ['VI','T','É']:ligne['aiguilles']=[list(map(geo,g)) for g in annexes]
        points=voie[ligne['id']]
        ligne['points']=list(map(geo,points))
        print(ligne['id'],len(points),round(sum(abs(b-a) for a,b in zip(points,points[1:])),1))
    contenu='[\n'+',\n'.join('  '+json.dumps(l,ensure_ascii=False,separators=(',',':')) for l in lignes)+'\n]\n'
    if '--verifier' in sys.argv:assert destination.read_text()==contenu
    else:destination.write_text(contenu)
