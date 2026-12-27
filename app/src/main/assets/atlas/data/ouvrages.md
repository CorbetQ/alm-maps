# Angers Loire Métropole • Voirie et ouvrages de la version 5

Le [rapport illustré](../rapport-v5.html) présente les vues en coupe et les contrôles. Les données détaillées et les mesures doivent être interprétées à l’échelle de l’illustration. Les matériaux et les murs de soutènement sont simplifiés.

## Contenu de l’inventaire

Le [CSV](ouvrages.csv) est en UTF-8 et utilise le point-virgule comme séparateur. Ses 7 482 lignes comprennent 7 287 portions d’axes routiers, piétons ou ferroviaires, 184 tabliers communs et 11 murs. La commune désigne chaque territoire intersecté sur une longueur positive par l’axe après projection inverse. Une ligne peut donc appartenir à deux communes. L’identifiant d’un axe provient d’OpenStreetMap. Les plateformes communes sont identifiées d’après les contours du traitement spécialisé. Utiliser le triplet type, identifiant et partie pour les entrées découpées.

Le niveau de détail prioritaire va de 8 pour les autoroutes à 4 pour les voies tertiaires, puis à 3 pour les rues résidentielles ou non classées, 2 pour les zones de circulation piétonne, 1 pour les voies de service et 0 pour les chemins, pistes ou rails. La valeur de largeur n’inclut pas les glissières. Les attributs binaires sont codés 1 pour vrai et 0 sinon. Une cote vide indique une lecture directe du terrain. Les coordonnées du milieu sont en degrés WGS 84, les hauteurs sont en mètres NGF-IGN69. La présence d’un nombre de voies ou d’une largeur ne préjuge pas du gabarit disponible. La colonne Origine du profil donne la source principale ou le traitement et la colonne Source piles décrit le placement des appuis. Les cinq codes de provenance des stations renseignées sont OSM pour la cartographie, ortho pour l’interprétation des clichés, inferred-lidar pour le nuage de points, ortho+estimate pour la méthode mixte et estimate pour une répartition indicative.

Le fichier [ouvrages.bin](ouvrages.bin) contient les géométries de la base dérivée ODbL 1.0, sous forme d’un tableau JSON UTF-8 compressé en gzip. La clé xy contient les paires est et sud, en mètres sur la grille Mercator locale de l’atlas, à l’origine 0,555° O et 47,47° N. Le facteur d’échelle vaut cos(47,47°). Les 522 polygones de végétation probable complètent les 7 482 objets, portant le total à 8 004. Les altitudes z, lorsqu’elles existent, correspondent aux sommets xy.

## Murs et surface de la Maine

Onze axes de murs de soutènement OSM de plus de 3 m se trouvent à proximité du corridor D 323 et de la rive. Ils s’étendent sur 1 593 m cumulés. La hauteur du couronnement est approchée à partir du maximum des cotes du terrain de part et d’autre. Sur la partie centrale de la Maine, la vue illustrée remplace localement les valeurs de terrain proches des ponts sur les seules surfaces d’eau par un profil simplifié de 18,55 à 18,95 m. Le niveau d’eau affiché par le service d’observation reste indépendant de ce traitement.

## Limites d’usage

Une coupe est un outil de visualisation des circulations. Les cadres, le dessous des voûtes, les pylônes secondaires, les suspentes, les garde-corps et les marquages sont schématiques. Les niveaux de circulation ne permettent pas de dimensionner un ouvrage, de prévoir les crues ou de déterminer le gabarit d’un véhicule. Les sources et les séries de contrôles sont détaillées ci-dessous.

# Chaussées et passages inférieurs d’Angers Loire Métropole

Ces données décrivent des axes et des profils modélisés. Les entrées représentent l’intersection d’un axe cartographique et d’une couverture. Leurs largeurs, leur cadre architectural et les ouvrages de soutènement restent en partie estimés. Aucune visite de terrain ni vérification du gabarit pour la circulation ne vient valider ces modèles.

## Sources et licences

- Les géométries, les nœuds, les références et les attributs de voirie proviennent de l’[extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html), horodaté le 25 décembre 2026 à 21 h 21 UTC. © [Contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright). Les extractions et la base dérivée sont mises à disposition sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Le périmètre réunit les 29 communes de l’[API Découpage administratif](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour,centre) de la communauté urbaine, code 244900015. Les contours servent à la sélection cartographique.
- L’[IGN](https://geoservices.ign.fr/bdtopo) fournit les tronçons routiers en trois dimensions de la BD TOPO, consultés sur le [service WFS de la Géoplateforme](https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities) le 27 décembre 2026. La requête régionale porte sur les positions hors niveau du sol. Quinze fenêtres locales complètent les profils à niveau, sur les tranchées et leurs abords. Les fichiers .url conservent les requêtes exactes. Les profils validés dans les calculs proviennent de la couche BDTOPO_V3:troncon_de_route. Les hauteurs manquantes codées −1 000 ont été exclues.
- Le [MNT LiDAR HD IGN](https://www.data.gouv.fr/datasets/mnt-lidar-hd) des levés de 2024 à début 2025, consulté le 26 décembre 2026, fournit les grilles emboîtées à 25 m, 5 m et 2 m de l’atlas. Le modèle interpole bilinéairement le sol de la grille la plus fine disponible. Les données IGN et administratives sont placées sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les hauteurs des raccords de pont proviennent du traitement des tabliers de l’atlas.

## Inventaire de référence

Le fichier troncons.ndjson.gz conserve les attributs OSM complets de 76 274 axes non surfaciques des classes retenues, dont 33 072 axes de catégories routières. Après découpe au contour métropolitain, 76 562 portions subsistent. Les 640 portions qui traversent la limite ont au moins un sommet artificiel de numéro 0. La comparaison par identifiant avec les deux collections géographiques antérieures ne montre aucun écart. Cet accord vérifie la cohérence entre extractions issues du même millésime.

Le fichier routes.json destiné au moteur contient 6 794 portions, dont 488 bretelles et 356 portions de pont routier. À l’assemblage, l’identifiant OSM sert à remplacer ces dernières par les tabliers de l’inventaire spécialisé, qui comprend également des ponts piétons et ferroviaires. Les tuiles de fond continuent à représenter les rues locales hors de cette sélection.

| Mesure | Résultat et interprétation |
|---|---|
| Tranchées à ciel ouvert | 22 portions principales portant cutting, sur 2 154 m d’axes cumulés |
| Tunnels | 30 portions, 28 tubes directionnels ou bidirectionnels et 56 extrémités, sur 4 670 m d’axes cumulés |
| Autres couvertures | Quatre sections couvertes, dont deux voies de péage, comptées séparément |
| Voie sur berges | Le secteur retenu englobe la D323 et ses accès riverains, du pont de l’Atlantique aux abords nord du quai Félix-Faure |
| Profils | 1 040 portions dans le calcul initial, dont 296 rapprochées de la BD TOPO. Après ajout des profils inférieurs, 1 172 portions ont des altitudes hors ponts |
| Souterrains | 27 portions sur 30 présentent une correspondance IGN. Les trois autres, OSM 343199346, 499767546 et 1307069037, dépendent du relief et des raccords |
| Largeurs | 642 portions possèdent une largeur explicite, une autre possède une estimation OSM, 3 255 sont calculées depuis le nombre de voies et 2 896 à partir de la classe |

Les distances cumulent chaque axe de circulation, y compris les deux sens d’une route à chaussées séparées. La sélection des portails écarte les allées souterraines de stationnement et les passages sous bâtiments. Les tronçons de service techniques ne sont pas tous représentés en volume. Un axe motorisé ne constitue pas une information d’autorisation de circulation.

## Autoroutes et bretelles

Les longueurs sont mesurées en plan dans la projection locale sur les axes OSM découpés au périmètre métropolitain. Les chaussées séparées sont comptées individuellement. Les deux sens d’une autoroute figurent donc dans le cumul. Les résultats portent sur les axes et ne mesurent ni la longueur d’un itinéraire simple ni les kilomètres de voies de circulation individuelles.

| Autoroute | Portions hors bretelles | Longueur cumulée des axes | Portions de bretelles rattachées uniquement à cette autoroute | Longueur de ces bretelles |
|---|---:|---:|---:|---:|
| A11 | 127 | 62,073 km | 87 | 15,119 km |
| A87 | 102 | 29,443 km | 100 | 15,151 km |
| A85 | 3 | 5,000 km | 0 | 0 km |
| Raccordements communs A11 et A87 | — | — | 43 | 5,662 km |
| **Ensemble** | **232** | **96,515 km** | **230** | **35,932 km** |

Le total est calculé avant arrondi. Parmi les 230 segments de catégorie motorway_link, seuls 20 renseignent une référence autoroutière. Le calcul regroupe donc les segments reliés par un même nœud OSM, puis identifie les autoroutes directement raccordées à chaque groupe. Les 43 segments qui relient l’A11 et l’A87 sont comptés une seule fois. L’extrait métropolitain n’inclut aucun groupe de bretelles directement connecté à l’A85.

Au total, 488 portions OSM de raccordement couvrent 66,690 km. Les 230 portions autoroutières côtoient 160 portions trunk_link, 9 primary_link, 54 secondary_link et 35 tertiary_link. Plusieurs portions peuvent constituer une seule bretelle physique. Les indicateurs ramp du modèle décrivent les approches des souterrains et tranchées, indépendamment de ce classement.

## Repères d’observation

- L’[A11 vers l’ouest](https://www.openstreetmap.org/way/24244354) entre dans la tranchée couverte d’Angers–Avrillé à −0,5702651°, 47,4939728°. La longueur en plan est de 1 684 m et les altitudes modélisées passent de 45,5 à 28,8 m NGF. Dans [l’autre sens](https://www.openstreetmap.org/way/34149500), l’entrée est à −0,5911025°, 47,4905546°. Le profil passe de 30,8 à 45,5 m sur 1 674 m. Les altitudes proviennent principalement des objets IGN TRONROUT0000000117905732 et TRONROUT0000000117905733.
- Sous les quais de Ligny et René-Bazin, les couples OSM [4786050](https://www.openstreetmap.org/way/4786050) et [119352356](https://www.openstreetmap.org/way/119352356), puis [145074919](https://www.openstreetmap.org/way/145074919) et [119352359](https://www.openstreetmap.org/way/119352359), forment des sections continues de 239 et 235 m. Le raccord des fragments évite quatre fausses extrémités. Les profils principaux proviennent de TRONROUT0000000011647009 et TRONROUT0000002101619273.
- À la [Basse-Chaîne](https://www.openstreetmap.org/way/4786049), les chaussées basses passent sous le boulevard du Général-de-Gaulle. Au [quai Félix-Faure](https://www.openstreetmap.org/way/145074918), le passage franchit le boulevard Ayrault par-dessous. Les voies de surface ont un profil distinct du terrain sous-jacent.
- La [trémie du boulevard d’Estienne d’Orves](https://www.openstreetmap.org/way/47353348), à −0,5220075°, 47,4591851°, passe sous les rues Jean-Jaurès et Saint-Léonard. Ses deux chaussées souterraines mesurent environ 82 m chacune. Les profils IGN correspondants sont TRONROUT0000000011655454 et TRONROUT0000000011655455.

Les quatorze repères de points.json aident à centrer la caméra. Ils ne constituent pas des lieux où se tenir, stationner ou accéder à pied.

## Méthodes et limites

Chaque portion conserve l’identifiant du chemin OSM et un indice de partie en cas de découpe au contour communal. Les coordonnées de troncons.ndjson sont fournies en longitude et latitude WGS 84. Les x et y de routes.json sont des mètres de la projection locale de l’atlas. L’origine est à −0,555°, 47,47°. L’est est positif en x et le sud positif en y. Les altitudes z sont exprimées en mètres NGF-IGN69.

Les profils retiennent les nœuds OSM d’origine et ajoutent des échantillons tous les 6 à 10 m au maximum. La sélection du profil voisin associe distance, direction locale et niveau de passage. Elle recherche à moins de 9 m, puis écarte les écarts supérieurs à 4 m ou à 7 m pour les objets souterrains IGN. Le réseau utilise une altitude commune aux tronçons qui partagent un nœud. Les écarts de niveau aux croisements sans nœud sont préservés. Un ajustement quadratique lisse la pente et les raccordements. Les approches suivent le réseau pendant 52 à 120 m selon la classe pour les tunnels et 28 à 125 m selon l’écart d’altitude pour les ponts. Les indicateurs ramp et approche s’appliquent à l’ensemble de la portion concernée, même si seule son extrémité est corrigée.

Les contrôles ont relevé un écart brut insuffisant par rapport à la restriction de hauteur OSM de 4,10 m sur la rue de Villechien et la D106. Une enveloppe de modélisation de 0,80 m a été ajoutée pour l’épaisseur et le jeu du tablier. Les profils inférieurs ont été abaissés de 1,13 et 1,52 m avec une transition douce sur environ 60 et 69 m. Ce choix, documenté dans corrections.json, corrige une incohérence entre sources sans constituer un relevé de hauteur libre.

Les 624 nœuds communs vérifiés aux raccords de pont reprennent la hauteur du tablier. Sur 5 305 jonctions, aucun décalage d’altitude supérieur à 2 cm ne subsiste entre branches modélisées. Les 43 intersections géométriques examinées entre des axes de tunnel et les voies routières supérieures ont un écart modélisé de 4,90 m ou plus. La continuité numérique ne préjuge pas de la précision géographique. Celle-ci dépend de la source IGN et de l’alignement OSM. Les deux profils IGN de l’A11 annoncent une précision altimétrique de 2 m. Des pentes ponctuelles élevées restent possibles sur les raccords et tronçons vallonnés. Treize intervalles hors souterrain dépassent 15 % avec un maximum de 22,1 %. Un contrôle par levés topographiques et plans d’exécution serait nécessaire avant tout usage technique.


## Contrôle complémentaire des chaussées passant sous les ponts

Le contrôle initial mobilise 425 intersections géométriques de ponts routiers, piétons ou ferroviaires avec une route de classe 3 ou plus. Les intersections à moins de 1,60 m d’une extrémité d’axe sont exclues pour écarter les raccordements obliques. Parmi ces intersections, 114 présentaient un écart vertical inférieur à 4 m. Le sol de la grille suivait parfois la voie supérieure, notamment au Pont Noir. Le seuil de 4 m sert à rechercher les écarts suspects. Il ne constitue pas un gabarit réglementaire.

Les 114 croisements signalés concernent 51 axes de chaussée basse. Trente-trois fenêtres complémentaires du WFS IGN, interrogées le 27 décembre 2026, ont permis de retrouver 47 tronçons distincts de la BD TOPO. Chaque croisement signalé a été rapproché d’un profil dont l’axe se situe à 3,02 m ou moins dans le plan horizontal. La proximité ne garantit pas la précision verticale.

À 17 des 114 croisements, l’écart entre le profil IGN brut et le tablier restait insuffisant. Pour ces cas, l’ajustement prend comme cible la hauteur limite OSM augmentée de 0,72 m pour le cadre de l’ouvrage. En l’absence de valeur exploitable, la cible est de 4,37 m. Les grands axes de classes 7 et 8 visent au moins 5 m. Les corrections ponctuelles atteignent 2,63 m. Le passage de service de la D106 associe un tablier recalé sur le modèle numérique de surface à 19,33 m et une chaussée basse ajustée à 14,50 m au croisement. Ces altitudes modélisées ne doivent servir ni au calcul de gabarit ni au guidage des véhicules.

Le fichier bas.json remplace les profils de 31 portions déjà dotées d’altitudes et en ajoute 132, pour un ensemble de 163 portions avec 6 480 sommets, dont 112 raccordements. Il conserve les sommets OSM et recalcule les indices des carrefours. Les corrections se fondent progressivement dans le profil antérieur sur environ 116 m de réseau, en respectant les connexions et les points d’appui. Les 210 jonctions contrôlées du complément ont un écart maximal inférieur ou égal à 2 cm.

Après application du complément, 422 des 425 croisements ont un écart d’au moins 4 m. Les trois autres, rue de la Foucaudière sous l’A87, présentent 3,32 à 3,33 m pour une restriction de hauteur OSM de 2,60 m. Aucun croisement précédemment supérieur ou égal à 4 m ne passe sous ce seuil. Sur les 19 intersections avec les voies ferrées du Pont Noir, le plus faible écart est de 5,84 m. La chaussée suit le profil IGN TRONROUT0000000011653724.

Le complément est conservé séparément pour distinguer l’altitude brute, la proposition et le contrôle. Le calcul se fonde sur le diagnostic initial gaps_orig.json. Les scripts fetch_bas.py, match_bas.py, probe_bas.py, bas.py et controle_bas.py produisent respectivement le cache WFS, les correspondances, le regroupement des traversées, les profils proposés et les mesures de contrôle. Les requêtes exactes sont conservées dans ign_bas. Le fichier bas_controle.json contient les niveaux de référence et les niveaux modélisés aux 114 croisements étudiés. Le fichier bas_verification.json vérifie à nouveau les 425 intersections.

## Traçabilité

Le traitement repose sur les scripts Python pbf.py, extract.py, width.py, routes.py, ign.py, match.py, terrain.py, profiles.py, clearance.py, points.py, qa.py, inventory.py et autoroutes.py. Le premier traitement repart du fichier PBF régional pour restaurer les identifiants de nœuds. Les suivants découpent les axes, rapprochent les sources, reconstituent les profils et vérifient les résultats. Un second calcul hors ligne sur les mêmes entrées a reproduit les empreintes des fichiers routes.json, controle.json, points.json, stats.json, profils.json, ouvrages.json et corrections.json. Le relevé par autoroute est conservé dans autoroutes.json.

Les identifiants et les coordonnées sont conservés pour permettre une vérification sur OpenStreetMap et un rapprochement avec les références IGN. La présence d’un attribut brut, notamment tunnel ou covered, ne suffit pas à compter un ouvrage. Les valeurs négatives explicites, les traversées de bâtiments, les couvertures simples et les parkings requièrent un traitement distinct.


# Ponts, passerelles et viaducs d’Angers Loire Métropole

## Ce que couvre la carte

La sélection des 29 communes fournit **849 tronçons sur ouvrage**, dont 768 tronçons de voirie, chemins et pistes compris, 75 tronçons ferroviaires et 6 de tramway. Un ouvrage peut porter plusieurs voies et être découpé en plusieurs tronçons. Les **28,36 km d’axes cumulés** incluent donc les voies parallèles. Trois tronçons qui franchissent la limite intercommunale sont conservés entiers. Vingt-huit communes sont traversées par un axe retenu. Aucun tronçon répondant aux critères ne figure au Plessis-Grammoire dans cet extrait.

Le modèle rapproche 621 tronçons de 305 contours d’ouvrages. Il reconstruit **184 plateformes à largeur variable**, dont 181 d’après les contours OpenStreetMap et 3 d’après la BD TOPO®. Elles portent 415 tronçons. Les autres axes conservent une représentation individuelle, notamment pour les petites passerelles, les escaliers et les sections de forme ambiguë.

## Origine et dates des données

- Tracés, noms, usages, largeurs déclarées, contours, piles et types de structure © [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026 à 21 h 21 UTC. La base dérivée des ouvrages est diffusée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Les [contours de l’API Découpage administratif](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour,centre) délimitent l’intercommunalité 244900015.
- La [BD TOPO® de l’IGN](https://www.data.gouv.fr/datasets/bd-topo-r/) fournit les constructions linéaires et surfaciques ainsi que les tronçons routiers et ferroviaires en trois dimensions. Les quatre requêtes du [service WFS](https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities) du 27 décembre 2026 ont retourné tous les objets annoncés dans leurs fenêtres.
- Le [LiDAR HD de l’IGN](https://www.data.gouv.fr/datasets/lidar-hd/) fournit les points classés du centre acquis le 14 janvier 2025, le [modèle numérique de surface](https://www.data.gouv.fr/datasets/mns-lidar-hd) ou MNS et le [modèle numérique de terrain](https://www.data.gouv.fr/datasets/mnt-lidar-hd) ou MNT. Les altitudes sont en mètres NGF-IGN69. Les extractions du 26 et du 27 décembre 2026 combinent des acquisitions de dates différentes.
- Les orthophotographies de la couche `ORTHOIMAGERY.ORTHOPHOTOS` du [service WMS de la Géoplateforme](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) servent à examiner certaines structures. Les données IGN sont diffusées sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).

## Construction des tabliers

Les axes suivent les chemins OpenStreetMap portant un attribut de franchissement aérien et un usage de voirie, de rail ou de tramway. Les coupes transversales du contour déterminent le centre et la largeur du tablier lorsqu’une plateforme est identifiable. Pour chaque bande de circulation, 43 largeurs proviennent du champ de largeur, 4 d’une estimation déjà renseignée, 131 du nombre de voies, 524 de la catégorie de voie et 33 d’un gabarit ferroviaire. Pour 114 autres bandes, la distance entre axes voisins limite la largeur retenue.

Aux nœuds initiaux et à intervalles d’environ 3 m, sept positions transversales échantillonnent le MNS à 1 m ou 50 cm. Sur 80 178 positions, 80 129 donnent une altitude utilisable. Au centre, les retours LiDAR de classe 17, correspondant au tablier, sont prioritaires dès que trois points se trouvent à moins de 1,05 m. Le calcul retient le 40ᵉ percentile de leurs altitudes. Ailleurs, il écarte les variations isolées du MNS, vérifie la cohérence avec les axes de la BD TOPO® et interpole les lacunes. À défaut d’indication fiable, il relie les altitudes du terrain aux extrémités, avec une marge de 12 cm. Un lissage réduit les pointes dues aux véhicules, aux garde-corps et aux arbres.

Sur le petit pont de service 501744103 au-dessus de la D106, la BD TOPO® donnait la cote de la voie inférieure et deux coupes du MNS rencontraient la végétation. Le profil de 19,39 à 19,33 m suit les quatre coupes cohérentes et prolonge la dernière jusqu’au bord du tablier.

Le champ `zSource` décrit la meilleure source utilisée sur une partie au moins de chaque axe. Il indique la classe 17 pour 56 axes, le MNS pour 718, la BD TOPO® pour 17 et une estimation pour 58. Le modèle met en commun les altitudes de 155 nœuds partagés entre plusieurs axes sur ouvrage. Les 2 095 nœuds d’origine reçoivent une altitude de raccordement.

## Piles et structures remarquables

Le modèle localise **79 lignes d’appui sur 18 plateformes**. Les 24 piles tracées dans OpenStreetMap sont projetées sur l’axe du tablier. Quinze positions sont interprétées sur photographie aérienne, quatre déduites de retours LiDAR sous le tablier, cinq combinent observation et estimation et 31 sont estimées. Une ligne d’appui peut représenter plusieurs colonnes. Une absence de données sur les piles ne garantit pas une portée libre.

| Ouvrage | Longueur de l’axe de plateforme | Largeur médiane | Appuis intermédiaires localisés |
|---|---:|---:|---|
| Pont de Verdun | 114,2 m | 11,4 m | 7 cartographiés |
| Pont de la Basse Chaîne | 168,3 m | 16,9 m | 2 cartographiés |
| Pont de la Haute Chaîne | 110,3 m | 15,5 m | 2 cartographiés |
| Pont des Arts et Métiers | 133,7 m | 14,8 m | Non déterminés |
| Pont Confluences | 294,4 m | 20,4 m | 4 déduits du LiDAR |
| Pont de Bouchemaine | 192,0 m | 8,3 m | 2 interprétés sur photographie |
| Pont Dumnacus | 297,5 m | 11,4 m | 10 cartographiés |

Au pont Confluences, 3 431 retours LiDAR non classés, regroupés en 55 coupes, servent à reconstruire la ligne supérieure de l’arc sur 108 m. Le sommet du profil lissé atteint **40,85 m NGF-IGN69**, environ 15,5 m au-dessus des rails. Au pont suspendu de Bouchemaine, le premier portique ressort à environ 15 m au-dessus du tablier dans le MNS. La seconde moitié des câbles se distingue mal. Les câbles, profils de piles, sous-faces et treillis sont schématiques.

## Contrôles et limites

Ces écarts comparent les profils reconstruits aux observations utilisées pour leur calcul. Ils mesurent la cohérence avec la source. Une vérification indépendante exigerait des relevés sur place ou des plans d’ouvrage. Le MNS brut peut correspondre au sommet d’un arbre, particulièrement sur les petites passerelles. Le tableau compare chaque altitude à la médiane des sept échantillons bruts valides de sa coupe ou au percentile du nuage classé.

| Référence | Positions comparées | Écart absolu médian | Part à moins de 70 cm |
|---|---:|---:|---:|
| MNS, routes de classe 3 à 8 | 5 698 | 0,02 m | 98,58 % |
| MNS, autres voies et chemins | 4 615 | 0,08 m | 74,86 % |
| MNS, voies ferrées | 800 | 0,02 m | 99,50 % |
| MNS, tramway | 334 | 0,01 m | 100,00 % |
| MNS, toutes catégories | 11 447 | 0,03 m | 89,12 % |
| LiDAR classe 17, sous-ensemble central | 1 314 | 0,01 m | 98,40 % |

Pour les 7 735 positions d’axes à l’intérieur des plateformes communes, la différence de niveau avec le tablier reste comprise entre −5 et +8 cm après ajustement. Les structures sous le tablier sont souvent masquées au laser aéroporté. Le remplacement des piles estimées par des plans de gestionnaires et un relevé des passerelles sous végétation seraient les améliorations prioritaires. La carte ne permet pas de déterminer un gabarit de passage, une charge admissible ou un itinéraire sûr.


# Chaussées et abords de l’A11

## Lire le plan

À l’échelle de l’agglomération, la couleur et l’épaisseur des axes permettent de suivre les grands itinéraires. En se rapprochant, on distingue les deux sens de circulation lorsqu’ils sont cartographiés séparément. Les traits de rive, les pointillés et les flèches apparaissent progressivement. Le dessin tient compte des carrefours signalés et des giratoires. Les bordures, les terre-pleins et les espacements des marquages sont schématiques. Les largeurs et le nombre de voies sont estimés lorsque les données font défaut.

Sur le plan, une ombre détache les tabliers des chaussées situées plus bas. Les souterrains sont en pointillés. En coupe, le plan montre toute leur chaussée et souligne leur emprise. Les quatre voies sous auvent restent visibles au sol. L’atlas sert à comprendre les aménagements. La signalisation et l’état des voies nécessitent une vérification sur place.

## Végétation déduite des vues aériennes

Les surfaces colorées complètent le décor autour des deux entrées de la tranchée couverte et de deux échangeurs. La superficie désigne l’emprise cartographique des polygones calculés. Elle peut recouper des espaces verts déjà représentés.

| Secteur et extrait IGN | Polygones | Sommets | Surface indicative |
|---|---:|---:|---:|
| [A11, tranchée couverte et ses abords](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-66587.22062%2C6022006.16133%2C-62610.74898%2C6023710.36346&WIDTH=2688&HEIGHT=1152&STYLES=) | 267 | 5 317 | 49,48 ha |
| [Troussebouc](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-77759.21237%2C6017205.69612%2C-75392.26497%2C6019572.64353&WIDTH=1600&HEIGHT=1600&STYLES=) | 88 | 2 627 | 58,07 ha |
| [Échangeur A11 et A87](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-57026.23245%2C6023407.09833%2C-54659.28504%2C6025774.04573&WIDTH=1600&HEIGHT=1600&STYLES=) | 167 | 3 962 | 40,73 ha |
| **Ensemble** | **522** | **11 906** | **148,28 ha** |

Le traitement analyse trois extraits de la BD ORTHO® dans le système EPSG:3857, avec un échantillon par mètre dans le repère local de la carte, centré à 47,47° N et 0,555° O. Il retient les zones où le vert domine sur au moins 21 des 49 pixels voisins. Il rassemble les surfaces contiguës, élimine les petits îlots et simplifie les contours. L’analyse se limite à 115 m des grands axes et bretelles au niveau de la couverture, à 215 m autour des deux entrées et à 125 m des axes des deux échangeurs.

Les exclusions comprennent les bâtiments avec une marge de 45 cm, les axes routiers de surface avec une marge de 25 cm en plus de la demi-largeur et les voies ferrées sur 1,75 m de chaque côté. Après arrondi au décimètre, les 522 polygones sont valides et ne se recouvrent pas. Les intersections résiduelles avec les zones d’exclusion se situent dans les 15 premiers centimètres de la marge extérieure.

Le traitement regroupe pelouses, cultures, haies et houppiers. Les ombres, la sécheresse et les travaux récents peuvent entraîner des erreurs. Le pas d’échantillonnage et l’arrondi des contours ne garantissent aucune précision topographique. La classification reste à vérifier sur le terrain.

## Sources et licences

- © IGN, [BD ORTHO®](https://www.data.gouv.fr/datasets/bd-ortho-r) via le WMS de la Géoplateforme, couche `ORTHOIMAGERY.ORTHOPHOTOS` consultée le 27 décembre 2026. La date de prise de vue varie selon le secteur. La [BD TOPO®](https://www.data.gouv.fr/datasets/bd-topo-r/) fournit les emprises bâties extraites le 26 décembre 2026. Les deux référentiels sont diffusés sous [Licence Ouverte Etalab 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).
- Pour les axes, les attributs de voirie et le découpage des abords, © [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait régional Geofabrik](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
