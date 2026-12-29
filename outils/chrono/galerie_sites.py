"""Planche à curseur comparant deux révisions du même moteur au même instant."""
from pathlib import Path
import argparse
import json
from galerie import lire

fiches = [
    ('front', 'Angers', 'Abattoirs du Front de Maine', 'La cour, la halle centrale et les pavillons d’entrée reprennent le tracé du site de Jules Blitz. Les arbres actuels qui traversaient les halles sont masqués.'),
    ('chanvre', 'Angers', 'Filatures Bessonneau', 'Les anciens ateliers ont des toits à deux versants ou en dents de scie. Le plan de 1900 est extrapolé à partir de vues plus tardives, dont une photographie de 1919.'),
    ('hangars', 'Avrillé', 'L’aérogare et les hangars', 'Les hangars, l’école et l’aérogare reprennent les positions observées sur les photographies aériennes. Les six avions illustrent l’activité du terrain.'),
    ('puits-7', 'Trélazé', 'Monthibert · puits 7', 'Le musée numérique de Trélazé date du 1ᵉʳ août 1976 la mise en place du chevalement. En 1965, seul le bâtiment voisin figure dans la restitution.'),
    ('mail', 'Angers', 'Jardin du Mail', 'Le kiosque, la fontaine et les parterres accompagnent désormais la promenade. Les couleurs du jardin et le tracé fin des massifs restent indicatifs.'),
    ('kiosque', 'Angers', 'Kiosque du Mail', 'Charles Demoget dessine un kiosque à douze côtés sur un soubassement d’un mètre. Les piédestaux de granit et les guirlandes sont issus des descriptions et photographies municipales.'),
    ('alloyau', 'Angers', 'Le pré d’Alloyau', 'Le plan de 1899 permet de situer l’ancien abattoir d’Édouard Moll. La profondeur de la cour et la hauteur des ailes restent estimées.'),
    ('piste-1950', 'Avrillé', 'La prairie de vol', 'Les photographies de 1949 montrent le terrain d’aviation et des cultures au nord, à l’emplacement du futur parc du végétal.'),
    ('piste-1965', 'Avrillé', 'La piste en herbe', 'Les clichés de 1964 et 1965 montrent la prairie. La mosaïque IGN de cette période inclut un vol de 1979 qui montre déjà la piste revêtue.'),
    ('pistes', 'Avrillé', 'Piste 13/31', 'Le vol du 16 septembre 1979 permet de situer la piste en dur et de restituer les raccords aux aires de stationnement.'),
    ('piste-2000', 'Avrillé', 'La piste après la fermeture', 'L’aérodrome ferme en octobre 1998. Les croix blanches qui condamnent la piste sont encore visibles sur les photographies de 2002.'),
    ('aero', 'Avrillé', 'Le terrain avant le béton', 'L’implantation des hangars suit les clichés obliques et verticaux du terrain. La prairie sert alors aux décollages et aux atterrissages.'),
    ('aero-2000', 'Avrillé', 'Les hangars désaffectés', 'Plusieurs bâtiments subsistent après le départ des avions. Leur volume et leurs toitures s’appuient sur les photographies de la DGAC et de l’IGN.'),
    ('front-1980', 'Angers', 'Les halles réaffectées', 'L’abattoir a cessé son activité. La bretelle du pont de la Basse-Chaîne a remplacé l’un des pavillons encore visibles en 1965.'),
    ('chanvre-1965', 'Angers', 'Bessonneau avant la fermeture', 'Les clichés IGN de 1960 et de 1965 aident à retrouver les halles de l’usine peu avant sa fermeture en 1966.'),
    ('puits', 'Trélazé', 'Les Fresnais · puits 25', 'Les jambes de force et les molettes dominent le puits. En 2010, une partie des annexes observées sur les photographies anciennes a disparu.'),
    ('fresnais-26', 'Trélazé', 'Les Fresnais · puits 26', 'La halle et ses annexes font face au puits sur l’autre rive de la route. Les dimensions du chevalement restent des estimations.'),
    ('ardoise', 'Trélazé', 'Les deux puits des Fresnais', 'Cette vue d’ensemble montre les implantations de part et d’autre de la voie conservée dans la scène.'),
    ('puits-7-1965', 'Trélazé', 'Avant le chevalement rouge', 'Une petite construction occupe le carreau. Le chevalement métallique de Monthibert 7 n’apparaîtra que dans la vue de 1980.'),
    ('puits-3', 'Trélazé', 'Monthibert · puits 3', 'La tour et les ateliers s’appuient sur la première série de vues aériennes. Les couleurs sont interprétées.'),
    ('champ-robert', 'Trélazé', 'Champ-Robert', 'Les ateliers suivent la courbe de la voie. Comparez les charpentes et les bâtiments annexes en zoomant dans l’application.'),
    ('grand-maison', 'Trélazé', 'Grand-Maison', 'La tour s’accompagne de trois bâtiments. Une carte ancienne montre des installations antérieures, dont la position exacte reste incertaine.'),
    ('ermitage-6', 'Trélazé', 'L’Hermitage · puits 6', 'L’orientation des jambes de force et des ateliers aide à lire le sens d’extraction du puits.'),
    ('ermitage-8', 'Trélazé', 'L’Hermitage · puits 8 bis', 'Une halle à plusieurs travées occupe encore le côté du puits sur les clichés de 1949.'),
    ('mail-1950', 'Angers', 'Le Mail après-guerre', 'La photographie de 1949 donne les principaux tracés autour du bassin. Les aménagements contemporains destinés aux jeux restent masqués.'),
    ('mail-1980', 'Angers', 'Le Mail et son bassin', 'L’alignement du kiosque, du bassin et des parterres demeure lisible sur les différentes prises de vue de l’IGN.'),
    ('mail-2010', 'Angers', 'Le Mail au XXIᵉ siècle', 'Les allées et la fontaine reprennent les contours de l’atlas détaillé. La photographie de 2005 documente l’ornementation du kiosque.'),
]

def generer(avant, apres, cible, fiches=fiches, credit='Musée numérique de Trélazé · DGAC'):
    def index(dossier):
        return {r['capture']:r for r in json.loads((dossier/'controle.json').read_text())}
    a,b=index(avant),index(apres)
    assert a.keys()==b.keys()=={x[0] for x in fiches}
    lieux=[]
    for cle,commune,nom,texte in fiches:
        assert a[cle]['vues'][0]['vue']==b[cle]['vues'][0]['vue']
        assert a[cle]['an']==b[cle]['an']
        date=a[cle]['an']
        lieux.append(dict(nom=nom, option=f'{nom} · {date}', commune=f'{commune} · {date}', texte=texte,
            photos={'Avant':lire(avant/f'{cle}.png'),'Après':lire(apres/f'{cle}.png')}))
    modele=Path(__file__).with_name('galerie.html.in').read_text()
    modele=modele.replace('Les époques en 3D','Avant et après la restitution').replace('Rendus du moteur 3D','Avant et après')
    modele=modele.replace('Inverser les deux dates','Inverser les vues').replace('Lieu ou commune','Lieu et année')
    modele=modele.replace('Ces captures comparent le même point de vue.', 'Même date et même caméra. À gauche, la version précédente. À droite, la restitution retravaillée.')
    modele=modele.replace('À gauche, la version précédente. À droite, la restitution retravaillée.', '« Avant » désigne la version précédente et « Après » la nouvelle restitution.')
    modele=modele.replace('<a href="https://github.com/CorbetQ/alm-maps/tree/developpement/voyage-dans-le-temps/versions/controles/Epoques">Sources et méthode</a>', credit)
    cible.write_text(modele.replace('__RENDU__',json.dumps(lieux,ensure_ascii=False).replace('</','<\\/')))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for arg in ('avant','apres','cible'):
        p.add_argument(arg,type=Path)
    opt=p.parse_args()
    generer(opt.avant,opt.apres,opt.cible)
