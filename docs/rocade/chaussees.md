# Grand-Maine 2.5.0 · Chaussées et raccords

Dans les 29 communes, une teinte continue remplace les bandes superposées à chaque changement de classe de voie. En promenade et en survol rapproché, les passages pavés et autres matériaux identifiés conservent leur aspect propre. Les bordures suivent le bord extérieur des ajouts. Les 243 refuges linéaires ont des bouts arrondis comme leur empreinte au sol.

![Quatre raccords, avant à gauche et après à droite](chaussees.jpg)

Même cadrage à 7 pixels par mètre. Le rendu isole la couche de chaussée pour montrer les différences, sans bâtiments, textures ni peinture routière. Les largeurs ci-dessous sont celles du modèle.

| De haut en bas | Identifiants des axes | Largeur des branches |
| --- | --- | --- |
| Angers · boulevard du Bon Pasteur et avenue Yolande d’Aragon | 115, 3914, 23491 | 5,50 à 14 m |
| Angers · boulevards Gaston Ramon et du Doyenné, avenue Jean Joxé | 1185, 11415, 11416, 18563, 22942 | 3,40 à 12,60 m |
| Les Ponts-de-Cé · rue David d’Angers | 4340, 23089 | 9 et 5 m |
| Saint-Barthélemy-d’Anjou · rue de Verdun | 7529, 15718 | 4,90 et 8,92 m |

## Ce qui a changé

- **1 276 nœuds** repris dans 28 communes, sur 3 145 axes adjacents. La répartition par type dominant donne 422 transitions simples, 733 transitions en carrefour, 93 arrondis et 28 arrivées de giratoire. Aucun ajout géométrique retenu à Sarrigné.
- **2 080 surfaces**, soit environ **5 746 m² supplémentaires** hors recouvrement. En vue rapprochée, les contours alimentent ensemble le dessin, le masque des marquages et le niveau du sol. En plan éloigné, les raccords simples presque alignés utilisent la largeur à l’écran à partir de 0,085 pixel par mètre. Aux échelles inférieures, les traits du plan général prennent le relais.
- La transition s’étire sur la voie étroite sur au plus 18 m. Un virage, un autre carrefour ou une forte différence de largeur la raccourcit. Une fenêtre de 3 × 3 pixels de l’orthophoto IGN à 1 m autour d’un point intérieur a servi à écarter 268 des 2 706 propositions, notamment en cas de végétation ou d’eau probable. Ce filtre de couleur ne mesure pas les bordures.
- Le contrôle géométrique des surfaces ajoutées a utilisé 204 827 polygones de bâti, 627 refuges, 355 centres, 921 places et 1 190 axes spéciaux ou rapides. Aucune intersection restante avec ces masques. Ce résultat porte sur les géométries modélisées, indépendamment de leur précision sur le terrain.

## Sept contrôles locaux sur orthophotographies IGN

Quatre disques franchissables sont maintenant visibles dans les carrefours. Les mesures comparent 120 directions par cercle dans l’orthophoto rééchantillonnée à environ 13 cm par pixel. La dernière colonne donne la part des directions où le disque est plus clair que l’extérieur de plus de 15 niveaux sur 255, mesurée de part et d’autre du bord à 20 cm. Il s’agit du contraste de l’image, pas d’une précision topographique. Les disques tiennent intégralement dans les surfaces routières et le terre-plein déjà modélisés.

| Contrôle sur la vue IGN | Détail repris | Diamètre estimé | Contraste |
| --- | --- | ---: | ---: |
| [Montreuil-Juigné](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67825.325,6028610.174,-67630.824,6028735.725&WIDTH=1000&HEIGHT=646&STYLES=) | Rue Jean Jaurès, pastille blanche sur l’anneau existant de 7,86 m, quatre lignes de priorité discontinues | 2,52 m | 100 % |
| [Le Plessis-Grammoire](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-47803.110,6024084.482,-47608.609,6024210.033&WIDTH=1000&HEIGHT=646&STYLES=) | Rue Victor Hugo, disque minéral et passage au nord-est | 6,84 m | 99 % |
| [Savennières](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-73141.134,6004516.573,-72946.633,6004642.124&WIDTH=1000&HEIGHT=646&STYLES=) | Rue du Canal, cercle usé au débouché du parking | 3,62 m | 88 % |
| [Trélazé](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-52369.913,6015034.917,-52175.412,6015160.468&WIDTH=1000&HEIGHT=646&STYLES=) | Intersection Louis Pasteur et Valongo, disque clair entre les lignes de priorité existantes | 5,46 m | 98 % |

À [Sarrigné](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-42857.122,6024501.982,-42662.621,6024627.533&WIDTH=1000&HEIGHT=646&STYLES=), le passage oblique rue de la Paillette remplace deux traits isolés. À [Soulaines-sur-Aubance](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-58319.871,6001654.504,-58125.370,6001780.055&WIDTH=1000&HEIGHT=646&STYLES=), la traversée de la rue de la Grange aux Dîmes est blanche et celle du parvis présente des bandes sombres. À [Rives-du-Loir-en-Anjou](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-47051.545,6033968.573,-46857.044,6034094.124&WIDTH=1000&HEIGHT=646&STYLES=), le passage usé de la rue du Général de Gaulle précède les quatre seuils clairs entourant le carrefour. Le dessin des joints et les hauteurs sont illustratifs. Le masque routier limite la peinture à la largeur du modèle, notamment au Plessis-Grammoire et à Sarrigné, où certaines bandes périphériques ne tiennent pas sur la chaussée actuelle.

## Inventaire vérifiable

Les 322 tuiles des sols ont été lues, dont 309 avec axes motorisés. Les 33 383 axes dédoublonnés par identifiant local comprennent 32 193 axes ordinaires sur 3 677,17 km. Parmi eux, 18 456 sans nom et 1 428 tronçons de giratoires. Le périmètre ordinaire exclut les classes 7 et 8 et les ouvrages séparés. Les passages sous bâtiment sont conservés dans le contrôle de couverture.

Sur 32 628 nœuds ordinaires partagés exactement, 27 606 ont au moins trois branches, 12 639 réunissent plusieurs classes et 17 914 présentent plus de 46 cm de variation de largeur. Ces catégories se recoupent.

Sur la géométrie initiale, 6 590 883 sondes le long des axes ordinaires avec un pas maximal de 57 cm ont trouvé 11 729 points hors emprise sur 548 axes. À 15 cm de tolérance, ces sorties correspondent à du bâti (11 311), des axes spéciaux (232), des centres de giratoire (120), des places (57) ou des refuges (9). Ces réservations ont été préservées. Une sortie du masque n’implique pas une lacune de la route réelle.

- [Inventaire par tronçon, CSV compressé](chaussees.csv.gz). La colonne `uid` permet le rapprochement avec [les axes](axes.csv.gz). Les cellules indiquent les tuiles rencontrées. Les sondes concernent uniquement les axes ordinaires.
- [Bilan des 29 communes](communes-chaussee.csv). Chaque axe est affecté à la commune de son milieu. Un nœud partagé entre communes peut figurer dans plusieurs bilans.
- `node tests/chaussees.mjs` contrôle les anneaux, les changements de zone visible, les courbes du plan et les totaux d’inventaire.

Sources géométriques et visuelles du modèle © Angers Loire Métropole, IGN BD TOPO et orthophotographies sous Licence ouverte 2.0, © contributeurs OpenStreetMap sous ODbL. Les profils sont estimés. Les raccords de largeur et les coins de bordure peuvent encore différer du terrain, particulièrement aux entrées étroites. Ces tests ne qualifient ni les marquages ni l’altimétrie.
