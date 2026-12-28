# Contrôle du bâti des 29 communes

Le contrôle a confronté les **165 383 emprises en service** du jeu BD TOPO embarqué aux 290 fenêtres du modèle numérique de surface LiDAR HD de l’IGN. Il a modifié le dessin de **90 251 emprises**. Ce décompte porte sur des objets cartographiques. Plusieurs objets peuvent composer un immeuble.

| Intervention | Objets | Ce qui change |
|---|---:|---|
| Cotes de toiture | 88 972 | 1 045 553 sommets déplacés verticalement de 20 à 90 cm. Les coordonnées en plan et les triangles sont conservés. |
| Hauteur du front bâti | 1 606 | Les ombres du plan incliné, les hauteurs de façade et le dessin distant utilisent une estimation issue de la surface mesurée. |
| Rangs de baies résidentiels | 152 | L’espacement tient compte de la hauteur utile. Le nombre réel d’étages reste à vérifier sur place. |

Ces catégories se recoupent. Les attributs IGN restent intacts dans les fiches, y compris les valeurs estimées. Les teintes de la couche des hauteurs conservent leur signification.

## Mesures et portée

Les 290 grilles métriques fournissent 23 451 953 observations à l’intérieur des contours. **165 173** emprises contiennent au moins un centre de pixel valide. Pour **162 774** d’entre elles, au moins une cote du dessin initial est comparable après filtrage du sol et des retours trop hauts. Cela représente 22 205 270 couples de hauteurs. Le résidu absolu moyen initial est de 31,6 cm dans cet ensemble. Un indicateur d’alerte signale les 2 631 objets pour lesquels ce résidu dépasse un mètre en moyenne sur au moins 16 observations. Un arbre, un ouvrage contigu, un changement de date ou une erreur du modèle peuvent expliquer un écart.

Sur les 88 972 toits ajustés, le contrôle porte sur 15 311 868 couples admissibles. L’écart absolu moyen au MNS passe de **21,0 à 13,8 cm**. Le nombre d’écarts supérieurs à 50 cm passe de **1 426 798 à 786 360**. Sur les seuls 3 063 845 points réservés au contrôle, l’écart moyen passe de **21,1 à 15,4 cm** (−27,0 %). Les résultats portent sur les triangles numériques avant l’illustration cartoon. La grille provient de la même campagne IGN que le modèle et les points réservés servent au choix final. Ces chiffres mesurent la concordance avec cette grille. Ils ne constituent pas une précision topographique indépendante.

### Couverture par commune

Les deux dernières colonnes donnent l’écart absolu moyen en centimètres sur la partie réservée des toits ajustés. « Sans test » regroupe les emprises sans couple comparable. « Alertes » porte sur l’état initial.

| Commune | Emprises | Sans test | Alertes | Toits ajustés | Fronts | Rangs | Avant | Après |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Angers | 48741 | 492 | 1207 | 22098 | 464 | 44 | 21,1 | 15,7 |
| Avrillé | 8059 | 156 | 77 | 4565 | 67 | 6 | 21,8 | 15,9 |
| Beaucouzé | 4346 | 85 | 36 | 2299 | 61 | 1 | 18,2 | 13,1 |
| Béhuard | 219 | 2 | 9 | 115 | 0 | 0 | 28,2 | 20,2 |
| Bouchemaine | 4951 | 48 | 61 | 3011 | 35 | 4 | 23,1 | 17,0 |
| Briollay | 2793 | 29 | 44 | 1646 | 14 | 3 | 23,0 | 17,0 |
| Cantenay-Épinard | 2097 | 55 | 17 | 1185 | 14 | 1 | 22,9 | 16,4 |
| Écouflant | 4388 | 70 | 35 | 2228 | 50 | 2 | 18,1 | 13,0 |
| Écuillé | 744 | 16 | 19 | 430 | 4 | 0 | 22,8 | 16,1 |
| Feneu | 2210 | 45 | 32 | 1292 | 18 | 3 | 22,0 | 15,6 |
| Longuenée-en-Anjou | 5722 | 96 | 66 | 3427 | 31 | 1 | 20,8 | 14,3 |
| Montreuil-Juigné | 4700 | 85 | 35 | 2657 | 41 | 5 | 21,0 | 14,8 |
| Mûrs-Erigné | 5245 | 78 | 67 | 2661 | 52 | 2 | 22,2 | 16,3 |
| Le Plessis-Grammoire | 2481 | 72 | 47 | 1281 | 21 | 1 | 22,3 | 16,8 |
| Les Ponts-de-Cé | 8295 | 104 | 93 | 4680 | 79 | 8 | 20,8 | 15,6 |
| Saint-Barthélemy-d'Anjou | 6082 | 86 | 64 | 3427 | 117 | 30 | 18,9 | 13,9 |
| Saint-Clément-de-la-Place | 2133 | 31 | 31 | 1332 | 14 | 4 | 20,8 | 13,9 |
| Sainte-Gemmes-sur-Loire | 3693 | 35 | 26 | 2062 | 43 | 3 | 20,1 | 15,8 |
| Saint-Lambert-la-Potherie | 2141 | 37 | 17 | 1360 | 14 | 3 | 22,7 | 15,8 |
| Saint-Léger-de-Linières | 3161 | 52 | 33 | 1832 | 29 | 5 | 20,8 | 14,7 |
| Saint-Martin-du-Fouilloux | 1683 | 29 | 35 | 951 | 25 | 1 | 20,9 | 14,7 |
| Loire-Authion | 15500 | 319 | 211 | 9770 | 146 | 7 | 22,5 | 16,3 |
| Verrières-en-Anjou | 6708 | 150 | 90 | 3469 | 90 | 11 | 19,8 | 14,3 |
| Sarrigné | 768 | 18 | 17 | 478 | 4 | 0 | 23,6 | 16,3 |
| Savennières | 1581 | 23 | 31 | 910 | 4 | 1 | 23,4 | 16,7 |
| Soulaines-sur-Aubance | 1279 | 11 | 14 | 836 | 7 | 0 | 24,5 | 17,5 |
| Soulaire-et-Bourg | 1649 | 30 | 30 | 965 | 13 | 0 | 22,7 | 15,2 |
| Trélazé | 8542 | 245 | 89 | 4671 | 91 | 3 | 21,9 | 16,0 |
| Rives-du-Loir-en-Anjou | 5472 | 110 | 98 | 3334 | 58 | 3 | 22,2 | 15,7 |

## Méthode

1. Les anneaux et triangles passent de la projection locale au Lambert-93. Les trous intérieurs sont exclus. Une interpolation barycentrique compare les triangles à chaque centre de pixel couvert. Pour les volumes sans maillage, la référence initiale du diagnostic est le sol plus la hauteur BD TOPO.
2. Le solveur ajuste les hauteurs des seules surfaces MNS. Il respecte les paliers Blender, les objets issus directement du nuage classé, les édifices dédiés et les éléments de façade protégés. Il écarte les couples dont le désaccord dépasse 1,65 m et les retours incohérents avec le sol ou le toit. Il exige au moins 16 observations et les deux tiers des pixels.
3. Une cellule sur cinq est réservée selon sa position et l’identifiant du bâtiment. Six itérations pondèrent les résidus importants et pénalisent les déplacements des sommets peu documentés. Les déplacements de moins de 20 cm sont annulés. Le gain sur les cellules de calcul doit atteindre 11 % et 1,5 cm en moyenne. La validation rejette les solutions qui aggravent l’erreur absolue sur les cellules réservées ou augmentent le nombre d’écarts supérieurs à 50 cm.
4. Une hauteur de front est proposée sur une couverture presque plane avec au moins 24 points, un écart interdécile limité à 64 cm et une médiane cohérente avec le maillage. Les estimations de rangées concernent le résidentiel à partir de 40 m² avec un pas compris entre 2,7 et 3,5 m. Elles concernent les nombres absents ou incompatibles avec la hauteur. Aucun logement supplémentaire n’est déduit.
5. Le lecteur de la carte applique les écarts après les retouches de Belle-Beille. Le survol transmet les maillages corrigés au moteur de rendu. La promenade et l’export Blender utilisent les mêmes cotes. La vue de plan reste une représentation de l’emprise. L’ajustement des hauteurs s’y manifeste lors de l’inclinaison.

## Omissions et limites

L’index des objets en service et les tuiles ont les mêmes 165 383 identifiants. Le contrôle n’établit pas l’absence de constructions récentes manquant à cette édition de la BD TOPO. Les objets identifiés en construction, en ruine ou en projet restent hors du périmètre.

Les 157 628 toitures maillées de la version contrôlée comprennent les deux halles reprises depuis le premier inventaire. **7 755 volumes** restent représentés à partir de l’emprise et de la hauteur disponibles. Aucun ne réunit les critères d’une nouvelle surface fiable. Parmi les 2 609 objets sans comparaison exploitable, 210 n’ont aucun centre de pixel valide. Les façades cachées, lucarnes, matériaux et niveaux intérieurs ne se déduisent pas d’une grille verticale à un mètre. Les écarts importants demandent une nouvelle source datée avant toute substitution.

## Vérification de l’export

Blender 4.3.2 a reconstruit les six secteurs, puis [le vérificateur](../../../outils/architecture/verifier.py) a rouvert chaque scène. Il a retrouvé **165 383 identifiants**, 6 324 816 sommets et 8 155 208 faces. Chaque identifiant figure dans un seul secteur. Les coordonnées sont finies. L’exporteur a écarté 99 triangles de surface horizontale nulle ou négligeable. Les volumes sont des enveloppes ouvertes à la base. La vérification ne porte pas sur les intérieurs.

## Pièces de contrôle

- [Inventaire des 165 383 emprises, CSV compressé](inventaire.csv.gz). Décompresser puis ouvrir en UTF-8 avec le séparateur point-virgule. Les champs laissés vides indiquent une donnée absente ou une correction non retenue. Les coordonnées verticales sont en mètres. Les hauteurs relatives sont distinguées du sol en NGF.
- [Résultats détaillés par commune](bilan.json). Les champs avant et après contiennent les sommes d’erreurs absolues à diviser par le nombre de mesures. Les champs de contrôle se rapportent aux points réservés.
- [Requêtes des 290 rasters et empreintes SHA-256](rasters.json) et [outils de reproduction](../../../outils/saint-aubin/controle/).
- [Vérification des 382 tuiles de maillages](../../../tests/controle-bati.mjs) avec contrôle des coordonnées, des faces, des altitudes et des totaux.

Sources © IGN, BD TOPO et MNS LiDAR HD, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Découpage des communes d’[Angers Loire Métropole](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour).
