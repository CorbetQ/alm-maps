# Mobilier urbain, feux et lignes de contact

**Angers Loire Métropole · Données préparées le 27 décembre 2026**

Les 29 communes comptent **27 129 fiches ponctuelles et 421 tronçons aériens**. Les coordonnées des équipements viennent de cartes et d’inventaires publics. Les feux sont reconstruits à partir des carrefours et traversées. Les hauteurs, formes, portées et orientations sont des conventions de représentation, sauf mention explicite. Ces données ne permettent ni de localiser une borne en intervention, ni de déterminer les conditions de circulation ou la tension réelle d’un équipement.

## Ce que couvre l’inventaire

| Objet représenté | Nombre | Communes avec données | Critère de sélection |
|---|---:|---:|---|
| Lampadaire | 8 887 | 15 | Point d’éclairage OSM ou correction locale sur vues de terrain |
| Poteau de distribution électrique | 3 316 | 26 | Poteau OSM, hors grands pylônes et doublons lumineux |
| Poteau incendie | 2 961 | 29 | Type PI de la métropole, hors bouches enterrées |
| Banc | 2 611 | 26 | Point ou centre du tracé OSM |
| Corbeille | 2 413 | 24 | Corbeille individuelle OSM |
| Groupe d’arceaux | 1 850 | 19 | 1 077 groupes métropolitains et 773 complémentaires OSM |
| Feu piéton estimé | 1 270 | 7 | 654 traversées représentées |
| Support de ligne de contact | 999 | 6 | Mât OSM voisin d’une ligne aérienne retenue |
| Arrêt matérialisé par un potelet | 797 | 29 | Point d’attente OSM sans abri distinct associé |
| Abri de transport | 780 | 26 | 583 objets OSM et 197 présences signalées à l’arrêt |
| Borne de passage | 720 | 23 | Borne ponctuelle OSM |
| Feu routier estimé | 521 | 9 | 405 nœuds OSM distincts et deux signaux ajoutés sur vues de terrain |
| Conteneur de tri hors sol | 4 | 4 | Conteneur explicitement décrit en surface |

Une absence dans une commune reflète la couverture de la source ou le filtre de qualité. Elle ne permet pas de conclure à l’absence réelle d’éclairage ou de feux. Les deux têtes de signalisation partageant un pied restent deux fiches. Le décompte d’arceaux porte sur les groupes et la longueur des voies ferrées additionne les voies parallèles.

## Comment les objets sont placés

**Feux.** OpenStreetMap situe de nombreux feux sur l’axe circulé. L’algorithme lit les branches entrantes, le sens de conduite et la direction du signal lorsqu’elle est renseignée. Il cherche une implantation du côté droit à partir de la demi-largeur de chaussée, en remontant l’approche d’un carrefour si nécessaire. Pour les traversées signalées, il cherche deux extrémités en rive, en dehors des bandes de passage. Les têtes font face à l’usager attendu. Les décalages médians depuis le point fonctionnel atteignent 4,00 m pour les véhicules et 3,84 m pour les piétons. Les valeurs au 95ᵉ percentile sont de 7,53 et 5,52 m. Ces distances mesurent le déplacement du symbole, sans quantifier l’erreur par rapport au terrain. Quatorze paires distantes d’au plus 45 cm ont été regroupées sur un pied commun. Une quinzième paire a été confirmée sur les vues de l’avenue des Hauts de Saint-Aubin. Les intervalles entre phases et couleurs instantanées des signaux ne sont pas connus.

**Mobilier et arrêts.** Le grand côté des contours donne l’axe de l’abri ou du banc. Pour les objets ponctuels, la direction vers la rue ou le chemin voisin sert d’orientation indicative. Seuls 29 bancs ont une direction explicitement lue. Un point d’attente est rapproché d’un abri libre à moins de 8 m. La mention d’un abri sans tracé autorise un volume indicatif. Une position d’arrêt sur la voie ne génère pas à elle seule un potelet. Pour 1 099 fiches, la référence Irigo et une distance de moins de 24 m relient le point d’attente à l’export métropolitain. Les arceaux OSM dans un rayon de 8 m d’un groupe de la métropole sont écartés. Le nombre d’arceaux fourni par la ville est conservé. Pour OSM, il est estimé à partir de la capacité en vélos ou représenté par un exemplaire si celle-ci manque.

**Lignes de contact.** Seules les voies OSM portant explicitement `electrified=contact_line` alimentent les fils. Les 43 tronçons de tram à alimentation par le sol, les huit tronçons ferroviaires en tunnel et les voies sans confirmation d’électrification aérienne sont exclus. L’axe de voie est découpé aux limites communales extérieures et densifié au pas maximal de 24 m. Les passages sous des bâtiments restent inclus. Les consoles relient les mâts OSM à une ou deux projections transversales proches. Le calcul n’ajoute pas de mâts périodiques dans les secteurs lacunaires.

| Réseau | Tronçons | Voies modélisées | Mâts | Attaches | Hauteur de contact indicative |
|---|---:|---:|---:|---:|---:|
| Tramway, 750 V dans OSM | 195 | 42,70 km | 470 | 837 | 5,80 m |
| Ferroviaire, 25 kV dans OSM | 226 | 109,10 km | 529 | 534 | 5,55 m |

Les 1 371 attaches tombent à moins d’un centimètre de l’axe numérique du fil après arrondi, une vérification interne du calcul. Les positions des ancrages, le désaxement du fil, les longueurs de portée, les éventuels portiques et les haubans ne sont pas des mesures de terrain.

## Contrôles et limites

Sur 27 958 fiches candidates de la première extraction, 413 ont été exclues pour recouvrement, proximité excessive ou absence d’un emplacement plausible. Hors feux, 1 046 fiches conservées ont été déplacées d’au plus 1,18 m pour éviter les emprises routières, ferroviaires ou bâties. Les 27 129 points retenus sont extérieurs aux bâtiments IGN contrôlés et à plus de 1,30 m des axes ferrés contrôlés. Les seules implantations ponctuelles en chaussée sont des bornes d’accès. Les contrôles portent sur le pied des objets. Ils ne garantissent pas le dégagement de tout le volume, notamment des abris, consoles et bancs. La précision au centimètre des coordonnées stockées tient à l’encodage.

Pour améliorer ce modèle, les priorités sont de comparer les emplacements aux plans d’éclairage et de signalisation des gestionnaires, de vérifier les points écartés sur place, puis de relever les hauteurs et points d’ancrage des caténaires. Les secteurs hors Angers sont particulièrement concernés par le manque de relevés ponctuels.

## Sources et droits

- © [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026 à 21 h 21 UTC. Base dérivée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- [Catalogue de données d’Angers Loire Métropole](https://data.angers.fr/explore/), 151 jeux examinés le 27 décembre 2026. Aucune couche publique dédiée aux candélabres ou aux feux n’y a été identifiée. [Poteaux et bouches incendie](https://data.angers.fr/explore/dataset/borne-incendie-angers-loire-metropole/) du 23 décembre et [arceaux vélo d’Angers](https://data.angers.fr/explore/dataset/velo_arceaux_angers/) du 22 décembre, Angers Loire Métropole, ODbL. [Arrêts et lignes Irigo](https://data.angers.fr/explore/dataset/stop_route_irigo_gtfs/) du 21 décembre, RD Angers, ODbL. Le fichier des [points d’apport volontaire](https://data.angers.fr/explore/dataset/point-apport-volontaire-dechets/) du 27 décembre n’a pas été utilisé pour créer de nouveaux conteneurs, faute d’indication fiable sur leur implantation en surface.
- Contrôles spatiaux à partir de la [BD TOPO® IGN](https://www.data.gouv.fr/datasets/bd-topo-r/) extraite le 26 décembre 2026, des voies et carrefours du modèle et des [contours communaux de l’API Découpage administratif](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour,centre). [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).
- Repères visuels Panoramax IGN, auteur **mw014**, Licence Ouverte 2.0, consultés le 27 décembre 2026. Le 19 avril, [feu piéton et automobile sur un même mât](https://panoramax.ign.fr/#pic=31439e19-05b8-4aae-bbfa-b99a59e05ed8) et [signal à une traversée de tram](https://panoramax.ign.fr/#pic=b2676034-aac2-41a2-8728-4ddb861177f2). Le 8 mai, [candélabres et signalisation](https://panoramax.ign.fr/#pic=97db770f-70c8-40d4-84fc-0c6e0a457b3f), [candélabres à double bras](https://panoramax.ign.fr/#pic=7d78db3b-4ac9-4a2f-ba88-44488b33cc25) et [traversée en centre-ville](https://panoramax.ign.fr/#pic=97d29612-8c1c-40e5-9641-f6e9e63e2bc9). Ces vues renseignent des configurations possibles. Elles ne constituent pas une vérification individuelle de chaque objet.

## Lecture des fichiers

Le tableau `objets-final.json` rassemble les coordonnées locales en mètres, x vers l’est et y vers le sud. Les angles augmentent dans le sens horaire depuis l’est. La hauteur est relative au sol ou à la voie. Les identifiants commençant par n ou w renvoient à un nœud ou un chemin OSM avec un suffixe possible. Les identifiants ALM renvoient au rang de la fiche dans l’export archivé. Les références av11 renvoient aux ajouts sur les vues de l’avenue des Hauts de Saint-Aubin.

- `source` indique OSM, ALM, une position décalée (`offset`) ou une disposition déduite (`inferred`). Hors feux, `origin` et `anchor` conservent la provenance et le point initial en cas de déplacement. Pour les feux, `anchor` représente le centre fonctionnel et `shared` une coimplantation modélisée.
- `w` porte une largeur pour les bancs, abris et groupes d’arceaux, sinon une valeur conventionnelle de 1. `arm` décrit la saillie d’une lampe et `attach` les extrémités calculées des consoles sous forme de triplets x, y, hauteur.
- `inventaire-final.json` contient les effectifs par provenance, les quantiles de déplacement et le bilan des lignes. `communes-final.csv` comporte une ligne par commune et les longueurs de voies aériennes en mètres.

## Bilan du mobilier après correction sur l’avenue des Hauts de Saint-Aubin

**Angers Loire Métropole · 27 décembre 2026**

Les 29 communes réunissent **27 550 fiches**. Elles se répartissent en 27 129 fiches ponctuelles et 421 tronçons de ligne de contact. L’inventaire comprend désormais **8 887 lampadaires, 521 feux de circulation et 1 270 feux piétons**. Quinze paires de feux partagent un même pied. Les autres effectifs restent identiques. La seule commune concernée par cette révision est Angers.

## Ce que montrent les vues de l’avenue

La traversée signalée dans OSM sous l’identifiant [949427295](https://www.openstreetmap.org/way/949427295) se situe près de la plateforme du tramway. La première reconstruction figurait deux têtes piétonnes estimées. Les vues de rue montrent aussi des lampadaires et deux signaux tricolores. Le feu ouest comporte un répétiteur inférieur et partage son mât avec une tête piétonne. Le signal du côté est borde le cheminement cyclable. L’usage exact de ce dernier et l’orientation des têtes restent à vérifier auprès du gestionnaire.

| Modification | Repère local, en mètres | Appui pour la position |
|---|---|---|
| Ajout du candélabre est | −1 174,40 / −2 557,00 | Six vues et retours LiDAR |
| Ajout du candélabre nord | −1 185,92 / −2 578,67 | Six vues et retours LiDAR sur le luminaire |
| Ajout du candélabre ouest | −1 184,71 / −2 552,16 | Six vues convergentes, aucun retour LiDAR exploitable |
| Ajout du signal ouest et déplacement du feu piéton associé | −1 186,17 / −2 556,48 | Six vues et retours LiDAR |
| Ajout du signal est | −1 173,97 / −2 562,85 | Six vues et retours LiDAR |
| Déplacement du feu piéton est | −1 175,01 / −2 557,79 | Cinq vues et retours LiDAR |

Le calcul utilise trois mâts de ligne aérienne comme repères fixes. Leur position OSM a été comparée au nuage de points. Les directions observées dans six panoramas successifs permettent d’estimer conjointement la position et l’orientation de chaque caméra, puis la position des nouveaux objets. L’ajustement des directions horizontales laisse un résidu maximal de 1,6 pixel sur des panoramas de 2 048 pixels de large. Il s’agit d’une cohérence entre images, qui ne quantifie pas la précision cartographique absolue. La hauteur de 8,5 m des candélabres est compatible avec les retours sur les deux luminaires visibles au LiDAR. Elle a été reprise pour le troisième, de silhouette comparable. La restitution des bras reste indicative.

## Sources de la correction

- [Vue de repérage](https://panoramax.ign.fr/#pic=97db770f-70c8-40d4-84fc-0c6e0a457b3f) et panoramas [1947](https://panoramax.ign.fr/#pic=473c14b4-92dc-41a8-850c-35b5777f149b), [1948](https://panoramax.ign.fr/#pic=0d8ae788-6353-4e8b-8681-16807553f3a3), [1949](https://panoramax.ign.fr/#pic=0598e13b-b3dd-4081-b98d-052211bc07b0), [1950](https://panoramax.ign.fr/#pic=57c77408-636a-401e-95b2-4dc3f3554189), [1951](https://panoramax.ign.fr/#pic=b2e3e33f-4b9e-4e19-8c09-d633ac0547b9) et [1952](https://panoramax.ign.fr/#pic=696cf004-e47c-4ac8-9c04-838e7e69b270). Panoramax IGN, auteur **mw014**, prises de vue du 8 mai 2026, Licence Ouverte 2.0.
- [LiDAR HD® IGN, nuage classé 0431-6717](https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_0431_6717_PTS_LAMB93_IGN69.copc.laz), livraison référencée 2025-06-13. [Orthophotographie IGN du carrefour](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-63561.96597%2C6022867.13845%2C-63479.12281%2C6022938.14687&WIDTH=1120&HEIGHT=960&STYLES=), utilisée pour situer les passages, les bordures et les ombres. Consultation du 27 décembre 2026, Licence Ouverte 2.0.
- © contributeurs d’OpenStreetMap, [mât nord](https://www.openstreetmap.org/node/12031973461), [mât de rive](https://www.openstreetmap.org/node/12031973459) et [mât sud](https://www.openstreetmap.org/node/12031973460), ODbL 1.0.
