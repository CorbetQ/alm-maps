# Mûrs-Érigné et Les Ponts-de-Cé · le terrain avant les aménagements routiers

L’autoroute A87 emprunte sur une partie de son parcours l’ancienne rocade. En 1980, la chaussée doit déjà rejoindre la route de Cholet près de Mûrs-Érigné. Le grand remblai sur l’Aubance et les boucles autoroutières actuelles apparaissent plus tard. Une correction unique sur tout le tracé aurait effacé la rocade dès 1980.

## Ce que montrent les prises de vue de l’IGN

| Document original à télécharger | Observation et choix pour la carte |
| --- | --- |
| [11 juin 1968, cliché 5351](https://data.geopf.fr/telechargement/download/pva/1416-0031/IGNF_PVA_1-0__1968-06-11__C1416-0031_1967_FR1390_5351.tif) | Les méandres et les prés de l’Aubance entourent la route de Cholet. Les grands terrassements du futur échangeur sont absents. |
| [13 mars 1971, cliché 5](https://data.geopf.fr/telechargement/download/pva/1522-0061/IGNF_PVA_1-0__1971-03-13__C1522-0061_1971_FR2064_0005.tif) | Les parcelles et les chemins traversent encore la future tranchée au sud de Mûrs. Il faut donc corriger le relief de 1965 malgré la chaussée visible dans la mosaïque nationale 1965–1980. |
| [9 juillet 1983, cliché 314](https://data.geopf.fr/telechargement/download/pva/1521-0101/IGNF_PVA_1-0__1983-07-09__C1521-0101_1983_FR3599_0314.tif) | La déviation traverse les terres cultivées et rejoint le réseau existant au droit de la vallée. On distingue son raccord à Haute-Perche. L’échangeur commercial du Grand Pressoir reste à construire. |
| [6 août 1998, cliché 1425](https://data.geopf.fr/telechargement/download/pva/A98S01252/IGNF_PVA_1-0__1998-08-06__CA98S01252_1998_FD49-79_1425.tif) | La déviation rejoint encore la route existante et le tracé sud-ouest traverse des terres agricoles. Le champ couvert par cette vue en couleur permet de suivre le méandre de l’Aubance jusqu’au bourg. |
| [4 février 2000, cliché 96](https://data.geopf.fr/telechargement/download/pva/N00000061/IGNF_PVA_1-0__2000-02-04__CN00000061_2000_CDP9714_0096.tif) | La portion de rocade au sud du bourg est aménagée. La vue ne couvre pas la totalité du chantier autoroutier. |

Ces documents complètent les [séries photographiques de la Géoplateforme](IGN.md), notamment les images de 1949, 1992, 2002 et 2008. L’analyse a porté sur quatre secteurs continus de Haute-Perche au sud-ouest de Mûrs. L’[ancienne RN 260](https://fr.wikipedia.org/wiki/Route_nationale_260_(France)) et le [prolongement vers Cholet en 2002](https://fr.wikipedia.org/wiki/Autoroute_A87_(France)) ont des chronologies distinctes. Le repère 2000 représente la vallée avant la mise en service. Les travaux éventuellement déjà engagés ne sont pas restitués phase par phase.

## Mesurer un remblai et une tranchée

La [grille de terrain IGN LiDAR HD à 2 m, en Lambert-93](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&STYLES=&CRS=EPSG%3A2154&BBOX=430750%2C6702850%2C436550%2C6707000&WIDTH=2900&HEIGHT=2075&FORMAT=image%2Fgeotiff) permet de lire les talus actuels. Sur la partie sud du tracé, 49 coupes transversales espacées de 80 m donnent l’altitude tous les 5 m jusqu’à 65 m de part et d’autre de l’axe.

| Visite | Altitude actuelle sur l’axe | À 40 m de chaque côté | Dernier repère corrigé |
| --- | ---: | ---: | ---: |
| Mûrs, 47,394874° N et 0,535019° O | 53,8 m | 59,3 et 59,7 m | 1965 |
| Rive de l’Aubance, 47,390984° N et 0,544854° O | 30,0 m | 21,8 et 18,9 m | 2000 |
| Sud-ouest, 47,381452° N et 0,559230° O | 43,5 m | 47,3 et 51,8 m | 2000 |

Les différences de hauteur décrivent le profil d’aujourd’hui. Les valeurs d’avant le chantier restent des estimations, surtout sur les versants naturellement dissymétriques.

## Périmètres proposés pour le relief

Les [23 lignes du fichier chantier.json](../../../outils/chrono/chantier.json) comportent 246 sommets. Leurs coordonnées suivent l’ordre longitude, latitude. Le champ `rayon` donne en mètres la distance de traitement de chaque côté. Le champ `fin` inclut la dernière époque où la correction s’applique.

Au sud, l’axe médian résulte d’un rapprochement des deux sens de circulation de l’[atlas routier](../../../app/src/main/assets/atlas/data/ouvrages.md), issu notamment des contributions [OpenStreetMap](https://www.openstreetmap.org/copyright). Les bretelles gardent leurs propres tracés. À Haute-Perche, le relief ombré de la grille de l’IGN et les orthophotographies permettent de suivre les portions manquantes. La demi-largeur de traitement varie de 16 à 43 m suivant les talus. Les deux approches de l’Aubance laissent une interruption de 104 m sur l’axe, soit environ 25 m libres entre les deux extrémités arrondies, afin de préserver le chenal.

| Repères | Lignes concernées | Surface indicative des bandes réunies |
| --- | ---: | ---: |
| 1900, 1950 et 1965 | 23 | 49,04 ha |
| 1980 | 17 | 31,90 ha |
| 2000 | 14 | 27,91 ha |
| 2010 et aujourd’hui | 0 | 0 ha |

Les surfaces sont mesurées après fusion des bandes qui se recouvrent, dans le repère local métrique de l’atlas. Elles quantifient le masque théorique. Le nombre de cellules réellement modifiées dépend du pas de la grille et du traitement de ses bords. La précision des limites de chantier, des talus et des anciennes parcelles reste inférieure à celle des coordonnées enregistrées.

## Rejoindre la route de Cholet

Le [moteur de voirie](../../../app/src/main/assets/atlas/voirie-temps.js) recolle les axes historiques au réseau encore visible, autour de 47,3936° N et 0,5390° O. Les tracés alimentent le plan, les chaussées de la vue 3D et la promenade.

| Époque | Tracé de la carte |
| --- | --- |
| 1900, 1950, 1965 | La route de Cholet traverse l’emplacement de l’actuel échangeur, rejoint le chemin du Coteau Trioche et franchit l’Aubance. Le pont au-dessus de l’autoroute, le giratoire et les bretelles sont retirés. |
| 1980 | Deux chaussées de la RN 260 rejoignent la route de Cholet. Les accès du Grand Pressoir sont absents. |
| 2000 | Les accès du Grand Pressoir apparaissent. La RN 260 se termine encore sur l’ancienne route. |
| 2010 | L’A87, le pont de la route de Cholet et le giratoire reprennent les géométries de l’atlas contemporain. |

Pour 1900, l’axe observé au milieu du XXᵉ siècle sert d’hypothèse de continuité. Les dates intermédiaires du filtre servent à distinguer les visites de 1965, 1980 et 2000. Elles ne datent pas précisément l’ouverture de chaque bretelle. Les largeurs, la géométrie des derniers mètres au carrefour et les deux courtes jonctions du chemin du Coteau Trioche restent estimées. Les tabliers conservés au passage de l’Aubance reprennent les positions actuelles.

Le [test de voirie](../../../tests/voirie-temps.mjs) compare les coordonnées aux jonctions avec les tronçons conservés, des deux côtés du franchissement et sur les deux chaussées de la RN 260. Il vérifie aux six dates la présence des ouvrages, de la déviation et de l’accès du Grand Pressoir. Il contrôle aussi que les bretelles d’alors ne prennent pas la classe autoroutière actuelle.
