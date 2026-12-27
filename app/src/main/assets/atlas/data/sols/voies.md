# Réseau viaire et cheminements d’Angers Loire Métropole

## Origine et périmètre

Les axes et leurs attributs proviennent des données © [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). L’[extrait régional Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) est horodaté du 25 décembre 2026 à 21 h 21 UTC. L’extraction conserve les identifiants des voies et des nœuds. Les surfaces sont reconstituées à partir des contours fermés et des relations multipolygones. Les 29 contours de l’[API Découpage administratif](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour,centre) servent à la sélection géographique.

Les distances sont exprimées en mètres dans le repère local de l’atlas, centré sur −0,555° et 47,47°. Les x augmentent vers l’est et les y vers le sud. Les côtés gauche et droit suivent l’ordre des nœuds OSM. Deux chaussées physiquement séparées conservent leurs axes distincts. Un tronçon représente une portion cartographiée, parfois découpée aux limites des communes. Une rue, une piste ou une traversée peuvent donc être représentées par plusieurs tronçons.

Le rapprochement de couverture s’effectue par couple d’identifiants de voie et de portion. Les 76 274 axes de référence donnent 76 562 portions après découpe. Elles figurent toutes dans les cinq familles d’extraction. Cette vérification porte sur la continuité avec l’extrait antérieur et ne démontre pas l’exhaustivité des aménagements sur le terrain.

| Famille | Couverture de l’extrait avant les compléments métier |
|---|---|
| Chaussées | 33 255 tronçons motorisés, dont 16 411 de service et 8 025 résidentiels |
| Cheminements | 15 342 tronçons, dont 9 747 chemins piétonniers, 2 407 pistes de desserte, 2 178 sentiers, 821 escaliers, 130 voies piétonnes et 59 chemins cavaliers |
| Trottoirs et cycles | 15 830 lignes de trottoir sur le réseau de surface et 1 348 axes cyclables ou partagés hors traversées |
| Îlots | 599 cheminements piétons d’îlot et 9 contours fermés explicitement cartographiés |
| Traversées | 13 700 segments de rendu piétons ou cyclables, dont 10 711 à marquage signalé, 863 sans marquage et 2 126 à marquage inconnu |
| Signalisation de priorité | 3 308 lignes d’arrêt et 1 616 lignes de cédez-le-passage modélisées à partir de 4 916 nœuds identifiés |
| Ouvrages | 400 tronçons non motorisés repris par les tabliers et 188 cheminements couverts ou souterrains distincts |

## Files, sens de circulation et trottoirs

Parmi les tronçons routiers, 8 013 sont à sens unique, y compris les sens implicites des autoroutes et des carrefours giratoires. L’OSM fournit 5 677 nombres de files et 1 418 largeurs de chaussée directement exploitables. Le revêtement est décrit pour 15 079 tronçons. L’intégration de l’atlas apporte ensuite des largeurs et des nombres de voies provenant des données métier. Pour les autres tronçons, la largeur dépend du nombre de files, de la catégorie et du sens, avec des valeurs conventionnelles décrites dans width.py. Les restrictions d’accès sont conservées lorsqu’elles sont présentes.

Les attributs de direction par file concernent 310 portions de voie. L’ordre des flèches suit le sens de circulation. Les groupes turn:lanes:forward et turn:lanes:backward sont traités à leurs extrémités respectives. Un attribut turn:lanes sans suffixe n’est interprété que sur un sens unique. Les tracés trop courts, les géométries ambigües et les emplacements qui recouvriraient un passage identifié sont écartés. Le contrôle des données intégrées trouve 547 flèches représentables sur 282 portions. Le dessin des flèches et leur position précise sont conventionnels.

Les indications de file ou bande réservée aux autobus concernent 131 portions. Les bandes cyclables latérales explicites ou à contresens concernent 1 516 portions. Les pistes dessinées séparément conservent leur tracé. Les libellés de bandes, de partage avec les bus, de pistes, de sens cyclable et de séparation sont conservés distinctement.

Les 15 830 axes de trottoirs de surface sont complétés par 752 côtés attestés sur 495 tronçons. L’attribut de côté permet de tracer le trottoir parallèlement à l’axe, en tenant compte des largeurs de chaussée et de trottoir. La largeur conventionnelle d’un trottoir de côté est de 1,65 m en l’absence de mesure. Le libellé separate indique une géométrie indépendante et empêche un décalage automatique de ce côté. Une rue sans mention de trottoir ne reçoit aucun trottoir inventé.

## Traversées, bordures et accessibilité

Un objet de traversée exige un axe OSM footway=crossing ou cycleway=crossing, un nœud highway=crossing ou une mention directe du marquage. Une intersection géométrique entre un chemin et une route ne suffit jamais. Les 9 600 axes explicites produisent 10 083 sections, car 466 d’entre eux traversent plusieurs chaussées ou branches. Les points communs du graphe associent précisément 13 420 des 13 700 segments à un axe traversé. Les autres conservent le tracé cartographié.

Les 3 617 sections issues d’un nœud seul sont centrées sur ce nœud. Leur orientation est calculée perpendiculairement à l’axe traversé et leur longueur est adaptée à la largeur de chaussée retenue. La largeur de la bande de traversée est fixée à 3 m par défaut. Les attributs crossing:markings et crossing distinguent les zébras explicites, les marquages génériques, les différences de surface et les autres motifs. Une absence explicite prime en cas de contradiction. Un feu ou une traversée sans indication suffisante de peinture ne déclenche pas à lui seul un marquage.

Le registre observations.json restitue indépendamment les 12 264 nœuds highway=crossing. Parmi eux, 8 588 sont les points principaux de tracés explicites, 3 613 définissent les positions de traversées ponctuelles et 50 autres jalonnent ces mêmes tracés, dont 39 sur des pistes cyclables. Les 13 restants n’ont pas d’axe traversé permettant d’orienter la peinture. Ils demeurent dans le registre sans créer de fausse bande.

Les extrémités de 4 734 segments portent une information de bordure. La présence de dalles tactiles est renseignée sur au moins un bord de 3 732 segments et sur les deux bords de 2 698 segments. Une extrémité créée par découpe ne reçoit aucun attribut de rive. Les attributs ne constituent pas une certification d’accessibilité et l’absence de donnée laisse la situation indéterminée.

## Arrêts et cédez-le-passage

Le fichier régional identifie 3 344 nœuds highway=stop et 1 633 nœuds highway=give_way. Les 4 916 nœuds exploitables produisent 4 924 lignes d’approche, huit contrôles concernant les deux sens. La position et le sens reposent sur le nœud et la direction indiquée ou, à défaut, un sens unique cohérent. Une barre continue représente un arrêt et une barre interrompue représente un cédez-le-passage. Les traits de 0,50 m, leur extension sur la part de chaussée concernée et leur position exacte sont des conventions de rendu.

La recherche de la première jonction significative sur les 60 m en aval renseigne un axe prioritaire probable pour 4 844 lignes. La géométrie et les sens de cet axe servent au repérage. Ils ne déterminent pas les règles légales à toutes les branches du carrefour. Faute de sens ou d’axe suffisamment fiable, 61 contrôles sont conservés sous forme de points, notamment dans des cas de contresens cyclable. Les 29 panneaux isolés recensés hors des nœuds de contrôle ne créent pas de ligne supplémentaire.

## Emprises de chaussée

Les surfaces motorisées area:highway forment 24 polygones distincts, dont 23 chemins fermés et une relation avec anneau intérieur. Le secteur couvert totalise 15 589,7 m² en plan sur cinq communes. Les sept carrefours explicitement désignés incluent le [carrefour du Roi René](https://www.openstreetmap.org/way/1448378398) et le [carrefour Rameau](https://www.openstreetmap.org/way/1448379683). Le contrôle ne relève aucun chevauchement surfacique entre ces polygones ni avec les 921 objets de la couche des places examinée. Les secteurs dépourvus de contour explicite s’appuient sur les axes et leurs largeurs.

| Commune | Emprises motorisées | Surface cumulée |
|---|---:|---:|
| Les Ponts-de-Cé | 16 | 7 199,4 m² |
| Angers | 4 | 2 307,7 m² |
| Saint-Barthélemy-d’Anjou | 2 | 5 637,5 m² |
| Loire-Authion | 1 | 235,1 m² |
| Longuenée-en-Anjou | 1 | 209,9 m² |

Une relation cartographiant un aménagement cyclable de 364 m² à Trélazé figure séparément dans aire_cyclable.json. Elle ne contribue pas au cumul des surfaces motorisées.

## Reproduction et contrôle

Le calcul utilise les scripts osm_extra.py, topology.py, routes.py, crossings.py, controls.py et details.py. Les scripts coverage.py et observations.py contrôlent la présence de chaque portion source, les références des traversées et les attributs de marquage. Les scripts area_check.py, area_members.py et chaussees.py contrôlent les chemins fermés et multipolygones des chaussées. Le module signalisation.js propose le dessin sur un contexte Canvas 2D placé dans le repère de l’atlas. Les essais sign_test.mjs et sign_merged.mjs vérifient les directions, l’effet des largeurs recalées, les changements d’échelle et les valeurs numériques.

Le fichier communes.csv affecte chaque portion à la commune contenant son milieu en plan. Les axes matérialisés séparément y sont comptés avant les apports métier. Des communes comme Briollay ou Sarrigné ont peu ou pas de lignes de trottoir distinctes dans ce millésime. Un zéro dans la table décrit le niveau de renseignement de la source. Il ne prouve aucune absence sur le terrain. Aucune visite de vérification physique n’a été effectuée.
