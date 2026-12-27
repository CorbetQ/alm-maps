# Irigo dans Angers Loire Carte

Le calculateur hors ligne affiche les heures théoriques du réseau d’Angers. Les véhicules du jumeau numérique ont une régulation simulée distincte. Les retards réels, la disponibilité des ascenseurs et les perturbations ne sont pas connus.

## Compiler avec les données officielles

Depuis la racine du dépôt sous Ubuntu 24.04, lancer `DATA_DIR="$PWD/.donnees" bash outils/generer_irigo.sh`. Le script récupère le dernier GTFS public disponible et vérifie l’index avant de le placer dans les ressources Android. Pour utiliser sa propre copie du GTFS, définir `IRIGO_ZIP` avec le chemin du fichier. Les chiffres et les heures de test ci-dessous concernent la version historique de référence. Les dates du flux actualisé sont indiquées à la compilation et accessibles dans Kotlin via `Irigo.validFrom` et `Irigo.validUntil`.

## Origine et dates de la référence historique

© Irigo et Angers Loire Métropole, [catalogue](https://transport.data.gouv.fr/datasets/angers-loire-metropole-reseau-irigo-gtfs-gtfs-rt-siri), [GTFS officiel](https://chouette.enroute.mobi/api/v1/datas/Irigo/gtfs.zip), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). L’index dérivé `app/src/main/assets/irigo.bin` est diffusé sous cette même licence. Le fichier du 10 décembre 2026 à 01 h 01 UTC a été archivé avec les contrôles V13. Son empreinte SHA-256 est `fc4d687d0b7911d4d5b51b27deef936df836c11cbe935401d95f0e8f29736585`.

Les horaires de tramway et des lignes urbaines s’arrêtent le 21 février 2027, avant la fin théorique de l’en-tête du 10 mars 2027. La recherche couvre la période commune du 10 décembre 2026 au 21 février 2027. En dehors de ces 74 jours, elle montre un **exemple explicitement daté** sur un jour de semaine équivalent de janvier 2027. Il faut vérifier les heures sur [irigo.fr](https://www.irigo.fr/) avant le départ. Les heures sont françaises, y compris si le téléphone utilise un autre fuseau.

L’index regroupe les trams A, B et C et 34 lignes de bus, express, navette et nuit. Les circuits dédiés ou scolaires de 100 et plus, ainsi que SCO, sont écartés. Il contient 1 446 points d’arrêt, 10 528 courses types, 373 776 passages et 213 variantes de sens, dessertes ou permissions. Le calendrier et ses exceptions donnent 136 781 courses datées, dont 34 393 de tram. Les 4 courses sans tracé des lignes E23 et E25 restent accessibles avec une mention de tracé schématique.

## Choix d’itinéraire

Le moteur examine les courses de la veille, du jour et du lendemain dans les neuf heures qui suivent le départ, y compris les heures GTFS après 24 h. Il respecte les interdictions de montée et de descente. Trois tours autorisent jusqu’à deux correspondances. Chaque tour conserve l’arrivée la plus précoce par arrêt et privilégie la marche la plus courte en cas d’égalité. Le classement final ajoute à l’heure d’arrivée une demi-seconde par seconde de marche et deux minutes par changement. Ces pénalités ne sont pas incluses dans la durée annoncée.

Les candidats d’accès et de sortie sont cherchés à 1 400 m à vol d’oiseau et les correspondances à 250 m. Le facteur de détour initial est de 1,28. Les marches retenues utilisent le réseau piéton local à 1,2 m/s au plus, avec délais et traversées du modèle routier. Il faut 45 secondes de marge à la première montée et 90 secondes en plus de la marche pour changer de véhicule. Si une marche ne permet pas de prendre la course, les coûts sont corrigés avant une nouvelle passe, dans une limite de douze essais. La recherche est bornée et peut manquer une alternative.

Les accès de 12 m ou moins et les derniers décalages entre les arrêts GTFS et le graphe, jusqu’à 65 m de chaque côté, sont interpolés. Les marches sur voirie sont limitées à 2 km en accès et 550 m en correspondance. Les trajets doivent être vérifiés sur place pour l’accessibilité. Les départs proches indiquent la distance à vol d’oiseau et ne réservent aucun temps d’accès.

Les tracés GTFS sont simplifiés avec un seuil de 1 m. Les arrêts sont projetés dans l’ordre de desserte par programmation dynamique sur le tracé de chaque variante. L’écart médian en plan est de 5,2 m. La représentation ne décrit pas au centimètre l’implantation du quai ou de la voie.

## Reproduction

Depuis la racine du projet, Python 3.11 sans dépendance supplémentaire, puis Java 17+ et Gradle 8.10.2. Définir `GRADLE_HOME` sur la distribution Gradle décompressée pour utiliser son compilateur Kotlin.

```sh
python3 outils/irigo.py /chemin/irigo-20261210.zip
bash tests/IrigoRun.sh
```

L’empreinte SHA-256 de l’index de référence est `7b41daf3d53222e52530e3703094a476d9492b0801d89e7babdc1eae729e745f`. Les contrôles JVM sur les données réelles couvrent neuf itinéraires et le calendrier. Le trajet 6905097 au départ d’Avrillé-Ardenne le 12 janvier 2027 à 08 h 06 rejoint Roseraie à 08 h 47 min 20 s après 24 arrêts. Pour conserver le journal de test de la référence, lancer `bash tests/IrigoRun.sh > tests/Irigo.log`. Les heures attendues par ce test correspondent au fichier de référence uniquement. Les temps de calcul sur cette machine ne mesurent pas ceux d’un téléphone.

Pour actualiser les horaires, récupérer le dernier ZIP GTFS officiel et relancer le générateur. Vérifier les dates communes, les nouvelles lignes et les contrôles de référence avant de signer un nouvel APK. La mise à jour des horaires du calculateur ne recalcule pas les rames simulées du jumeau numérique.
