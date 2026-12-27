# Toitures des 29 communes d’Angers Loire Métropole

## Couverture

Sur 165 383 objets bâtis en service, **157 626 disposent d’une toiture triangulée à partir des mesures LiDAR HD de l’IGN**, soit 95,31 % des objets et 98,54 % de la somme des surfaces horizontales de leurs empreintes. La couverture s’étend aux 29 communes de l’agglomération.

Le centre d’Angers conserve ses 6 724 toitures issues directement du nuage de points classé. Le modèle numérique de surface (MNS) apporte **150 902 toitures supplémentaires**. Parmi ces dernières, 3 363 utilisent les fenêtres à 50 cm autour des lieux d’intérêt et 147 539 emploient la grille à 1 m. Les deux ensembles sont disjoints. Parmi les 7 257 objets entièrement inscrits dans le carré central de 4 km², 329 des 533 objets sans maillage du nuage classé reçoivent ainsi une surface issue du MNS. Ce secteur totalise donc 7 053 toitures triangulées.

Les 7 757 objets sans maillage se répartissent en trois groupes. Le premier réunit 3 724 empreintes trop petites pour disposer de suffisamment de centres de pixels. Pour 3 210 autres objets, les mesures au-dessus du sol sont insuffisantes ou trop basses. Enfin, 823 objets disposent de trop peu de mesures après exclusion des hauteurs excessives. La carte dispose toujours des empreintes et des hauteurs de référence pour une représentation simplifiée.

## Sources et dates

- Les [empreintes de la BD TOPO®](https://www.data.gouv.fr/datasets/bd-topo-r/) proviennent de la couche `BDTOPO_V3:batiment` de la Géoplateforme. Les [contours communaux](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour,centre) correspondent à l’intercommunalité 244900015.
- Le [modèle numérique de surface](https://www.data.gouv.fr/datasets/mns-lidar-hd) renseigne l’altitude de ce qui recouvre le terrain. Le [modèle numérique de terrain](https://www.data.gouv.fr/datasets/mnt-lidar-hd) donne un repère pour le sol. Les deux produits relèvent du programme LiDAR HD de l’IGN.
- Le [nuage de points classé](https://www.data.gouv.fr/datasets/lidar-hd/) des quatre dalles centrales d’Angers a été acquis le 14 janvier 2025. Les métadonnées des dalles de la région indiquent des levés entre janvier 2024 et janvier 2025.
- Les données IGN sont diffusées sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les extractions du 26 décembre 2026 peuvent réunir des observations d’âges différents.

## Reconstruction des toitures à partir du MNS

Le [service WMS de la Géoplateforme](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) fournit la couche `IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93` en GeoTIFF. La collecte a porté sur 290 fenêtres au pas demandé de 1 m. Chaque fenêtre couvre les bâtiments d’une tuile de la carte, avec une marge de 5 m. Les 61 fenêtres de 250 × 250 m déjà extraites au pas de 50 cm sont prioritaires lorsqu’elles englobent toute l’empreinte à plus de 2 m de leur bord. Le calcul utilise le Lambert-93 pour la géométrie et le système national NGF-IGN69 pour les altitudes.

Le traitement sélectionne les centres de pixels à l’intérieur de chaque contour. Il écarte les données manquantes, les retours proches du sol et les mesures hautes incompatibles avec les caractéristiques de l’édifice. Le sol de référence est l’altitude minimale de la BD TOPO lorsqu’elle s’écarte de moins de 8 m du terrain interpolé. Dans les autres cas, le terrain interpolé sert de repère. Les seuils de filtrage prennent en compte la hauteur de gouttière et l’usage. Les châteaux, églises, chapelles, tours, donjons et moulins à vent bénéficient d’une marge supérieure plus large pour conserver flèches et couronnements.

Le calcul exige au moins trois mesures compatibles et, selon la taille de l’objet, environ 27 % à 36 % des centres de pixels. Il comble les trous par les mesures voisines de la même empreinte et atténue les écarts isolés par une médiane locale. Une triangulation de Delaunay contrainte suit les angles et les cours intérieures du contour. Le calcul ajoute des sommets là où le maillage s’écarte de la surface filtrée, avec des seuils de raffinement de 0,28 à 0,39 m et un plafond adapté à la taille du bâtiment. Ces seuils guident la simplification, sans constituer une garantie d’exactitude.

### Ajustement du château de Pignerolle

L’empreinte de la BD TOPO inclut le perron. La grille de 50 cm montre un ressaut entre l’escalier et la colonnade, à environ 3,56 m du bord extérieur de l’escalier. La triangulation continue reliait ces deux niveaux par des pans inclinés. Une correction locale sépare le perron de la façade. Le premier est représenté par un plan incliné de 42,6 à 43,7 m d’altitude et un court palier. Le sommet de la façade centrale est régularisé à 54,0 m. Ce sont des valeurs modélisées à partir du MNS. Les marches individuelles ne sont pas levées. Le contrôle ci-dessous inclut la géométrie corrigée.

### Ajustement de l’église de Saint-Mathurin-sur-Loire

Les premières cellules du MNS devant la façade mélangent le sol, le mur et le toit. Pour restituer le pignon, les deux pentes ont été ajustées sur 160 cellules à 50 cm, entre 0,93 et 4,54 m derrière la façade, puis prolongées jusqu’au mur. L’écart absolu moyen d’ajustement sur ces cellules est de 2,8 cm. Le faîtage au droit de la façade atteint 38,6 m d’altitude IGN69. Le sommet du clocher reste à 68,4 m. Cette régularisation locale privilégie la continuité des versants. La comparaison ci-dessous conserve les valeurs brutes du MNS, y compris les retours du pied de façade.

## Contrôle après décodage

L’essai compare les altitudes des triangles décodés à celles du MNS d’origine aux mêmes positions. La première ligne conserve aussi les cellules écartées par les filtres de hauteur, notamment les retours de sol, les arbres et les effets de bord. La dernière ligne exclut la première rangée de pixels des contours. Chaque observation compte une fois dans son groupe. Les cellules des fenêtres à 50 cm pèsent donc davantage à surface égale.

| Périmètre du contrôle | Cellules comparées | Écart absolu moyen | Écart inférieur à 0,70 m |
|---|---:|---:|---:|
| Toutes les cellules avec une altitude exploitable | 23 021 170 | 0,40 m | 89,67 % |
| Cellules retenues pour calculer la forme des toits | 21 064 146 | 0,19 m | 96,54 % |
| Cellules retenues hors de la bordure | 16 647 507 | 0,14 m | 99,00 % |

Sur les cellules retenues, l’écart absolu médian est de 0,11 m et le 95ᵉ centile vaut 0,58 m. L’arrondi des sommets au décimètre laisse 49 680 cellules sélectionnées en bordure hors de la surface finale. Elles sont exclues de la comparaison.

### Comparaison des méthodes dans le centre

Un calcul témoin a appliqué la méthode MNS au pas de 1 m à des bâtiments qui disposent déjà du nuage classé. Sur 6 635 objets et 4 047 966 cellules communes de 50 cm, la référence est le plus haut retour classé « bâtiment » de chaque cellule, au moins 40 cm au-dessus du sol.

| Surface testée | Écart absolu médian | Écart absolu moyen | Écart inférieur à 0,70 m |
|---|---:|---:|---:|
| Plan horizontal à la hauteur de gouttière BD TOPO | 1,88 m | 2,98 m | 24,00 % |
| Maillage témoin du MNS à 1 m | 0,25 m | 0,85 m | 78,88 % |
| Maillage fin du nuage classé conservé dans la carte | 0,13 m | 0,27 m | 93,84 % |

Les deux méthodes exploitent des données issues du même levé. Ce contrôle local indique ce que la simplification conserve et justifie la priorité donnée au nuage classé dans le centre. La vérification de l’exactitude réelle demanderait des observations indépendantes. Les résultats du centre dense ne se généralisent pas directement à l’ensemble des communes.

## Limites et améliorations

Des arbres et des superstructures peuvent masquer les pentes. Cette confusion est particulièrement probable pour les petites annexes dont la hauteur de référence est aussi estimée. Un décalage entre une empreinte et la toiture mesurée peut produire des creux ou des pointes près de la gouttière. Les verrières, serres et très petites annexes peuvent manquer de retours utilisables. Les façades, ouvertures et sous-faces ne sont pas mesurées par cette reconstruction. La couleur et les textures relèvent du rendu de la carte.

La prochaine amélioration consisterait à traiter en priorité les nuages classés des secteurs où les écarts sont élevés, puis à vérifier les grands objets restés sans maillage sur des orthophotographies récentes. Un contrôle sur le terrain permettrait de distinguer les défauts de reconstruction des changements de bâti depuis le vol.

## Détail par commune

Un objet de la BD TOPO peut désigner une partie d’édifice ou un groupe de bâtiments. Chaque objet est affecté à la commune contenant son point représentatif intérieur. Les surfaces sont la somme des aires horizontales des contours de la carte en Lambert-93. Les superpositions éventuelles comptent pour chacun des objets concernés. Les colonnes de couverture indiquent la part des objets et la part de surface pour lesquelles un maillage est disponible.

| Commune | Objets | Nuage classé | MNS | Sans maillage | Objets couverts | Surface couverte |
|---|---:|---:|---:|---:|---:|---:|
| Angers | 48 741 | 6 724 | 40 194 | 1 823 | 96,26 % | 99,14 % |
| Avrillé | 8 059 | 0 | 7 607 | 452 | 94,39 % | 98,93 % |
| Beaucouzé | 4 346 | 0 | 4 069 | 277 | 93,63 % | 99,04 % |
| Béhuard | 219 | 0 | 212 | 7 | 96,80 % | 99,52 % |
| Bouchemaine | 4 951 | 0 | 4 759 | 192 | 96,12 % | 99,62 % |
| Briollay | 2 793 | 0 | 2 700 | 93 | 96,67 % | 98,48 % |
| Cantenay-Épinard | 2 097 | 0 | 1 956 | 141 | 93,28 % | 97,75 % |
| Écouflant | 4 388 | 0 | 4 166 | 222 | 94,94 % | 98,63 % |
| Écuillé | 744 | 0 | 713 | 31 | 95,83 % | 99,01 % |
| Feneu | 2 210 | 0 | 2 094 | 116 | 94,75 % | 99,52 % |
| Le Plessis-Grammoire | 2 481 | 0 | 2 310 | 171 | 93,11 % | 97,15 % |
| Les Ponts-de-Cé | 8 295 | 0 | 7 944 | 351 | 95,77 % | 98,30 % |
| Loire-Authion | 15 500 | 0 | 14 803 | 697 | 95,50 % | 96,95 % |
| Longuenée-en-Anjou | 5 722 | 0 | 5 388 | 334 | 94,16 % | 99,25 % |
| Montreuil-Juigné | 4 700 | 0 | 4 452 | 248 | 94,72 % | 98,75 % |
| Mûrs-Erigné | 5 245 | 0 | 4 919 | 326 | 93,78 % | 99,40 % |
| Rives-du-Loir-en-Anjou | 5 472 | 0 | 5 206 | 266 | 95,14 % | 98,60 % |
| Saint-Barthélemy-d'Anjou | 6 082 | 0 | 5 868 | 214 | 96,48 % | 98,27 % |
| Saint-Clément-de-la-Place | 2 133 | 0 | 2 036 | 97 | 95,45 % | 99,07 % |
| Saint-Lambert-la-Potherie | 2 141 | 0 | 2 019 | 122 | 94,30 % | 97,42 % |
| Saint-Léger-de-Linières | 3 161 | 0 | 2 976 | 185 | 94,15 % | 96,60 % |
| Saint-Martin-du-Fouilloux | 1 683 | 0 | 1 603 | 80 | 95,25 % | 98,36 % |
| Sainte-Gemmes-sur-Loire | 3 693 | 0 | 3 542 | 151 | 95,91 % | 98,70 % |
| Sarrigné | 768 | 0 | 737 | 31 | 95,96 % | 98,55 % |
| Savennières | 1 581 | 0 | 1 524 | 57 | 96,39 % | 99,64 % |
| Soulaines-sur-Aubance | 1 279 | 0 | 1 251 | 28 | 97,81 % | 99,67 % |
| Soulaire-et-Bourg | 1 649 | 0 | 1 563 | 86 | 94,78 % | 98,67 % |
| Trélazé | 8 542 | 0 | 7 941 | 601 | 92,96 % | 97,40 % |
| Verrières-en-Anjou | 6 708 | 0 | 6 350 | 358 | 94,66 % | 98,22 % |
| **Métropole** | **165 383** | **6 724** | **150 902** | **7 757** | **95,31 %** | **98,54 %** |

## Encodage et vérifications

Les 355 fichiers MNS compressés par gzip totalisent 36,39 Mo, 3 866 806 sommets et 5 531 407 triangles. Les tuiles MNS conservent les indices des tuiles de bâti de niveau 14, sauf huit tuiles denses subdivisées et regroupées en 73 dalles sur une grille de 620 m. Les 6 724 toitures du nuage classé central sont distribuées en 27 dalles sur une grille de 440 m. Le fichier `selection.json` associe à chaque dalle sa boîte englobante en mètres. Un objet reste entier dans une seule dalle. Le passage au format commun conserve les coordonnées et les triangles de chaque objet, vérifiés après relecture. Les coordonnées suivent le repère local de la carte, Mercator web réduit à l’échelle de 47,47° N, origine à 0,555° O et 47,47° N. L’est et le sud sont positifs.

Le flux en petit-boutiste commence par le nombre d’objets en entier non signé de 32 bits. Chaque enregistrement contient l’identifiant sur 32 bits, les deux coordonnées signées de l’origine locale sur 32 bits chacune, l’altitude de référence signée sur 16 bits, puis les nombres de sommets et de triangles sur 16 bits non signés chacun. Chaque sommet occupe trois entiers signés de 16 bits donnant les décalages horizontaux et l’altitude absolue. Toutes les mesures sont en décimètres. Chaque triangle comporte trois indices de sommet sur 16 bits non signés.

Le contrôle informatique a décodé toutes les tuiles avec le lecteur de l’application et un lecteur de référence. Les identifiants sont uniques et les deux lecteurs retrouvent les mêmes sommets, triangles et altitudes. Chaque indice désigne un sommet valide et chaque triangle conserve une aire positive dans le repère de la carte.
