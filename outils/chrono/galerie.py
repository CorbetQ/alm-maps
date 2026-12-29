"""Assemble les captures brutes de tests/atlas_historique.py sans serveur ni API."""
import argparse
from base64 import b64encode
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATES = [1900, 1925, 1950, 1965, 1980, 2000, 2010, 0]


def lire(f):
    fmt = 'png' if f.suffix == '.png' else 'jpeg'
    return 'data:image/'+fmt+';base64,'+b64encode(f.read_bytes()).decode('ascii')


def generer(rendus, communes, cible, parcours=None, bourgs=None):
    villes = json.loads((ROOT/'app/src/main/assets/atlas/data/territoire.json').read_text())['cities']
    assert len(villes)==29
    lieux = [
        dict(nom="Halles de la République", commune='Angers',
             texte="Le marché couvert a été démoli en 1971. Les volumes des rues voisines sont restitués à partir des alignements visibles en 1923 et 1949. Leur découpage et leurs hauteurs sont estimés.",
             photos={a:lire(rendus/f"halles-{a or 'actuel'}.png") for a in DATES}),
        dict(nom="Gare Saint-Laud", commune='Angers',
             texte="En 1950, seul le bâtiment des arrivées subsiste. La gare de 1956 remplace la première. Celle inaugurée en 2001 apparaît en 2010.",
             photos={a:lire(rendus/f'saint-laud-{a}.png') for a in DATES})]
    if parcours:
        prises=json.loads((parcours/'controle.json').read_text())
        fiches=json.loads((ROOT/'tests/parcours_terrain.json').read_text())
        for ident,commune,nom,_,_,_,a,b,texte in fiches:
            controls=[r for r in prises if r['capture'].startswith(ident+'-') and r['autre']==-1]
            assert [r['an'] for r in controls]==DATES
            assert all(v['vues'][0]['vue']==controls[0]['vues'][0]['vue'] for v in controls)
            lieux.append(dict(nom=nom,commune=commune,texte=texte,choix=[a,b],
                              photos={an:lire(parcours/f'{ident}-{an}.jpg') for an in DATES}))
    for v in sorted(villes, key=lambda a:a['name']):
        k = v['code']
        controle = json.loads((communes/f'{k}.json').read_text())
        assert [x['an'] for x in controle] == DATES
        assert all(x['vues'][0]['vue']==controle[0]['vues'][0]['vue'] for x in controle)
        lieux.append(dict(nom=v['name'],commune="Centre communal",
                     texte="Les époques réutilisent les bâtiments encore présents qui sont compatibles avec la date. Les constructions disparues restent très incomplètes. Le relief et une partie des rues viennent de la carte actuelle.",
                     photos={a:lire(communes/f'{k}-{a}.jpg') for a in DATES}))
    if bourgs:
        temoins=json.loads((ROOT/'versions/controles/Epoques/Temoins1925.json').read_text())
        assert {t['code'] for t in temoins}=={v['code'] for v in villes}
        for t in sorted(temoins,key=lambda t:t['nom']):
            k=t['code']
            controle=json.loads((bourgs/f'{k}.json').read_text())
            assert [x['an'] for x in controle]==DATES
            assert all(x['vues'][0]['vue']==controle[0]['vues'][0]['vue'] for x in controle)
            lieux.append(dict(nom=t['nom']+" · "+t['site'],commune="Repère documenté",
                texte="Photographie de référence IGN du "+t['date']+". "+t['legende']+" Les volumes et les matériaux sont estimés.",
                photos={a:lire(bourgs/f'{k}-{a}.jpg') for a in DATES}))
    modele = Path(__file__).with_name('galerie.html.in').read_text()
    cible.write_text(modele.replace('__RENDU__',json.dumps(lieux,ensure_ascii=False).replace('</','<\\/')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for arg in ('rendus','communes','cible'):
        parser.add_argument(arg, type=Path)
    parser.add_argument("--parcours",type=Path)
    parser.add_argument("--bourgs",type=Path)
    p = parser.parse_args()
    generer(p.rendus,p.communes,p.cible,p.parcours,p.bourgs)
