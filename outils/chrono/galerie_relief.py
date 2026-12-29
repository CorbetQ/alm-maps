"""Comparer le terrain historique avant et après intervention, caméra verrouillée."""
from pathlib import Path
import argparse
from galerie_sites import generer

fiches = [
    ('est', 'A11 · secteur d’Avrillé', 'Entrée est du tunnel', 'Au bord de l’ancienne piste, le sol retrouve une pente continue. Les croix au sol indiquent l’arrêt des vols en 1998. Les hauteurs précédant le creusement sont estimées.'),
    ('ouest', 'A11 · secteur d’Avrillé', 'Entrée ouest du tunnel', 'Le creux des deux portails disparaît sous la chaussée transversale. Certains chemins du plan actuel subsistent.'),
    ('ligny', 'Angers', 'Le quai de Ligny', 'Les maisons et leurs ailes sur cour, extrapolées des clichés de 1923 et de 1949, se dressent à nouveau sur le quai. La voie et le sol se rejoignent au pied du château.'),
    ('basse', 'Angers', 'Basse-Chaîne', 'Cette vue montre le départ du quai, avec la première rangée de façades. Le modèle reconstitue la pente vers le pont et conserve le promontoire du château.'),
    ('bazin', 'Angers', 'Quai René-Bazin', 'À proximité du pont de Verdun, le profil est raccordé au quai voisin. La hauteur du quai ancien reste une estimation.'),
    ('gambetta', 'Angers', 'Quai Gambetta', 'La surface suit la pente longitudinale des quais. Le lit de la Maine et le bâti situé en retrait conservent leurs données de référence.'),
    ('haute', 'Angers', 'Haute-Chaîne', 'Le passage inférieur de la voie rapide est comblé. La rue rejoint le pont au même niveau que le quai.'),
    ('serge', 'Angers', 'Vers Saint-Serge', 'Le relief de l’ancienne rive est estimé à partir de hauteurs conservées en ville. Certains aménagements ferroviaires et portuaires disparus restent à documenter.'),
    ('remblai', 'Angers', 'Au sud du château', 'L’emprise de la rocade actuelle est raccordée aux anciens terrains de la rive gauche, au sud de la Basse-Chaîne.'),
    ('troussebouc', 'A11 · ouest', 'Troussebouc', 'La double chaussée historique décrit une courbe vers Angers. Les boucles d’accès et la branche qui mènent au futur contournement disparaissent.'),
    ('echangeur', 'Beaucouzé', 'Franchissement de la D 775', 'Les pentes des quatre bretelles ont été reprises. Les deux chaussées traversantes sont maintenues, avec l’ancien chemin rural. Les deux bassins et le giratoire sont postérieurs à cette scène.'),
    ('couvert', 'A11 · secteur d’Avrillé', 'Partie souterraine', 'Contrôle du centre de la partie couverte. La correction des deux têtes du tunnel ne s’étend pas sur tout son tracé.'),
    ('viaduc', 'Angers', 'Viaduc de la Maine', 'Seules les approches du futur ouvrage sont concernées. Le lit de la Maine est protégé par les polygones d’eau de la carte.'),
    ('sortie', 'Angers', 'Raccordement est', 'À l’extrémité du contournement, le profil se raccorde au réseau déjà présent. Les changements sont localisés.'),
    ('sncf', 'Écouflant', 'Voie ferrée', 'Témoin en dehors du chantier. L’ancienne ligne ferroviaire et le terrain doivent rester en place.'),
    ('vallon', 'Mûrs-Érigné', 'La vallée de l’Aubance', 'Le remblai de l’autoroute, haut de plusieurs mètres, masquait le versant sur la carte ancienne. Le profil de la vallée s’appuie sur les prairies voisines.'),
    ('cholet', 'Mûrs-Érigné', 'L’ancienne route de Cholet', 'Avant les boucles autoroutières, la RN 260 rejoint la route de Cholet. Le tronçon oblique a été redessiné sur les prises de vue de l’IGN.'),
    ('perche', 'Mûrs-Érigné', 'Le coteau avant la rocade', 'La tranchée est refermée sur les premières dates. Dès 1980, le modèle tient compte du passage de la rocade.'),
    ('mur', 'Mûrs-Érigné', 'Le Grand Pressoir', 'La rocade existe déjà. Les bretelles postérieures et les niveaux de terrain ont leur propre calendrier.'),
    ('aubance', 'Mûrs-Érigné', 'Avant les grandes boucles', 'Le raccord de l’ancienne rocade et les abords du futur échangeur reçoivent des profils distincts.'),
    ('sud', 'Mûrs-Érigné', 'Au sud de l’Aubance', 'Le terrain est prolongé entre les versants qui encadrent les travaux. Les points situés dans le cours d’eau sont exclus.'),
    ('claveries', 'Mûrs-Érigné', 'Accès à la vallée', 'L’autoroute ne traverse pas encore la vallée. Les profils de 2000 proviennent des versants préservés autour des travaux.'),
    ('campagne', 'Mûrs-Érigné', 'Retour vers le plateau', 'À mesure que la route s’éloigne de la vallée, les couches de terrain rejoignent la pente des anciennes parcelles.'),
    ('ligny-1980', 'Angers', 'Après les démolitions', 'Vue témoin. Après 1970, les maisons du quai ont été démolies. L’aspect transitoire des chantiers de la voie sur berges reste à préciser.'),
    ('ouest-2010', 'A11 · secteur d’Avrillé', 'Portail ouest après travaux', 'Vue témoin. L’A11 est ouverte, la carte conserve les profils de la tranchée et de ses accès.'),
    ('est-2010', 'A11 · secteur d’Avrillé', 'Portail est après travaux', 'Vue témoin. La tranchée est désormais présente sur les deux versions de la carte.'),
]

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for arg in ('avant','apres','cible'):
        p.add_argument(arg,type=Path)
    opt=p.parse_args()
    generer(opt.avant,opt.apres,opt.cible,fiches,'Relief historique estimé')
