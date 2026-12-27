# Voirie détaillée et espaces piétons d’Angers Loire Métropole

Version 6 du 27 décembre 2026. [Carte](../../?sol=m065), [atlas des exemples](../../sols-v6.html), [rapport PDF](../../rapport-v6.pdf), [couverture communale](couverture.csv) et [définitions](methode.md).

## Portée de la modélisation

La carte présente un dessin interprété à l’échelle de l’agglomération. Le volet Sols et voies signale la chaussée la plus proche du centre dans un rayon de 24 m. La largeur et le nombre de voies indiquent chacun leur provenance. Ce ne sont pas des cotes de travaux. La restitution ne certifie pas l’accessibilité d’un passage ni sa réglementation.

- Le fond général et les ouvrages d’art restent simplifiés. Le détail des sols apparaît à partir de 1,55 pixel par mètre en vue stabilisée, plus tôt si la couche cyclable est activée. La coupe des ponts et tunnels garde ses profils et marquages indicatifs. Les vues rapprochées n’ouvrent pas la chaussée au-dessus des passages couverts.
- Les masques de peinture s’affichent à partir de 1,8 pixel par mètre. Les 363 fenêtres couvrent des secteurs des 29 communes. 27 ont fait l’objet d’un examen visuel. Le centre de l’image peut se trouver dans une fenêtre sans qu’un marquage y soit visible. Les omissions, les bandes discontinues et les objets confondus avec de la peinture restent possibles. Jusqu’à dix fenêtres proches du centre sont affichées à la fois.
- Dessin donne la priorité aux détections et régularise les contours de 19 356 bandes. Les peintures issues d’OSM sont schématiques. Parmi les traversées sans marquage renseigné, 179 ont un indice photographique. Les autres ne reçoivent pas de zébra par défaut. Les peintures synthétiques sur les routes de surface sont masquées autour des traces pour limiter les doubles contours. Les tracés des rives, l’emplacement précis des flèches et la largeur des bandes cyclables restent souvent estimés.
- Traces montre les pixels de peinture isolés, en blanc ou en jaune avec opacité graduée. Les hauteurs, dalles tactiles et couleurs des sols restent illustrées. L’absence de trace n’établit pas l’absence de peinture.
- Photo IGN applique les pixels de BD ORTHO aux emprises de surface à partir de 2,8 pixels par mètre. 82 images locales sont complétées si nécessaire par le WMS de la Géoplateforme. Les échecs de chargement laissent le dessin en place. Lorsque ce mode est choisi, les requêtes vers l’IGN indiquent le secteur de la carte. Les ombres, voitures et décalages entre les dates de prise de vue sont conservés.
- Les clichés Panoramax sont des comparaisons consultables dans le rapport. Ils n’ont pas été étirés sur le sol. Les dates, l’orientation et les sources sont conservées dans [l’index des photos](rue/index.json).

## Comment les axes ont été complétés

Le [référentiel de voies ALM et IGN](https://data.angers.fr/explore/dataset/troncons-voies-alm/) comprend 64 072 objets dans l’extraction. Le calcul confronte les axes et leurs tangentes à des intervalles d’environ 6 m. Les correspondances sont limitées en distance et en orientation, avec une proportion minimale de 62 % d’échantillons compatibles. Les zéros servent de valeurs manquantes. Les sens, les catégories de route, les dimensions plausibles et les niveaux des ouvrages déterminent si les attributs peuvent être transférés. Un tronçon ALM peut couvrir seulement une partie du tracé d’OpenStreetMap.

La comparaison a retenu 21 371 tronçons OSM. Parmi eux, 1 294 présentent deux nombres de voies explicites différents et 342 deux largeurs qui diffèrent de plus de 1,5 m. La priorité revient aux valeurs OSM déjà renseignées. Le complément ALM apporte 14 764 largeurs, 13 544 nombres de voies et 128 axes supplémentaires. Les attributs restent ceux du tronçon entier. Les changements de largeur à l’approche d’une voie d’insertion demandent une vérification spécifique.

Pour 2 087 sections de traversée, les bordures OSM de part et d’autre définissent un élargissement local par interpolation le long de la chaussée. Après regroupement, 2 016 emprises corrigent les raccords. Le modèle général ajoute des hauteurs conventionnelles de 12 cm sur trottoir, 7 cm sur parvis et 16 cm sur parterre. Les contacts abaissés suivent les attributs de bordure. Le carrefour Maine–Buffon a aussi reçu un complément graphique local des rives et des lignes d’arrêt d’après la fenêtre m004 et une vue de rue.

Le [réseau cyclable métropolitain](https://data.angers.fr/explore/dataset/voies-cyclables-angers-loire-metropole/) documente 2 679 tronçons. La couche localise les aménagements, y compris les espaces partagés. Le calcul de proximité et de côté apporte 66 bandes latérales complémentaires. Les traits de cette couche ne représentent pas tous des séparateurs peints.

## Sources et données

- [Axes, priorités et traversées](voies.md) et [comptage OSM avant compléments](communes.csv).
- [Places et documents d’aménagement](places.md), [plans et arrêtés d’autres communes](documents.md), [emprises de stationnement](parking.md).
- [Méthode de détection](photos.md), [fenêtres et requêtes IGN](fenetres.json) et [restitution vectorielle](zebras.md).
- [Données de la version 5 sur les ouvrages](../ouvrages.md).
- © Contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), extrait régional Geofabrik du 25 décembre 2026. Base dérivée de voirie et aménagements cyclables sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Angers Loire Métropole](https://data.angers.fr/) et © IGN pour les tronçons et la BD ORTHO sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Vues de rue © mw014 via Panoramax IGN, Licence Ouverte 2.0.

## Réutilisation de la base

La base vectorielle est accessible aux visiteurs autorisés via [index.json](index.json). Pour chaque identifiant de cellule, ajouter l’extension .bin dans ce répertoire puis décompresser en gzip et lire le JSON en UTF-8. Dédupliquer par uid. Le champ kind distingue les familles. xy donne les sommets et holes les anneaux intérieurs. w est exprimé en mètres et n compte les files. Les champs wn et nn indiquent la provenance. ALM et OSM identifient les sources renseignées, width une largeur explicite de tablier, les autres valeurs des estimations. Les emprises de catégorie paint portent le nom du PNG, l’origine en haut à gauche, le pas et les dimensions en pixels. Les données géographiques s’expriment dans la grille de Mercator EPSG:3857 translatée sur la longitude −0,555° et la latitude 47,47°, multipliée par le cosinus de cette latitude et orientée avec y vers le sud.
