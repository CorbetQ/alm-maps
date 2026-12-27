# Calcul routier hors ligne

Les trois modes terrestres utilisent le même graphe orienté local. Irigo utilise également le mode marche pour contrôler les liaisons à pied. La classe Kotlin `Routes` lit `app/src/main/assets/routes.bin`. Elle ne contacte aucun service et ne conserve aucun historique de position. La construction du graphe et le calcul des itinéraires s’exécutent en dehors du fil d’affichage.

## Préparer les données

Depuis la racine du dépôt sous Linux, avec Python 3.12 et curl, lancer les commandes suivantes. Le premier téléchargement contient l’ensemble des Pays de la Loire. Prévoir plusieurs gigaoctets disponibles pour le traitement.

```sh
python3 -m pip install 'osmium>=4' 'shapely>=2.1,<3'
export DATA_DIR="$PWD/.data"
bash outils/generer_routes.sh
```

Le script produit `app/src/main/assets/routes.bin` et `app/src/main/assets/atlas/data/territoire.json`. Le dossier `DATA_DIR` conserve le PBF, les contours communaux, l’extrait de travail et le graphe pour les autres générateurs. Pour renouveler les sources, choisir un dossier neuf. L’option `--sources-only` s’arrête après récupération du PBF et des contours.

## Sources et licence

Données © [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Le fichier `routes.bin` est une base dérivée, distribuée sous cette même licence. Il est extractible de l’APK sans clé, sous le chemin `assets/routes.bin`. Les scripts de transformation et les règles de profil sont inclus dans le projet.

La génération utilise l’[extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) actuellement disponible. Les coordonnées sources sont en WGS84. La sélection reprend les contours communaux de l’[API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes), Licence Ouverte, avec un repli sur [France GeoJSON](https://github.com/gregoiredavid/france-geojson). La propriété `source` du fichier `territoire.json` conserve le lien retenu. Les voies qui franchissent la limite étendue de 1 650 m sont conservées entières lorsque l’un de leurs sommets est dans le périmètre et que l’extracteur a retenu la voie.

## Référence historique

Les résultats ci-dessous décrivent le calcul d’origine sur les contours de la carte V13 et l’extrait régional horodaté du 25 décembre 2026 à 21 h 21 min 35 s UTC. Les prochaines compilations peuvent donner des graphes, nombres de tronçons et itinéraires différents. La préparation affiche les empreintes des fichiers réellement utilisés dans le journal de compilation.

| Fichier historique | SHA-256 |
|---|---|
| PBF régional utilisé | `15e8bc7c2cc7e58a413c1a39cd97fe5c3acbccf08511dd889f9d4b1f49dc50f4` |
| routes.bin | `3ce7a6d39d896a021a82c6f20a642987d4864b41b416138a2fd4d657cedeb497` |

## Modèle et limites

Le graphe de référence conserve 116 029 nœuds, 153 549 tronçons et 573 320 points de géométrie, extrémités répétées comprises. La projection locale utilise le parallèle 47,47° pour les calculs rapides. Les longueurs affichées utilisent la latitude moyenne de chaque intervalle. Ponts et passages inférieurs restent séparés tant que leurs voies OSM ne partagent pas de nœud. Un index de cellules de 320 m accélère le rattachement au segment autorisé le plus proche. Les voies rapides et les ronds-points ont une pénalité de rattachement pour privilégier une desserte à proximité.

La recherche A* mémorise le meilleur coût par arc entrant. Les restrictions avec voie de transit sont testées sur la chaîne des arcs déjà traversés. Une autre approche plus coûteuse arrivant par le même arc peut être écartée. Les trajets calculés ne sont donc pas garantis optimaux. La composante principale joignable dans les deux sens est sélectionnée pour chaque mode, avant application des restrictions de virage. Certaines dessertes isolées peuvent être absentes.

| Profil | Somme des axes admis | Rattachement maximal | Hypothèses |
|---|---:|---:|---|
| À pied | 6 738,0 km | 250 m | 4,7 km/h sur sol courant. Priorité aux cheminements dédiés. Ralentissement sur escaliers et sol meuble |
| Vélo | 5 797,3 km | 250 m | 16,5 km/h sur aménagement cyclable. Prise en compte des contresens autorisés et des voies interdites. Exclusion des escaliers |
| Voiture | 3 988,6 km | 400 m | Vitesses estimées par catégorie et limitation déclarée. Pénalité sur les dessertes de service, signalement du péage |

Les longueurs par profil se recouvrent. Les durées intègrent des attentes estimées aux feux et carrefours. Les coûts de préférence utilisés pour choisir le chemin sont séparés du calcul du temps affiché. Les restrictions d’accès, barrières, sens uniques et exceptions par mode sont traités selon les attributs reconnus dans `outils/routes_build.py`. Le nombre de sorties de giratoire est déduit des branches accessibles. Une desserte ou une voie privée mal renseignée peut fausser le compte. Pour une traversée piétonne ou cyclable sans nom, seul un nom de chaussée unique à un nœud commun est utilisé.

Parmi 1 450 relations de restriction retenues par l’extraction régionale locale, 1 080 donnent au moins une interdiction active, pour 1 093 chaînes distinctes. Les 306 relations hors graphe, les 57 sans transition active identifiée et les 7 sans objet de transit exploitable restent distinctes. Les identifiants des deux derniers groupes figurent dans [le journal de construction historique](tests/RoutesBuild.log).

Le dernier accès au lieu visé peut se trouver sur une voie proche de la destination. Le trajet s’arrête au point projeté et signale les écarts de plus de 20 m. Une entrée exacte, le bon côté d’une chaussée ou le niveau d’un ouvrage ne peuvent pas toujours être déduits d’un seul point GPS. La précision dépend de la réception du téléphone et des données disponibles. Travaux, état du trafic, fermetures temporaires, restrictions conditionnelles, gabarits particuliers, dénivelé et règles locales absentes des attributs pris en charge restent à contrôler. Les itinéraires piétons peuvent comporter des escaliers et ne constituent pas une certification d’accessibilité. Respecter la signalisation sur place.

## Vérification

Depuis la racine du projet, avec JDK 17 et les bibliothèques de Gradle 8.10.2 disponibles localement, exécuter la commande suivante.

```sh
GRADLE_HOME=/chemin/gradle-8.10.2 bash tests/RoutesRun.sh
```

[Le banc d’essai](tests/RoutesTest.kt) couvre six couples de lieux dans les trois modes et les 29 centres communaux depuis la gare d’Angers Saint-Laud, soit 105 itinéraires. Sur la référence historique, les rattachements aux centres communaux vont jusqu’à 43 m à pied, 47 m à vélo et 92 m en voiture. Ce sont les écarts entre un centre conventionnel et le réseau accessible. Les essais ne mesurent pas la précision GPS du téléphone.

Deux contrôles directionnels utilisent des points situés à l’intérieur des segments. Rue Boisnet, voie 5412386, la voiture parcourt environ 40 m dans le sens autorisé et 885 m en retour sur le graphe de référence. Le vélo parcourt également 40 m dans le sens inverse autorisé. Le virage à gauche interdit par la relation 2603326 de la rue Saint-Jacques vers la rue Ambroise-Paré impose un détour d’environ 234 m. Le banc vérifie aussi le refus d’un point hors carte, les coordonnées invalides, les trajets nuls, l’ordre des manœuvres et la continuité des points calculés.

## Reconstruire un millésime précis

Pour employer une source archivée et ses contours, appeler directement les deux scripts de transformation.

```sh
python3 outils/routes_extract.py /chemin/pays-de-la-loire.osm.pbf routes.raw.gz
python3 outils/routes_build.py routes.raw.gz /chemin/territoire.json routes.bin
GRADLE_HOME=/chemin/gradle-8.10.2 bash tests/RoutesRun.sh routes.bin
```
