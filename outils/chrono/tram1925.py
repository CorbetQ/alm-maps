"""Générer les axes du réseau angevin en 1925 (bibliothèque standard).

L'anneau est fourni séparément par ralliement-1925.js. On reprend exactement
les sommets de raccord et les segments communs pour que le rendu les mutualise.
Distances en mètres dans le même repère que tram1900, sortie WGS 84.
"""
import json
import sys
from tram1900 import axes, ICI, destination, geo, plan, preparer

SORTIE=destination.with_name('tram1925.json')
PLACE=destination.parents[1]/'atlas/ralliement-1925.js'

def reperes():
    source=json.loads((ICI/'noeuds1900.json').read_text())
    rues={l['id']:axes(l) for l in source}
    place=json.loads(PLACE.read_text().split('place1925=',1)[1])
    voies=[list(map(plan,l['points'])) for l in place]
    return rues,voies

def croisement(ligne,roe):
    """Découper le croisement à niveau des rues Lenepveu et de la Roë.

    Deux branches du modèle de la place se coupent sans tourner l'une
    vers l'autre. Leur intersection devient un point commun aux parcours.
    """
    for i,(a,b) in enumerate(zip(ligne,ligne[1:])):
        for j,(c,d) in enumerate(zip(roe,roe[1:])):
            u=(c-a)/(b-a)
            v=(d-c)/(b-a)
            if abs(v.imag)<1e-10:continue
            t=-u.imag/v.imag
            if 0<t<1 and 0<(u+t*v).real<1:
                milieu=c+t*(d-c)
                ligne.insert(i+1,milieu)
                roe.insert(j+1,milieu)
                return
    raise ValueError("Le croisement de Lenepveu et de la Roë est introuvable")

def dessiner():
    rues,(tour,alsace,aiguille,roe,lenepveu,chaussee,voltaire)=reperes()
    # Service traversant Génie – Ney. Un segment de l'anneau remplace le
    # tronçon de 1900 entre les deux raccordements du côté nord-ouest.
    ancien=json.loads(destination.read_text())
    genie=list(map(plan,next(l['points'] for l in ancien if l['id']=='I')))
    i=genie.index(chaussee[1])
    j=genie.index(lenepveu[1])
    ney=genie[:i+1]+tour[:tour.index(lenepveu[0])+1]+genie[j:]
    assert voltaire[0] in ney and voltaire[-1] in ney
    croisement(ney,roe)
    # Rue de la Roë, place Molière, quai National, pont de Verdun,
    # Beaurepaire et Descazeaux. Le raccord de la Roë prolonge sa tangente.
    commun=[roe[-2],roe[-1],76-389j,40.5-445j,-43-422j,-94-435j,*rues['IV'][13:30]]
    lionnaise=commun+rues['IV'][30:]
    # Laval vers le sud, place Monprofit, Saint-Jacques puis Montesquieu.
    # L'octroi est approché au départ de la route de Nantes (actuelle Patton).
    nantes=commun+[
        -859-703j,-886-642j,-923-545j,-947-477j,-952-460j,
        *rues['V'][35:40],-1261-401j,-1343-412j,-1416-416j,
        -1543-426j,-1611-428j,-1656-414j,-1676-413j,-1700-426j,
        -1806-423j,-1841-422j,-1864-383j,-1892-382j]
    # Même raccord de la rue d'Alsace. Sur le boulevard de Saumur une
    # branche file vers la Mairie et l'autre est commune jusqu'à Bressigny.
    tronc=[alsace[-2],rues['VI'][3]]
    paris=tronc+rues['III'][11:]
    madeleine=tronc+rues['VI'][4:]
    sud=tronc+[rues['VI'][4]]
    traces=[lionnaise,nantes,paris,madeleine,sud+rues['T'][4:],sud+rues['É'][4:]]
    lionnaise,nantes,paris,madeleine,trelaze,erigne=preparer(traces)
    # La boucle est un objet distinct. La partie qui porte les circulations
    # réutilise ses sommets, y compris les points de tangence des deux aiguilles.
    haut=tour[tour.index(roe[0]):tour.index(alsace[0])+1]
    def vers_alsace(voie):
        return alsace[:-2]+voie
    def traversee(ouest,est):
        return ouest[::-1]+roe[-3:0:-1]+haut[:-1]+vers_alsace(est)
    def ligne(ident,nom,via,points):
        row={'id':ident,'nom':nom,'via':via,'points':list(map(geo,points))}
        if ident!='I':row['aiguilles']=[list(map(geo,aiguille))]
        return row
    return [
        ligne('I','Génie – place Ney','Par Saint-Laud, le Ralliement, Lenepveu et les Halles.',ney),
        ligne('IV','Lionnaise – Madeleine','Par Descazeaux, le pont de Verdun, la Roë, le Ralliement et Bressigny.',traversee(lionnaise,madeleine)),
        ligne('V','Route de Nantes – route de Paris','Par Saint-Jacques, le pont de Verdun, le Ralliement, Saint-Michel et Pasteur.',traversee(nantes,paris)),
        ligne('T','Ralliement – Trélazé','Par André-Leroy, Volney, les Justices et La Pyramide.',vers_alsace(trelaze)),
        ligne('É','Ralliement – Érigné','Par André-Leroy, la route des Ponts-de-Cé et le pont Dumnacus.',vers_alsace(erigne)),
    ]

if __name__=='__main__':
    lignes=dessiner()
    for l in lignes:
        xy=list(map(plan,l['points']))
        print(l['id'],len(xy)-1,'segments,',round(sum(abs(a-b) for a,b in zip(xy,xy[1:])),1),'m')
    contenu='[\n'+',\n'.join('  '+json.dumps(l,ensure_ascii=False,separators=(',',':')) for l in lignes)+'\n]\n'
    if '--verifier' in sys.argv:
        if SORTIE.read_text()!=contenu:sys.exit('Relancer python3 outils/chrono/tram1925.py')
    else:SORTIE.write_text(contenu)
