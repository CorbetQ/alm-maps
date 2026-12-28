# Confluences · Suivre les tramways d’Angers

## Identifier la source

- **Positions Irigo** affiche les relevés récents du [flux public VehiclePositions](https://ara-api.enroute.mobi/irigo/gtfs/vehicle-positions). Les coordonnées du téléphone ne participent pas à la requête. Le flux peut être incomplet, en retard ou momentanément vide. Une rame absente du flux peut circuler.
- **Simulation GTFS** affiche les mouvements calculés sur l’horaire statique. Le calendrier embarqué couvre 74 jours de service entre le 10 décembre 2026 et le 21 février 2027. En dehors de la période, le calendrier de démonstration s’ouvre le 12 janvier 2027 à 8 h 05, heure de Paris. Les numéros, les sorties et les retours au dépôt relèvent alors de la simulation.

L’application peut demander un relevé toutes les 15 secondes au premier plan, sur la carte native et pendant le suivi si les positions Irigo et la couche des trams sont activées. Le décodeur lit les messages complets GTFS-RT, sélectionne les identifiants de ligne A, B et C et conserve la mesure la plus récente pour chaque véhicule identifié. Il vérifie l’horodatage du flux et celui de la rame. Les données de plus de 90 secondes ou de plus de 30 secondes dans le futur sont écartées. Lorsqu’aucun relevé exploitable ne reste, la simulation reprend. Un changement de source interrompt le suivi pour éviter d’assimiler une affectation calculée à une affectation réelle.

Le numéro affiché provient du champ `vehicle.id`. L’association à un Citadis 302 ou 305 est déduite du parc connu. Le nom de destination est fourni uniquement pour une correspondance de course et de ligne dans l’horaire embarqué. Une vitesse n’est indiquée en direct que si le flux la publie. Les positions restent fixes entre relevés. Pour le dessin, les articulations suivent la voie la plus proche de la ligne, dans un rayon de 25 m, en tenant compte du cap disponible. Au-delà, le point publié est conservé. La voie exacte d’une rame et sa position au moment de la consultation restent incertaines.

## Comment les rames simulées se déplacent

Le calcul parcourt chaque interstation dans les deux sens de calcul pour déterminer où accélérer et quand amorcer le freinage. Une enveloppe de vitesse est échantillonnée tous les 4 m au plus. Une moyenne glissante de 1,3 seconde lisse les transitions. Les accélérations longitudinales restent comprises entre −1,15 et +1,00 m/s². La vitesse de croisière est ajustée au temps disponible. Un trajet trop court est prolongé dans le modèle et les marges suivantes peuvent absorber cet écart. Les heures du fichier GTFS restent intactes.

| Situation sur le tracé | Plafond simulé |
| --- | ---: |
| Rayon inférieur à 40 m ou mouvement à vide de moins de 250 m | 15 km/h |
| Rayon de 40 à moins de 85 m | 25 km/h |
| Rayon de 85 à moins de 165 m | 30 km/h |
| Autres sections | 50 km/h |

Le rayon est estimé sur trois points espacés de 12 m le long du rail. Le plafond le plus bas s’applique en tenant compte des valeurs `maxspeed` relevées sur 16 chemins OpenStreetMap marqués `railway=tram`, dont 15 à 30 km/h et un à 50 km/h. Sur les voies partagées, cette indication peut concerner la circulation routière. Les seuils de courbure, les accélérations et la limitation des manœuvres sont des hypothèses de modélisation. Seul l’exploitant peut confirmer ses consignes de conduite, les signaux et les limitations opérationnelles.

## Reproduire les contrôles

Depuis la racine du dépôt, avec Node.js 24, exécuter `node tests/tram_confluences.mjs`. Un fichier protobuf local peut être fourni en argument pour compter ses mesures encore valides. La vérification hors ligne inclut des messages synthétiques pour les doublons, les bus, l’expiration, les fichiers tronqués et l’absence de vitesse.

Le test du calendrier retrouve 34 393 courses de tramway et 37 rames simulées. Le contrôle de la journée du 12 janvier, toutes les demi-secondes, examine 6 393 600 états. La vitesse maximale observée est de 39,48 km/h. Le plus faible écart mesuré entre deux centres est de 2,76 m. Cet échantillon ne vérifie ni toutes les journées ni la séparation des carrosseries. Le test d’une ligne droite synthétique confirme le plafond de 50 km/h et la continuité du freinage.

Le script `outils/vitesses_tram.py` produit le fichier `tram/vitesses.js` à partir d’un extrait PBF avec la bibliothèque Python osmium. Les coordonnées projetées doivent correspondre à celles de l’atlas.

## Références

- [Irigo et Angers Loire Métropole, catalogue national des transports](https://transport.data.gouv.fr/datasets/angers-loire-metropole-reseau-irigo-gtfs-gtfs-rt-siri) et [horaire statique](https://chouette.enroute.mobi/api/v1/datas/Irigo/gtfs.zip).
- [Spécification des positions GTFS Realtime](https://gtfs.org/documentation/realtime/reference/#message-vehicleposition).
- © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026. Données dérivées sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- [Historique de la simulation et des parcours de l’atlas V13](sources.md).
