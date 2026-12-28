# AquaVita · Géométrie des voies

Les couches partagées par le plan, le survol et la promenade ont été reprises à l’échelle de l’agglomération. Le [cas de référence de l’A11](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-63666.999,6022939.626,-62658.088,6023484.024&WIDTH=2728&HEIGHT=1472&STYLES=) permet de retrouver la zone signalée entre le centre de maintenance Irigo et AquaVita. Les deux captures initiales ont servi à localiser les défauts. La géométrie de détail utilise les données ouvertes. Aucune image Google ou Apple n’est intégrée.

## À regarder

En plan, les voies en direction opposée gardent leur propre axe. Les voies de sortie se séparent après les zébras. En inclinant la caméra, on voit les portiques, le talus sud, la jonction de la trémie à l’ouest et le pont à l’est. La partie souterraine apparaît en pointillés sur le plan. Les accotements clairs, le ton ardoise et la hiérarchie des voies s’inspirent de la lisibilité des plans de navigation.

[Comparateur de vues, à télécharger et ouvrir dans un navigateur](https://github.com/CorbetQ/alm-maps/releases/download/v2.4.0/Angers-Loire-Carte-2.4.0-Comparateur.html) · [Rapport PDF](../versions/2.4.0-AquaVita.pdf)

## Traitements communs

- **Terrain.** Le [relief](terrain.md) utilise les grilles IGN au pas de 5, 2 et 1 m. Les 219 masques de végétation ont été recalculés à partir des classes de la BD ORTHO sur une matrice de 4 m. La fermeture morphologique supprime les petits trous clairs. Le lissage lit une marge de douze cellules sur les dalles voisines. Les talus sont intégrés avant les sols, voies et équipements au lieu de reposer sur un contour de pelouse à gros polygones.
- **Rues.** Les courbes quadratiques bornées à 1,45 m de recul et à 31 % des côtés adjacents sont identiques sur les rives et le remplissage. Les limites de stockage sont protégées. Les îlots et les trous restent découpés. Les bords de voies utilisent une normale commune en cas de petits changements de largeur. Les intersections interrompent le marquage même si elles coïncident avec la fin d’un axe. Les morceaux d’une même rue peuvent se rejoindre sans effacer un passage piéton. Les détails s’affichent dès 1,16 pixel logique par mètre à l’arrêt, contre 1,55 auparavant.
- **Réseau rapide.** Les 685 tronçons à sens unique des classes rapides hors ponts, giratoires et tunnels mesurent 206,88 km cumulés, les deux chaussées comptant séparément. Leurs sections sont interpolées sur au plus 45 m avant et après la jonction, 17 m sur les bretelles. La largeur et la normale sont communes aux deux extrémités appariées. Les marques de rive s’interrompent aux raccords des bretelles. Sur les axes autoroutiers avec espace disponible, le cycle indicatif de la bande d’arrêt d’urgence est de 39 m de trait et 13 m d’intervalle.
- **Ouvrages.** Le [registre des ouvrages](ouvrages.md) détaille les 849 axes portés, 184 tabliers multi-axes, le traitement des voies ferrées et les précautions sur les piles. Les noms des routes inférieures sont décalés ou masqués en cas de conflit avec un tablier transversal à l’écran. Les protections, les marquages et le profil d’approche sont calculés dans le même repère. Les mesures de la géométrie interne ne donnent pas la précision topographique dans la rue.

## Intervention spécifique devant AquaVita

La base locale est centrée en (−932, −2758) dans le plan métrique du projet, axes (0,902, −0,4312) et (0,4312, 0,902). Les rives, les deux pointes séparant les bretelles, les zones hachurées et les deux portiques sont dessinés sur environ 529 m. Des courbes cubiques relient les parties droites aux bretelles. Le parking, le giratoire et les massifs du talus sont représentés à partir du même cadrage. Les intervalles entre plantations, hauteurs et panneaux directionnels restent interprétés. Les panneaux ne portent pas d’information réglementaire. Les matériaux emploient une palette stylisée.

## Contrôles et limites

Depuis la racine du dépôt, après installation des données de l’atlas, exécuter les contrôles suivants.

```bash
node tests/corridors.mjs
node tests/ouvrages.mjs
python3 tests/terrain.py
node tests/raccords-terrain.mjs
node tests/variantes.mjs
node tests/volumes.mjs
```

Le contrôle des axes rapides parcourt 39 644 sections. Il compare les rives des 387 paires réciproques, dénombre 411 extrémités avec changement de largeur et 109 extrémités de bretelles connectées à un axe principal. Les intersections qui changent de niveau ne sont pas soudées par simple proximité. Les mesures portent sur les données du dépôt. Certains changements de classe, jonctions obliques et entrées d’ouvrage peuvent encore présenter un dédoublement de peinture ou une variation de teinte. Le relief et les masques de végétation restent interpolés. Les panneaux, les lignes de rive et les distances ne sont pas des consignes de conduite.

Les contrôles photographiques sont ciblés. Ils ne constituent pas une inspection individuelle des routes des 29 communes. Pour documenter une autre jonction, relever la commune, le sens de circulation, le croisement et une capture de chacune des deux vues.

Sources des géométries et du relief · © [OpenStreetMap et contributeurs](https://www.openstreetmap.org/copyright), ODbL · IGN, BD TOPO®, LiDAR HD et BD ORTHO®, Licence Ouverte 2.0 · Angers Loire Métropole. Les liens Panoramax sont crédités dans les registres des [variantes](variantes.md) et des [ouvrages](ouvrages.md).
