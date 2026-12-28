# Les repères d’Angers Loire Métropole

[Scène Blender 4.3](reperes.blend) · [Inventaire et références par lieu](inventaire.md) · [Métadonnées des prises de vue](sources.json) · [Script Blender](../../outils/reperes/blender.py)

[Ouvrir les 243 comparaisons entre le modèle et la vue IGN](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Maison-d-Adam-2.1.0-reperes.pdf) · [Sources supplémentaires et lieux à vérifier](../../versions/controles/Photographies-2.1.0.md)

La scène s’ouvre sur le Grand Théâtre et la place du Ralliement. Dans Blender, rechercher le nom d’un lieu dans l’arborescence, sélectionner un de ses objets puis appuyer sur la touche point du pavé numérique pour le cadrer. Les collections séparent les surfaces mesurées, les équipements, les espaces publics et les arbres. La bibliothèque de 28 modèles de base est masquée à l’ouverture. Les noms des établissements reprennent les données publiées lors du relevé.

## Ce qui change sur la carte

| Repère | Correction réalisée | Limite de la reconstitution |
|---|---|---|
| Grand Théâtre et Muséum | Deux profils distincts de coupole, avec nervures, lanternon ou épi. Recentrage sur les sommets du modèle de surface. | Le dessin des nervures est simplifié. |
| Place du Ralliement | Trois bassins aux emprises [ouest](https://www.openstreetmap.org/way/193089523), [sud](https://www.openstreetmap.org/way/1012896818) et [est](https://www.openstreetmap.org/way/1012896819) remplacent le décor central. Six parasols reprennent la terrasse rouge de l’orthophoto. | Mobilier saisonnier. Les jets d’eau sont illustratifs. |
| Château à motte de la Haie-Joulain | Le donjon était dessiné au centre de la basse-cour. Il reprend le bâtiment IGN 44934969, environ 38 m plus au sud, avec encorbellement et planches verticales. La géométrie ordinaire est retirée quand le donjon apparaît. | Les maisons voisines sont conservées. |
| Moulin de la Garde | La photo de 2011 montre une hucherolle, un moyeu et un cordage. Les quatre ailes ajoutées auparavant ont été retirées. | L’état actuel des ailes reste à vérifier. |
| Dolmen de la Pierre Césée | Dalle irrégulière sur six supports asymétriques, d’après la vue latérale de Kormin. | La végétation masque la dalle sur l’orthophoto. |
| Haras, Molière et Saint-Laud | Niveaux ajourés, nervures de couverture aux Haras, couronnement annulaire à Molière, véhicules et verrières sur les parkings Saint-Laud. | Les neuf voitures du relevé ne représentent pas l’occupation en direct. |
| AquaVita, Pignerolle et lac de Maine | Bassin de 50,6 × 21 m à huit lignes d’eau, quatre parterres géométriques et points d’amarrage du ponton. | Alignements relevés sur les vues du ciel. Les petits accessoires sont interprétés. |
| Entreprises, grandes surfaces et bureaux | Châssis de toiture, joints et acrotères adaptés aux pans. Profil de membrane pour L’Atoll et IceParc. Quarante bâtiments commerciaux, logistiques, de service ou de stationnement reçoivent des porches, des parois et une signalétique. | Onze accès sont associés à un nœud d’entrée OSM. Les vingt-neuf autres sont estimés et ne servent pas à guider un itinéraire. |
| Gares et parcs | Les petits abris de quai reprennent les dimensions et orientations de la carte. Les 2 123 houppiers mesurés dans 27 parcs passent à trois silhouettes de proximité selon le rapport hauteur sur rayon. | Le rapport de forme n’identifie pas une espèce botanique. |

## Couverture et preuves

Le tableau recense **243 fiches**. Il inclut des sites conservant leur architecture spécifique comme la cathédrale Saint-Maurice, le château d’Angers, la Maison d’Adam et le château de Pignerolle. Les fiches de certains établissements se partagent la même enveloppe. D’autres décrivent un parc, une place, une halte ou un campus de plusieurs bâtiments.

- 260 vues IGN BD ORTHO distinctes couvrent les 243 fiches. Dix-sept lieux disposent d’un cadrage complémentaire.
- 611 vues Panoramax distinctes et 57 références Wikimedia Commons figurent dans le dossier documentaire. 200 fiches disposent d’au moins une référence photographique complémentaire, dont 171 en ont au moins trois. Les 43 autres disposent seulement d’orthophotographies. Certaines photos montrent un accès, un panneau ou une haie. Ces nombres ne mesurent pas la visibilité des façades.
- Le fichier de placement contient 282 identifiants BD TOPO, dont 280 avec surface LiDAR. Sur 156 bâtiments, 5 400 détails de toiture ont été placés. Les autres sont traités par les profils de rive, les accès ou les modèles spécifiques déjà en place, selon les cas.
- Le total regroupe 3 874 petits châssis, 1 066 verrières, 239 tronçons de faîtage, 209 surfaces sombres figurées en panneaux, neuf voitures, deux coupoles et un couronnement annulaire. Un motif visible du ciel peut correspondre à un extracteur, une trappe ou une ombre. La classification reste une interprétation graphique.

Les liens ouvrent les sources chez les producteurs. Les photographies originales ne sont pas redistribuées ici. Les dates, crédits, licences disponibles et identifiants sont dans [sources.json](sources.json). Les orthophotos WMS sont susceptibles d’évoluer. Le hachage du fichier observé permet de détecter un changement.

## Méthode de placement

Les limites des toits proviennent de la [BD TOPO](https://www.data.gouv.fr/datasets/bd-topo-r/). Après exclusion des bords et cours intérieures, le traitement recherche les contrastes locaux sur les prises de vue IGN, puis ajuste des rectangles orientés. Les petits côtés retenus mesurent de 0,82 à 6,5 m. Le grand côté est limité à 32 m et le contour couvre au moins 62 % du rectangle. Les faîtages sont recherchés séparément par détection de lignes et comparaison des altitudes de part et d’autre. Une interpolation barycentrique sur les triangles du [MNS LiDAR HD](https://www.data.gouv.fr/datasets/mns-lidar-hd) donne le niveau local et l’inclinaison des appuis. Les châssis détectés automatiquement sont écartés lorsque l’écart d’ajustement dépasse 33 cm. Les coordonnées des coupoles, de la rampe et de plusieurs toits complexes ont été relevées séparément.

[releves.json](../../outils/reperes/releves.json) conserve les décisions de placement. L’ordre de chaque détail de toiture est `module, x, y, largeur, profondeur, hauteur, altitude NGF, angle, pente longitudinale, pente transversale`. Un élément au sol utilise les six premiers champs et l’angle, puis reçoit l’altitude locale du terrain. Le repère en mètres est le Mercator réduit à 47,47° N, centré sur 0,555° O et 47,47° N. X pointe vers l’est, Y vers le sud dans la carte et vers le nord dans Blender.

Les cotes de référence proviennent du [terrain LiDAR HD](https://www.data.gouv.fr/datasets/mnt-lidar-hd) et de la BD ORTHO de l’IGN, sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les accès, bassins et points d’intérêt utilisent les données des [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL. [Panoramax](https://panoramax.xyz/) et [Wikimedia Commons](https://commons.wikimedia.org/) apportent les vues de comparaison.

## Reproduire et contrôler

Depuis la racine du dépôt, ces commandes régénèrent les modules mobiles et contrôlent les deux modes de rendu.

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P outils/reperes/blender.py
node tests/reperes.mjs
```

La commande suivante reconstruit en plus la scène éditable. Elle requiert les données cartographiques de la version installées dans `app/src/main/assets/atlas/data`, en particulier les répertoires `mns`, `toits` et `terrain`.

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P outils/reperes/blender.py -- --scene
```

La scène de travail, rouverte avec Blender 4.3.2, contient 2 611 objets et 488 maillages. Les parois sous le MNS sont des jupes verticales de contrôle. Les textures de façade, les lettres, les profils de rive, les petits abris et les points d’amarrage sont assemblés dans la carte à partir des murs et tracés chargés. Pour corriger un placement dans la carte, modifier le fichier de relevés puis régénérer les modules. Le script ne relit pas les retouches faites directement dans le fichier Blender.

Le test contrôle la triangulation, les coordonnées, le rattachement des 40 emprises supplémentaires, l’absence de détails de toit sans MNS et la surface projetée dans les deux modes. Sur le même lot synthétique de contrôle, le survol émet 267 454 triangles à 22 pixels/m et 63 594 à 1,3 pixel/m. La réduction résulte du remplacement des petits volumes distants par deux triangles inclinés et du masquage des détails sous le seuil de lisibilité. Ce décompte cumulé ne mesure ni les images par seconde ni la consommation d’un téléphone.
