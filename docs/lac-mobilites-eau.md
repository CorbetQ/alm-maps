# Lac de Maine 3.0.0 · Assistant Irigo et crues

## Suivre un bus ou un tram

Depuis la carte, ouvrir **Irigo**, ou choisir **Trajet → Irigo → Assistant Irigo**. Le filtre accepte la ligne, le numéro du véhicule, un arrêt ou la direction. Le bouton **Rames 3D et simulation** conserve la vue détaillée des Citadis et indique quand elle présente une simulation. L’assistant de suivi ne remplace jamais une position manquante par un véhicule simulé.

1. Toucher un véhicule pour consulter son dernier relevé et les prochains passages estimés. **Voir sur la carte** affiche un repère de ligne distinct de la position GPS. La cible permet de libérer ou recentrer la carte.
2. Sur un passage, activer **Approche** pour un rappel 2 minutes avant le passage estimé ou **Descente** pour un rappel 90 secondes avant. Un seul rappel est actif à la fois. Une nouvelle sélection remplace la précédente. Le rappel vise la course et l’arrêt choisis. Il ne détecte pas que le voyageur est effectivement monté à bord.
3. **Correspondances** cherche jusqu’à quatre départs théoriques après l’arrivée estimée, une marge de 90 secondes et la marche d’accès. Le calcul porte sur les huit quais les plus proches dans un rayon de 350 m. Il utilise le réseau piéton, hormis les accès de 12 m ou moins, et écarte les trajets de marche de plus de 550 m ou mal raccordés. Aucun exemple hors calendrier n’est proposé comme correspondance.
4. Si l’heure estimée change, les suggestions ouvertes sont actualisées. **Recalculer vers…** relance à la demande le calculateur depuis le quai à l’heure estimée, avec cette marge. Sans destination, choisir la suite dans le planificateur. Les horaires des autres lignes restent théoriques. Les places disponibles et les liaisons garanties ne sont pas connues.

**Gardez l’application au premier plan.** Les rappels et alertes de crue apparaissent dans l’application et, si Android l’autorise, en notification. Le refus de l’autorisation n’empêche pas l’usage de la carte. La synthèse vocale suit le réglage de l’application. Aucun service permanent ni réveil programmé ne surveille les déplacements en arrière-plan.

### Origine et fraîcheur des informations

- © Irigo et Angers Loire Métropole, [catalogue](https://transport.data.gouv.fr/datasets/angers-loire-metropole-reseau-irigo-gtfs-gtfs-rt-siri), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Positions](https://ara-api.enroute.mobi/irigo/gtfs/vehicle-positions) et [passages](https://ara-api.enroute.mobi/irigo/gtfs/trip-updates) sont interrogés à environ 15 secondes d’intervalle pendant le suivi. L’application n’envoie ni le GPS du téléphone ni le choix du véhicule à ces services.
- Les deux flux sont rapprochés par identifiants de ligne et de course. L’identifiant du véhicule permet de suivre le même numéro. Une nouvelle course interrompt le suivi. Une mesure de plus de 90 secondes ou de plus de 30 secondes dans le futur est masquée. Après 180 secondes sans relevé recevable, le suivi s’arrête. Le décompte porte sur les estimations transmises par Irigo. L’heure de départ du flux sert de secours si l’heure d’arrivée manque. Une prévision absente suspend le rappel. Aucun retard n’est inventé.
- L’écart compare le passage prévu à l’heure d’arrivée du GTFS pour la course et l’arrêt identifiés, dans la période d’en-tête du fichier, en heure de Paris. Les écarts dépassant deux heures et les boucles ambiguës sans séquence correspondante sont omis. Les dates effectivement exploitables du calculateur sont documentées dans [IRIGO.md](../IRIGO.md).
- Le complément `app/src/main/assets/irigo-direct.bin` contient 1 771 identifiants d’arrêt et 10 815 courses du [GTFS officiel](https://chouette.enroute.mobi/api/v1/datas/Irigo/gtfs.zip) du 10 décembre 2026. Il inclut les identifiants de services non proposés par le calculateur. Même licence ODbL. Recréer le complément avec `python outils/irigo-direct.py chemin/vers/gtfs.zip` à chaque renouvellement de l’index hors ligne, depuis la même archive. Empreinte SHA-256 de référence `fc4d687d0b7911d4d5b51b27deef936df836c11cbe935401d95f0e8f29736585`.

## Rivières, stations et itinéraires

**Affichage → Rivières et crues → Stations** donne les variations observées sur 1, 6 et 24 heures lorsqu’une mesure proche est disponible. La courbe représente les dernières 24 heures. Les hauteurs se rapportent au zéro propre à chaque station. Une valeur négative reste possible. Le bouton de favoris permet de fixer un seuil personnel par pas de 10 cm. Seuls les relevés récents déclenchent ce rappel. Enregistrer plusieurs stations les remonte dans la liste.

Les [prévisions officielles Vigicrues](https://www.vigicrues.gouv.fr/services/previsions.json/index.php) sont distinctes des observations. Lorsqu’elles sont disponibles, la carte de station indique la date de production, la première échéance à venir, les valeurs proches de 6 et 24 heures, le maximum central et la dernière échéance, avec la fourchette publiée. Exemple aux [Ponts-de-Cé](https://www.vigicrues.gouv.fr/services/previsions.json/index.php?CdStationHydro=L870001010&GrdSerie=H&FormatSortie=simple). Les projections âgées de plus de 36 heures ou sans échéance future sont exclues. Aucune extrapolation locale de la tendance ne complète un bulletin absent.

**Crues** propose les [23 scénarios d’emprise Vigicrues](loire/emprises.csv). Les zones automatiques requièrent deux observations récentes et séparées de 30 minutes au plus. Les simulations historiques utilisent les maxima des deux stations pour choisir le palier minimisant la somme des écarts absolus. Ces maxima ont pu être atteints à des heures ou jours différents. Les cartes montrent une approximation par scénario actuel, sans reconstituer les dégâts ni le contour exact de la crue passée.

| Secteur | Épisodes | Repères officiels consultés le 28 décembre 2026 |
| --- | --- | --- |
| Maine | Janvier 1995 et février 2021 | [Basse-Chaîne](https://www.vigicrues.gouv.fr/services/station.json/index.php?CdStationHydro=M410191050), [Cheffes](https://www.vigicrues.gouv.fr/services/station.json/index.php?CdStationHydro=M073061010) |
| Loire amont | Décembre 1982 et février 2014 | [Saumur](https://www.vigicrues.gouv.fr/services/station.json/index.php?CdStationHydro=L800001020), [Les Ponts-de-Cé](https://www.vigicrues.gouv.fr/services/station.json/index.php?CdStationHydro=L870001010) |
| Loire aval | Décembre 1982 et janvier 1995 | [Montjean](https://www.vigicrues.gouv.fr/services/station.json/index.php?CdStationHydro=M530001010), [Ancenis](https://www.vigicrues.gouv.fr/services/station.json/index.php?CdStationHydro=M612001010) |

L’analyse locale croise le tracé du trajet et les lieux favoris avec les polygones d’emprise. Elle inclut les intersections de segments et tient compte des îlots. Les ponts et tunnels sont comparés en plan. Le bouton d’alerte sur les lieux favoris s’applique uniquement aux zones issues des relevés. Une simulation n’envoie aucune notification de crue.

**Une zone potentiellement inondée ne prouve ni la fermeture ni la praticabilité d’une route.** Pour la voiture et le vélo, **Consulter les travaux** ouvre le relevé municipal d’Angers. Sélectionner la date du trajet et activer l’évitement. Lors du recalcul, une fermeture signalée entre en compte dans un rayon de 10 m si le relevé des travaux a moins d’une heure. La liste est limitée aux 100 fiches chargées et ne recense pas toutes les fermetures de l’agglomération. Les surfaces de crue ne sont pas utilisées comme interdictions de circulation. Ne jamais emprunter une route inondée. Consulter [Vigicrues](https://www.vigicrues.gouv.fr/) et suivre les consignes des autorités.

## Contrôles reproductibles

Un contrôle sur les réponses reçues le 28 décembre 2026 vers 16 h 42, heure de Paris, a retenu 127 positions récentes, dont 106 bus et 21 trams. Pour 124 de ces 127 positions, le couple ligne et course correspondait à une prévision de passage. La même vérification de lecture sur les projections Vigicrues a trouvé 67 échéances futures aux Ponts-de-Cé et 405 à Ancenis. À Basse-Chaîne, la réponse ne contenait aucune prévision. Ces résultats décrivent une interrogation ponctuelle des flux.

Les tests JVM de `LacIrigoCruesTest` couvrent des messages GTFS-RT synthétiques, les identifiants GTFS, une correspondance à la gare, les fourchettes de prévision, les îlots et les emprises embarquées. Les scénarios Android et la réception des notifications doivent aussi être contrôlés sur appareil.

```sh
./gradlew :app:testDebugUnitTest --tests '*LacIrigoCruesTest' --tests '*HydroTest'
node tests/tram_confluences.mjs
node tests/tram-attente.mjs
node tests/crues.mjs
python tests/emprises_crues.py
```
