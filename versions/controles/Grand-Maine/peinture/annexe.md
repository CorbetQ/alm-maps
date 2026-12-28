# Grand-Maine 2.5.0 · Réservations de peinture sur voies rapides

Sur les **685 axes** du réseau rapide modélisé (206,875 km), 674 portent du marquage calculé. Donner priorité aux relevés modifie 615 axes, dont 298 bretelles. Sur 1 878 tracés non vides, 1 504 changent. Les 3 671 portions retirées comprennent 120 108 des 306 969 segments élémentaires. Ces nombres cumulent les deux rives et les séparations de files.

| Indicateur | Sans réservations | Avec réservations |
|---|---:|---:|
| Longueur des tracés, intervalles inclus | 578,069 km | 351,381 km |
| Blanc calculé, espaces entre tirets déduits | 419,751 km | 271,187 km |
| Blanc calculé à moins de 1,64 m d’un relevé | 117,544 km | 17,24 m |
| Segments avec contact de peinture détecté | 16 266 | 0 |
| Longueur estimée avec contact | 25,887 km | 0 détecté |

**Interprétation.** Les contacts avant correction concernent 462 axes et 774 tracés. Les réservations protègent aussi les espaces entre deux tirets observés. Les 226,687 km de tracés écartés ne sont donc pas une mesure de doublons. Au pas maximal de 25 cm, trois sondes transversales par station vérifient si la peinture calculée tombe dans une bande ou un polygone mesuré. Ce test vectoriel à 5,75 pixels par mètre précède la découpe graphique finale. Il peut manquer des recouvrements étroits et ne valide pas les positions sur le terrain.

**Cadence.** Les 1 355 reprises de lignes discontinues après réservation respectent la phase de l’axe routier. En courbe, la rive n’a pas la même longueur que cet axe. Par rapport au trait continué sans masquage, l’écart médian est de 4,9 cm. Il dépasse 50 cm dans 162 cas et 1 m dans 67 cas, dont 59 en bord de bande d’arrêt d’urgence. Le maximum atteint 2,88 m sur l’A87 (OSM 59314816). Ces écarts signalent les reprises à examiner en priorité.

**Reproduction.** Depuis la racine du dépôt avec les données extraites, lancer `node chemin/vers/rejeu.mjs . axes.csv > bilan.json` sous Node 24. Le test appelle deux fois le module réel `corridors`, qui utilise `traceLibre`, avec et sans les 50 357 relevés uniques des 322 tuiles. Après exclusions, 50 260 relevés sont admissibles au calcul de proximité. Le tableau par axe identifie chaque objet OSM par son identifiant et son point de départ. Sources du modèle © contributeurs OpenStreetMap, IGN et Angers Loire Métropole.
