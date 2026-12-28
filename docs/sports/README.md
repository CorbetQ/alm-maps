# Équipements sportifs de la métropole angevine

Les **29 communes** sont représentées. Les 1 275 objets extérieurs comprennent des aires de jeu, des bassins, des tronçons de piste, des équipements ponctuels et des parties de parcours de golf. Un même complexe peut en réunir plusieurs.

## Lieux à explorer

| Site | Travail réalisé | Limite principale |
|---|---|---|
| Stade Raymond-Kopa, Angers | Aire de jeu de 105 × 68 m dans la pelouse de 116,83 × 75,58 m. Quatre tribunes, drapeaux, bancs, auvents nervurés et gradins en rangées. | Les rangées sont stylisées. Leur nombre ne renseigne pas sur la capacité du stade. |
| Stade Josette et Roger Mikulak, lac de Maine | Piste rouge et couloirs autour de la pelouse, buts en H et tribune orientée. | Les arcs et les départs décalés sont reconstitués. |
| Centre AquaVita, Angers | Huit couloirs dans le bassin de 50 m, lignes d’eau, plots, plage et tubes sinueux côté nord. | Le tracé vu du ciel ne donne pas les hauteurs de chaque section du toboggan. |
| Piscine Tournesol, Trélazé | Coupole de 36 m de diamètre, panneaux radiaux, bandeau vitré, lanterneau, ouvertures et annexe latérale. | La courbure et les détails de l’ossature sont estimés sur l’emprise IGN. Le toit reste fermé. |
| Complexe sportif de la Venaiserie, Saint-Barthélemy-d’Anjou | Anneau d’athlétisme ovale, couloirs et terrain central. | Calage sur le plan, tracé des couloirs paramétrique. |
| Centre aquatique La Baleine Bleue, Saint-Barthélemy-d’Anjou | Grand bassin extérieur d’environ 25 m, couloirs, plots et bassin annexe. | Les bassins couverts restent sous leur bâtiment. |

## Registres

- [Bilan communal](communes.csv) avec nombre de fiches du ministère, objets dessinés et empreintes de bâtiments sportifs.
- [Aires et objets](aires.csv) avec identifiant source, point central en WGS 84, dimensions en mètres et référence au cadrage IGN. Les dimensions du jeu n’ont de sens que pour les terrains rectangulaires. Les lignes libres et les ponctuels portent une taille d’affichage ou de recherche spatiale.
- [Bâtiments sportifs](batiments.csv) avec les identifiants des 309 volumes IGN étudiés. Cinq volumes délimitent les quatre tribunes du stade Raymond-Kopa. Neuf autres tribunes sont orientées vers la surface de jeu voisine. La piscine Tournesol a un traitement propre. Sur 140 salles proches de fiches d’intérieur, un brise-soleil stylisé habille un grand pan de mur. Pour les 154 autres volumes le bâti existant est conservé.
- [Data ES](data-es.csv) recense 1 510 équipements du ministère des Sports répartis sur 580 installations. Le fichier inclut les salles, activités nautiques, circuits de randonnée et équipements partagés.
- [Terrains IGN](terrains-ign.csv) compare les 556 emprises BD TOPO en service retenues dans les limites communales. Une correspondance indique un recouvrement géométrique ou une emprise reprise. Une ligne vide demande une vérification complémentaire.
- [Photographies](vues.csv) indique le cadrage, le crédit et l’empreinte SHA-256 de chaque image reçue. Ouvrir le lien de la ligne dont la référence figure dans le registre des aires pour comparer la vue aérienne.

Les périmètres des recensements diffèrent. Par exemple, plusieurs agrès ou greens d’un parcours peuvent relever d’une seule installation. Les chiffres communaux ne permettent donc pas de déduire un taux de complétude en divisant le nombre d’objets par le nombre de fiches.

## Comment les emprises ont été reconstruites

1. **Calage des plans.** La géométrie locale est exprimée en mètres. L’extraction retient les chemins et nœuds OSM dans le territoire, puis confronte leurs polygones aux terrains de sport IGN. Elle privilégie les détails OSM lorsqu’une emprise IGN couvre plusieurs surfaces, avec un seuil de recouvrement de 29 % de la plus petite surface. L’atlas intègre 1 218 objets OSM et 57 objets supplémentaires issus des plans IGN. Les piscines explicitement privées restent dans la couche d’origine. Elles ne reçoivent pas de lignes de compétition.
2. **Dimensions.** Les axes sont dérivés du rectangle orienté de chaque emprise. Le rapprochement automatique retient les équipements extérieurs de type compatible dans une zone de 14 à 39 m du centre, avec quelques exceptions pour les grands terrains. Au total 381 objets ont une fiche proche, représentant 376 identifiants distincts. La présence d’une fiche ne garantit pas l’identité de l’équipement. Des dimensions plausibles et compatibles avec l’emprise servent au traçage. À défaut, des dimensions usuelles sont adaptées au polygone. Les terrains incomplets ou irréguliers n’ont pas tous de marquage.
3. **Vues aériennes.** La campagne comprend 840 fenêtres de 340 × 340 m de la BD ORTHO. Parmi celles-ci, 553 sont utilisées comme cadrage le plus proche des 1 275 objets. Le centre de chaque objet est dans son cadrage. Les grands circuits peuvent en dépasser. La médiane de 99 échantillons de la partie centrale de 824 surfaces guide le choix de la palette. Les ombres, saisons, travaux et couleurs de l’image peuvent induire des écarts. Les principaux sites ont aussi été examinés visuellement.
4. **Vues de rue.** 46 photographies Panoramax distinctes ont été examinées sur planche. Les vues de Jean-Bouin, de Belle-Beille, d’AquaVita et des terrains multisports aident à lire les façades, les clôtures et les matériaux. Plusieurs clichés ne montrent qu’un accès, un panneau ou même un tunnel, comme I490150025. Ils sont conservés dans le journal des sources mais ne justifient pas un détail architectural. Le registre ne prouve pas une vérification photographique de chaque équipement.
5. **Affichage.** La vue plane et les textures de sol du survol et de la promenade réutilisent les mêmes tracés. Les filets, buts, paniers, gradins et autres volumes se simplifient avec la distance. Les emprises sont indexées dans des cellules de 480 m. Les chemins graphiques visibles sont mis en cache et les anciens dessins de terrain sont écartés par identifiant.

## Portée et réutilisation

L’objectif est une carte de reconnaissance en style illustré. Les couloirs, lignes, hauteurs, rangées de sièges, protections solaires, clôtures et équipements ponctuels ne constituent pas un relevé de chantier. La modélisation se limite à l’extérieur. Les aires naturelles, les circuits complets, les activités en salle et les équipements sans géométrie exploitable restent documentés à des niveaux différents. La présence sur la carte ne donne aucune indication d’autorisation d’accès.

- © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, extrait [Geofabrik Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026.
- © IGN, BD TOPO et BD ORTHO, [Géoplateforme](https://geoservices.ign.fr/), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les millésimes des images et des plans peuvent différer.
- © ministère chargé des Sports, [Data ES](https://equipements.sports.gouv.fr/explore/dataset/data-es/), Licence Ouverte 2.0.
- [Panoramax](https://panoramax.fr/) et auteurs indiqués dans le registre, Licence Ouverte 2.0 ou [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) selon le fichier. Les photographies sources restent chez leurs diffuseurs. L’application n’a besoin d’aucun téléchargement d’images pour ce rendu.

Les commandes et les dépendances figurent dans [outils/sports](../../outils/sports).
