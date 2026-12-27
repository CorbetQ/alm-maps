# Les trois lignes de tramway d’Angers

Cette reconstitution dans l’atlas utilise les horaires théoriques d’Irigo. Les positions des rames, les temps de stationnement, les manœuvres et les affectations sont simulés. Le modèle ne fournit ni localisation en temps réel ni information voyageurs.

## Périmètre

Le calendrier va du 10 décembre 2026 au 21 février 2027 inclus, en heure de Paris. L’en-tête du flux couvre une période plus longue, jusqu’au 10 mars 2027, mais aucune course de tramway n’est publiée après le 21 février. Les 74 jours civils se déclinent en 19 programmes d’exploitation. Les 39 identifiants de service GTFS et leurs exceptions déterminent la circulation de 2 930 courses distinctes. Les 58 629 lignes horaires couvrent 85 codes de quai, 42 noms de station et 32 variantes de parcours.

| Ligne | Terminus | Stations sur le parcours principal | Départs sur 74 jours | Départs du 12 janvier |
|---|---|---:|---:|---:|
| A | Roseraie et Avrillé-Ardenne | 25 | 11 646 | 195 |
| B | Monplaisir et Belle-Beille Campus | 18 | 12 373 | 205 |
| C | Roseraie et Belle-Beille Campus | 19 | 10 374 | 170 |
| Ensemble | | 42 distinctes | 34 393 | 570 |

Le mardi 12 janvier 2027, la rame 1003 se met en mouvement à 5 h 02 min 17 s en direction de Molière. À 5 h 06 min 36 s, trois rames sont en mise en place. La première course du matin part de Verneau à 5 h 09 min 30 s. La dernière rame de cette journée d’exploitation rentre au garage le lendemain à 1 h 56 min 04 s. Le modèle mobilise 32 rames distinctes dans la journée. Le service réduit des 25 décembre et 1er janvier mobilise huit rames.

## Sources et réutilisation

- [Irigo et Angers Loire Métropole, catalogue national](https://transport.data.gouv.fr/datasets/angers-loire-metropole-reseau-irigo-gtfs-gtfs-rt-siri), [GTFS statique](https://chouette.enroute.mobi/api/v1/datas/Irigo/gtfs.zip), [catalogue local](https://data.angers.fr/explore/dataset/angers-loire-metropole-horaires-reseau-irigo-gtfs-rt/). Téléchargement du 26 décembre 2026, dernière modification HTTP du 10 décembre 2026 à 01 h 01 UTC. Le SHA-256 du ZIP initial est `fc4d687d0b7911d4d5b51b27deef936df836c11cbe935401d95f0e8f29736585`. L’extrait joint conserve les lignes de tramway et les tables nécessaires à leur calcul.
- © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026 à 21 h 21 UTC. Les six relations 1638267, 3309791, 11833212, 11833213, 12112438 et 12112439 donnent les voies parcourues dans chaque sens. Les fichiers NDJSON contiennent le graphe local et les relations utilisés.
- Les données GTFS et OpenStreetMap et la base dérivée sont diffusées sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- [IGN, orthophotographies de la Géoplateforme](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&REQUEST=GetCapabilities), couche ORTHOIMAGERY.ORTHOPHOTOS, consultée pour le raccordement au dépôt. Aucune image n’est nécessaire au fonctionnement.
- [Parc du tramway d’Angers](https://fr.wikipedia.org/wiki/Tramway_d%27Angers), tableau du matériel roulant consulté le 26 décembre 2026. Le parc modélisé comprend les 17 Alstom Citadis 302 numérotés de 1001 à 1017 et les 20 Citadis 305 numérotés de 2001 à 2020.

## Méthode et limites

Les voies suivent le graphe OpenStreetMap. Les arrêts sont recalés sur les nœuds de voie, avec un décalage maximal de 21 m par rapport aux points GTFS. Le calcul du plus court chemin pénalise les mouvements à contresens et interdit les demi-tours en pleine ligne. Les quais des terminus sont attribués selon leur disponibilité. Certains itinéraires d’aiguillage peuvent emprunter une voie dans le sens opposé à son sens usuel. Un raccord d’environ 20 m en sortie sud du centre Raymond Perron complète la topologie à proximité de Verneau. Sa position précise reste une hypothèse.

Le flux ne contient pas de roulements de rames. Les enchaînements retiennent une attente de 2 à 25 minutes au même terminus et privilégient la continuité de ligne. Huit voies longues accueillent 37 emplacements distants de 37 m. La sortie privilégie l’emplacement libre d’accès le plus proche de l’aiguille. Le retour remplit d’abord le fond des voies. Les rames peuvent repartir après un garage en journée. Les retournements utilisent notamment les deux voies d’arrière-gare de Roseraie et, en pointe, une arrière-gare d’Avrillé-Ardenne. Le premier début de nuit repose sur le programme du premier jour connu. Après minuit, les arrivées du jour précédent sont distinguées des départs du jour courant. Les affectations restent continues à 3 h.

Le déplacement interpole les distances sur rail avec une accélération et un freinage progressifs. Le flux donne une arrivée et un départ simultanés sur 58 603 lignes horaires. La simulation réserve en général 12 s dans l’intervalle suivant et jusqu’à 29 s pour certains croisements. Les 26 attentes explicites de 120 s sont conservées. Quatre paires de courses du flux prévoient le même quai à la même seconde à Saint-Serge Université et au Centre de Congrès. Pour espacer les rames, le modèle décale certains passages intermédiaires de la ligne B de 15 à 45 s, sans changer l’horaire de fin. Les horaires bruts restent disponibles dans la table trips et les adaptations dans regulation et holds.

Les mouvements à vide font l’objet d’une recherche de créneaux par pas de trois secondes pour réduire les rapprochements. Cette heuristique ne simule ni les signaux, ni les réservations d’itinéraires, ni les incidents. Des proximités et recouvrements restent possibles, en particulier aux croisements, dans les courbes et lors des changements de voie. Une validation opérationnelle demanderait les données d’aiguillage, de garage et de roulement de l’exploitant.

## Intégration et reproduction

Le site utilise seulement `dist/tram/simulation.js` et `dist/tram/circulations.json`. Le module charge le fichier voisin par défaut. Les coordonnées sont en mètres locaux, avec x vers l’est et y vers le sud, selon la projection de l’atlas autour de −0,555° et 47,47°. La vitesse est en km/h et l’angle en radians depuis l’est dans le sens horaire.

```js
import { loadTram } from './tram/simulation.js'
const sim = await loadTram()
const rames = sim.state('2027-01-12', 5 * 3600 + 396)
const avant = sim.sample(rames.find(r => r.id === '1003'), 13)
```

Le simulateur fournit lines, rails, stops, fleet, depot, dates, defaultDate, state et sample. L’heure de state est en secondes civiles locales et accepte des fractions de seconde. La méthode sample suit la même voie à la distance signée indiquée, positive vers l’avant. Les statuts sont depot, deadhead, layover, service et stop. La destination des mouvements à vide indique le terminus, l’arrière-gare ou le centre de maintenance.

Pour reconstruire la base sans accès réseau une fois les dépendances installées, utiliser Python 3.11 ou plus récent et Node.js 24.

```sh
python3 -m pip install -r requirements.txt
./build.sh
```

Les tests comparent les départs datés du calendrier aux plans calculés, les horaires bruts et les raccordements entre sections. Ils vérifient les identités des 37 rames et échantillonnent la journée de référence toutes les deux secondes. L’écart maximal entre deux sections raccordées est inférieur à 2 mm. Ce chiffre mesure la continuité numérique du tracé et ne donne aucune indication sur sa précision géographique. Le diagnostic optionnel `node cross.mjs 0 2 6 11` recherche les rapprochements de centres sur plusieurs programmes. Les voies parallèles produisent aussi des signalements.

Pour une mise à jour, les scripts rail.py et relations.py lisent un nouvel extrait régional situé dans ../carto/region.osm.pbf et demandent le module osmium. Le script ortho.py utilise requests. Les identifiants de quais, de voies, de courses et les adaptations de régulation doivent être revus lors d’un changement de millésime.

## Régulation simulée

La révision V13 conserve les courses et les tableaux d’horaires d’origine. Des attentes en amont et un retour à vide ralenti évitent des occupations incompatibles sur les aiguilles et les voies communes. Les entrées `dispatch` sont indexées par programme, service, événement et tronçon. Une valeur positive mesure un décalage en secondes. Le code −1 désigne un mouvement à vide et −3 un allongement de sa durée. Les positions et les temps régulés restent des hypothèses de simulation. Le liseré des portes indique un côté compatible à l’arrêt et s’abstient en cas de double rive.
