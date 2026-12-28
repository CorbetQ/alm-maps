# Irigo · suivi des rames

## Utilisation

Le bouton **Irigo** de la carte ouvre la liste des rames. Le bouton d’itinéraire en haut à droite permet aussi de préparer un déplacement. Le même tableau reste accessible via **Couches et commandes → Suivre une rame**.

1. Filtrer par ligne ou saisir un numéro, un arrêt indiqué par la rame ou une destination. La recherche ignore les accents et les tirets.
2. Choisir la rame. La fiche de la carte affiche son numéro, la ligne, la source, la direction et l’arrêt lorsque ces données sont disponibles. La vitesse réelle n’apparaît que si le réseau la diffuse.
3. Déplacer la carte pour libérer la caméra. La rame reste sélectionnée. La cible reprend le suivi en conservant le zoom, l’orientation et l’inclinaison choisis.
4. Le bouton tramway rouvre la liste en conservant les filtres. La rame suivie arrive en tête si elle correspond aux filtres. La croix arrête le suivi.

## Relevés et délais

[Irigo et Angers Loire Métropole](https://www.irigo.fr/) publient les [positions GTFS Realtime via Ara](https://ara-api.enroute.mobi/irigo/gtfs/vehicle-positions). L’application demande les positions des véhicules du réseau au premier plan, sur la carte native et pendant le suivi si la couche des trams et **Positions Irigo** sont activées. Après une réponse, elle attend 15 secondes avant la demande suivante. Une actualisation manuelle est possible dans la liste. La requête ne contient aucune coordonnée du téléphone.

Le 28 décembre 2026 à 12 h 41 UTC, un contrôle du flux a identifié 21 rames des lignes A, B et C. Les 21 courses et codes d’arrêt de cet échantillon avaient une correspondance dans l’horaire statique. Les positions avaient déjà entre 60 et 62 secondes de retard à la réception. L’intervalle de consultation ne garantit donc pas la fraîcheur du relevé. La carte ne prédit aucun déplacement entre deux positions publiées.

Le décodeur vérifie l’âge du flux, la ligne, le numéro du véhicule, la zone géographique et l’horodatage individuel. Une trame partielle, plus ancienne ou illisible et un échec réseau ne suppriment plus les positions encore fraîches. Les doublons ne déclenchent plus de nouvelle projection sur les rails. Au-delà de 90 secondes, une position est retirée. Des rames absentes du flux peuvent circuler.

Si la rame sélectionnée disparaît, le point est masqué après 90 secondes. La sélection attend encore 60 secondes au maximum. Seuls une ligne, un numéro et un identifiant de course identiques permettent une reprise pendant cette attente. Un déplacement du plan conserve la caméra libre. Sans relevé exploitable à l’issue du délai, la carte revient aux horaires GTFS simulés. Le passage entre les deux sources interrompt explicitement la sélection pour éviter de confondre deux affectations portant le même numéro. Le calendrier embarqué couvre le 10 décembre 2026 au 21 février 2027. En dehors de cette période, l’exemple du 12 janvier 2027 est utilisé. Voir la [méthode de projection, les vitesses et les limites](../../app/src/main/assets/atlas/tram/confluences.md).

## Fluidité et contrôles

- La liste Android compose à la demande les fiches visibles. Pendant le suivi individuel, seule la fiche sélectionnée traverse le pont entre la WebView et Kotlin. Les commandes de sélection sont numérotées pour écarter les réponses antérieures à la dernière action.
- Le suivi automatique utilise une zone centrale de tolérance. En dehors de cette zone, le déplacement de caméra conserve le niveau de zoom. Le réglage de réduction des animations reste prioritaire.
- `node tests/tram_confluences.mjs` vérifie le décodeur, les doublons, les flux incomplets, les mesures périmées, les vitesses et les mouvements simulés. Un fichier VehiclePositions récent peut être fourni en argument.
- `python3 tests/confluences.py` teste le pont de l’atlas, les gestes de pause et de reprise, le changement de rame, l’arrêt et la séparation des sources sous Chromium. `ConfluencesTest.kt` couvre les libellés, les filtres et les vitesses absentes. Ces tests sont distincts d’un essai sur téléphone avec déplacement sur le terrain.
- Le 28 décembre 2026 à 12 h 47 UTC, un essai ciblé de l’atlas dans Chromium avec une seconde réponse réelle a retrouvé 21 rames. Le contrôle a suivi la rame 2012 sur la ligne A, direction Avrillé-Ardenne, arrêt annoncé Berges de Maine. Le glissement manuel, la reprise, la conservation de la sélection après un paquet invalide, la séparation entre simulation et direct et l’arrêt du suivi ont réussi. Le scénario graphique complet a dépassé son délai local de 65 secondes pendant le chargement, avant la section tramway.
- `tests/confluences_android.py` vérifie sur émulateur le raccourci direct **Irigo**, la conservation du filtre B au retour dans la liste et la remise à zéro avec **Toutes**.

Lors d’un essai supplémentaire, la position du Citadis 1003 était déjà âgée de 88 secondes. La disparition en cours de glissement a été reproduite. Après correction, une réponse de 20 rames reçue le 28 décembre 2026 a été rejouée sous Chromium, horloge contrôlée. La position de la 2012 disparaît après 90 secondes, son identité est conservée pendant l’attente et la même affectation fraîche rétablit le suivi. L’arrêt manuel et la coupure explicite du direct annulent cette attente. Le test du délai utilise une horloge contrôlée et ne mesure pas un temps de rétablissement du réseau.

Au retour du premier plan, l’expiration précède la fusion du paquet reçu, même si le minuteur de la WebView ne s’est pas encore relancé. Le test `node tests/tram-attente.mjs` envoie au moteur de suivi des messages binaires GTFS-RT synthétiques avec et sans rendu intermédiaire. Il contrôle notamment les bornes de 90 et 150 secondes, une réaffectation, un changement de ligne, la caméra libre et l’arrêt volontaire.
