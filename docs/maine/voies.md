# Voies rapides et raccords de chaussée

Les corrections s'appliquent aux tronçons chargés dans les 29 communes. Elles utilisent le réseau de l'atlas et les mêmes sections en plan et en promenade. Les axes et les identifiants de routage restent inchangés.

## Contrôles sur la Maine

| Repère | Ce que montre la vue IGN | Traitement |
| --- | --- | --- |
| [Quai Félix Faure, trémie](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61001.225,6021914.301,-60734.943,6022086.187&WIDTH=1000&HEIGHT=646&STYLES=) | Deux chaussées de deux files entre des voies latérales | Les rives extérieures de la trémie suivent le profil de la chaussée. Le terre-plein s’adapte à l’écartement des deux sens. |
| [Quai Félix Faure, bifurcation](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61047.824,6021766.508,-60768.228,6021946.988&WIDTH=1000&HEIGHT=646&STYLES=) | Plusieurs branches se rejoignent près du stationnement | Chaque bord est testé par rapport à la surface de la voie directe. Le marquage de rive s’interrompt à l’ouverture. |
| [Quai Gambetta](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61899.048,6020003.511,-61638.959,6020171.399&WIDTH=1000&HEIGHT=646&STYLES=) | Une file supplémentaire rejoint la chaussée puis se détache | Les largeurs évoluent progressivement et les lignes des bretelles tiennent compte du profil de la voie directe. |
| [Quai du Roi de Pologne](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-62949.518,6018855.937,-62736.493,6018993.446&WIDTH=1000&HEIGHT=646&STYLES=) | Séparateur de largeur variable | Les deux rives se rapprochent à mesure que le terre-plein se rétrécit. |

Ces vues servent à contrôler des cas de figure. L'identification précise de chaque cadrage d'origine reste incertaine.

## Portée mesurée

- L'inventaire des voies rapides comporte **685 tronçons à sens unique**, soit **206,875 km**. Le calcul du profil repose sur 110 896 points espacés de 2 m au maximum. Il conserve 387 raccords vérifiés entre tronçons et traite 426 extrémités de largeur variable, contre 389 auparavant.
- Le calcul recherche la chaussée opposée à gauche du sens de marche, à l'exclusion des bretelles et des ouvrages. **74 842 points sur 334 tronçons** ont un voisin compatible. Il s’agit des points de calcul de chaque sens, sans dédoublonnage par paire. La largeur du séparateur provient de la distance projetée aux deux axes et des largeurs locales.
- Pour **189 bretelles**, la proximité d’une voie directe permet de tester les lignes intérieures et extérieures séparément. La recherche prend aussi en compte les branches qui aboutissent en pleine section. La mesure d’une proximité ne suffit pas à prouver une jonction réelle.
- Entre deux classes, la variation de largeur est distribuée sur 55 m au plus en voie directe et 24 m au plus sur une bretelle, dans la limite de la moitié de chaque tronçon. Les changements de teinte s'étendent sur 19 m au plus.

## Tirets en courbe

Un tiret reprend désormais à l'abscisse de **sa propre ligne décalée**, y compris après un marquage photographié. Le calcul additionne les segments de la ligne, même sous la portion occultée. La même méthode tient compte des traversées réservées sur les rues ordinaires.

Sur les 1 355 reprises mesurées à géométrie témoin constante, les écarts de phase de plus de 1 m passent de **67 à 0**. L'écart maximal passe de 2,883 m à moins de 0,001 m. Le contrôle rejoue les relevés des 322 tuiles des sols avec les largeurs de la version Grand-Maine, afin de comparer les mêmes retours de tirets. Il mesure la continuité mathématique dans le modèle, indépendamment de la matérialisation réelle des lignes.

Depuis la racine du dépôt avec les données extraites, lancer `node tests/maine-voies.mjs`, `node tests/corridors.mjs`, `node tests/reservations.mjs` et `node tests/chaussees.mjs` sous Node 24.

Les épaisseurs de béton, les raccords et les matériaux sont des estimations illustrées. L'image aérienne ne renseigne ni le profil vertical exact ni les espaces sous les tabliers. Sources © contributeurs OpenStreetMap sous ODbL, IGN BD TOPO et BD ORTHO sous Licence ouverte 2.0, Angers Loire Métropole.

## Vérification des 122 points latéraux signalés

Le [relevé des écarts](audit-reperes.csv) comprend 122 points à vérifier hors de la surface de leur propre tronçon, tous sur des sondes latérales. La vérification croisée avec les géométries d’origine donne les résultats suivants.

| Points | Explication |
| ---: | --- |
| 90 | Sur neuf tronçons de sept giratoires, le rayon extérieur est calé sur la vue IGN. La sonde suit le décalage théorique de l’axe OSM et peut dépasser la bordure modélisée de 1,12 m. |
| 24 | Les sondes tombent dans les emprises de refuges retirées de l’enrobé lors de la construction des surfaces. Les contours du mobilier visible sont parfois plus resserrés que le masque de réservation. |
| 5 | Sur la Levée Ligérienne à Mûrs-Erigné, les points sont à l’intérieur de l’emprise du bâtiment IGN. |
| 3 | Les points des bretelles 4550, 14044 et 12237 sont couverts par la section voisine. Ils franchissent le joint oblique de 1,7 à 7,6 cm. |

Ces observations n’établissent aucune coupure de circulation. Les emprises ont été conservées. Le relevé recense aussi séparément des extrémités proches et des arêtes superposées sur un ouvrage.
