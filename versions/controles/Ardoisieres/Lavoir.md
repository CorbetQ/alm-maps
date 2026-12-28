# La rue du Lavoir à Saint-Léger-de-Linières

Même point de vue, éclairage de jour et hauteur de 1,70 m. La photographie de [l’église de Saint-Léger-des-Bois](https://commons.wikimedia.org/wiki/File:Stl%C3%A9ger03.JPG) et [l’orthophotographie IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-79005.3969,6017330.8618,-78921.3969,6017414.8618&WIDTH=700&HEIGHT=700&STYLES=) guident la restitution. Les images ci-dessous proviennent du moteur de la carte.

## Avant · Loire 2.7.0

![Un vide sous les triangles du clocher laisse apparaître le ciel au-dessus des fenêtres](Lavoir-2.7.0.jpg)

Le maillage reliait la pointe du clocher à des points proches du sol. Le mur et la toiture se séparaient.

## Après · Les Ardoisières 2.8.0

![La corniche relie le mur aux pignons. La tour carrée est surmontée d’une flèche à huit pans.](Lavoir-2.8.0.jpg)

La flèche retrouve le sommet du modèle numérique de surface à 84,70 m IGN. L’équipe a restauré le profil de la première travée et fermé les pignons sans modifier les données source. Les proportions intermédiaires, les fenêtres, les lucarnes et le cadran sont des interprétations. L’heure de l’horloge est décorative.

Fond de carte Angers Loire Métropole, © contributeurs OpenStreetMap, IGN BD TOPO, LiDAR HD et BD ORTHO.

## Contrôle en survol

| Vue 3D | Loire 2.7.0 | Les Ardoisières 2.8.0 |
| --- | --- | --- |
| Côté nef | [![Avant, la pointe fait partie du toit](clocher-2.7.0.png)](clocher-2.7.0.png) | [![Après, la tour carrée se distingue de la nef](clocher-2.8.0.png)](clocher-2.8.0.png) |
| Chevet | [![Avant depuis le chevet](place-2.7.0.png)](place-2.7.0.png) | [![Après depuis le chevet](place-2.8.0.png)](place-2.8.0.png) |

Les deux couples de vues proviennent du même moteur embarqué en version 2.7.0 puis 2.8.0. Les libellés de rues sont actifs. Avec cette inclinaison ils recouvrent encore par endroits le toit de l’église. La partie arrière conserve les facettes du modèle de surface.

## Ouvrir la maquette

[Télécharger le fichier Blender](Clocher.blend). Les collections séparent le clocher de la nef. Les 14 objets regroupent 1 743 triangles, dont 392 sur le clocher. La scène utilise le mètre et l’axe Y pointe vers le nord. La référence du sol est à 58,30 m IGN. L’origine verticale du fichier correspond donc à un sommet de flèche à +26,40 m. La texture intégrée contient les dessins des baies.
