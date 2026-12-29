"""Reconstitution locale du Ralliement. Axes curvilignes, repère longitudinal vers Alsace."""
from math import cos,sin,pi,ceil
C=238-133j
U=complex(cos(.764),sin(.764))
def p(x,y):return C+U*complex(x,y)
def arc(x,y,r,a,b):
    n=ceil(abs(a-b)/3.6)
    return [p(x+r*cos(t*pi/180),y+r*sin(t*pi/180)) for t in (a+(b-a)*i/n for i in range(n+1))]
def raccord(a,b,c,d):
    return [a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3 for t in [i/28 for i in range(29)]]
def places(axes):
    # La ligne I délimite le côté ouest du giratoire. Appuis sur la partie
    # droite, entre les aiguilles de Chaussée Saint-Pierre et Lenepveu.
    axe=axes['I']
    def plus_proche(pts,xy):
        return min(range(len(pts)),key=lambda i:abs(pts[i]-xy))

    # Interpoler les points de branchement sur les segments mesurés.
    def sur(voie,y):
        for j,(a,b) in enumerate(zip(voie,voie[1:])):
            u,v=((k-C)/U for k in (a,b))
            if u.imag>=y>=v.imag and -40<u.real<-33:
                return j,a+(b-a)*((u.imag-y)/(u.imag-v.imag))
        raise ValueError(y)
    # 1900. Lignes IV et V, voie en tiroir distincte du passage de I.
    for ident in ['IV','V']:
        voie=axes[ident]
        j=plus_proche(voie,p(-37,45))
        q=voie[j]
        b=(voie[j+1]-q)/abs(voie[j+1]-q)
        axes[ident]=[p(-33,-17)]+raccord(p(-33,14),p(-33,27),q-b*11,q)+voie[j+1:]
    # 1900. Les deux courbes et la traverse du triangle, au sommet.
    # Les antennes latérales donnent la longueur utile de rebroussement.
    haut=arc(30,-15,13,180,90)
    bas=arc(30,11,13,-90,-180)
    tiroir=[p(17,-25),*haut]
    def rue(voie):
        suite=voie[14:]
        q=suite[0];b=(suite[1]-q)/abs(suite[1]-q)
        return raccord(p(30,-2),p(38,-2),q-8*b,q)[1:]+suite[1:]
    for ident in ['VI','T','É']:
        axes[ident]=tiroir+rue(axes[ident])
    annexes=[[*bas,p(17,23)],[haut[0],bas[-1]]]
    # Vers 1925. Le circuit rejoint l'axe ouest à deux points du même
    # segment. Découpage identique aux jonctions, deux raccords côté Alsace.
    s,g=sur(axe,10)
    t,h=sur(axe,-12)
    a=arc(((h-C)/U).real+13,-12,13,180,270)
    b=arc(16,-12,13,270,360)
    c=arc(16,10,13,0,90)
    d=arc(((g-C)/U).real+13,10,13,90,180)
    ajuster=lambda pts,ecart:[q+ecart*(1-i/(len(pts)-1))**2 for i,q in enumerate(pts)]
    a=ajuster(a,h-a[0])
    d=ajuster(d[::-1],g-d[-1])[::-1]
    # Découper la partie droite entre g et h en gardant les alignements.
    anneau=[g,*axe[s+1:t+1],*a,*b,*c,*d]
    l=axes['VI']
    haut2=arc(39,-12,10,180,90)
    bas2=arc(41,10,12,-90,-180)
    e=plus_proche(l,p(56,-2));q=l[e]
    direction=(l[e+1]-q)/abs(l[e+1]-q)
    branche=[*haut2,bas2[0],*raccord(bas2[0],p(46,-2),q-5*direction,q)[1:],*l[e+1:]]
    # Vers la Roë, axe de l'actuelle rue du même nom. Depuis le bas de
    # la place la courbe reste à l'extérieur de l'anneau.
    sortie=complex(216.5,-183.05)
    direction=complex(-.5664,-.8243)
    q=a[15]
    tangente=a[14]-a[16]
    rue_roe=raccord(q,q+6.6*tangente/abs(tangente),sortie-6.5*direction,sortie)
    rue_roe.append(sortie+145*direction)
    l=axes['V']
    # L'extrait ne remplace pas le réseau de toute l'agglomération.
    u=next(i for i,q in enumerate(l) if q in axe)
    v=axe.index(l[u])
    return annexes,[anneau,branche[:57],bas2,rue_roe,[h,*axe[t+1:t+6]],
                    [g,*axe[v:s+1][::-1],*l[u+1:u+24]],axe[v-45:v+1]]
