# Angers Loire Carte · Monplaisir 3.1.0-alpha03

[Rapport PDF](../../../docs/Monplaisir-alpha03.pdf) · [Compilation et essais](https://github.com/CorbetQ/alm-maps/actions/runs/52368404674) · [Protocole reproductible](Protocole.md)

La migration en C++ est partielle. L’application de laboratoire apparaît sous le nom **ALC · Vulkan** sur Android 8 ou plus récent. Elle porte l’identifiant `fr.angersloire.carte.vulkan` et le code 18. Elle est construite au [commit 5438117](https://github.com/CorbetQ/alm-maps/commit/5438117). La version stable sur la branche principale reste inchangée.

[Télécharger l’archive de test GitHub Actions](https://github.com/CorbetQ/alm-maps/actions/runs/52368404674/artifacts/18078874264) · [Somme SHA-256](android/ALC-Vulkan-test.apk.sha256) · [Vérification de la signature](android/signature.txt)

L’archive nécessite une connexion GitHub et sa durée de disponibilité est limitée. La signature de débogage diffère de l’alpha02. Si les deux éditions de laboratoire entrent en conflit, retirer la précédente efface ses données. Conserver l’application stable.

## Promenade sur Android 15 et 16

Le banc reproduit deux scènes en 720 × 450 et anticrénelage 4× sur émulateur Android CLI Pixel 5 x86-64, rendu logiciel SwiftShader. Chaque cellule de temps contient la médiane puis le 95ᵉ centile, en millisecondes. Chaque série comprend une pose à froid, huit poses d’échauffement et 48 poses chronométrées. Les contrôles de couleur sont effectués sur cinq poses précises par scène.

| Android et scène | WebGL avec lecture | Vulkan avec lecture | Vulkan direct | Écart RVB moyen sur 255¹ |
|---|---:|---:|---:|---:|
| [15](android/15.json) · IceParc · jour | 73,1 / 133,3 | 111,5 / 166,1 | 26,6 / 132,4 | 0,482 |
| [15](android/15.json) · Ralliement · nuit | 137,8 / 180,6 | 153,6 / 204,1 | 23,6 / 179,5 | 0,508 |
| [16](android/16.json) · IceParc · jour | 118,5 / 185,3 | 204,5 / 264,0 | 77,7 / 230,3 | 0,481 |
| [16](android/16.json) · Ralliement · nuit | 204,5 / 261,6 | 288,0 / 339,0 | 152,5 / 340,9 | 0,508 |

¹ WebGL contre Vulkan, en lecture complète des pixels et avec un ciel commun. La sortie directe Vulkan a été relue hors chronomètre sur les 20 vues de contrôle. Les temps directs vont de la préparation de la caméra à la notification de la texture Android. Les temps avec lecture incluent le rapatriement de 1 296 000 octets par vue. L’accusé de réception direct transporte 4 octets. Les temps excluent le chargement du quartier et ne donnent pas la cadence réelle d’un téléphone.

Sur ces quatre séries, la sortie directe réduit le délai médian de 47,0 à 84,6 % par rapport à Vulkan avec lecture. Le délai au 95ᵉ centile reste supérieur à celui de WebGL dans deux séries sur quatre, toutes deux sous Android 16. Les 20 captures de la texture et de la sortie Vulkan avec lecture sont identiques pixel par pixel.

Le banc varie fortement entre deux compilations et deux hôtes. La compilation précédente f9ac8a0 donnait des médianes de 97,5 et 78,0 ms en sortie directe sur [Android 15](android/15-f9ac8a0.json), 74,5 et 126,4 ms sur [Android 16](android/16-f9ac8a0.json). Dans ce premier essai, le 95ᵉ centile de la sortie directe dépassait celui de WebGL dans les quatre cas. Le chiffre de la dernière compilation ne prédit donc pas le gain sur téléphone.

La comparaison est disponible dans les réglages. L’application peut mémoriser un choix différent pour le jour et la nuit en fonction des mesures. Le test porte sur deux scènes différentes. Il n’isole pas le coût de la nuit. Une préférence pour WebGL ne désactive pas les services C++.

## Passage entre la carte, la promenade et le plan sur Android 15

Les deux émulateurs utilisent la même définition, les mêmes gestes ADB et des options WebView adaptées à chaque moteur. Le parcours de référence désactive le canal graphique natif pendant ce lancement. Les calculs CPU et WebAssembly restent disponibles. Les étapes prévues sont le déplacement, la promenade, le plan et le survol. Le mouvement des doigts étant rejoué par Android, le cadrage peut varier.

| Mode | Trames | En retard | Médiane | P95 | Plus haut PSS relevé |
|---|---:|---:|---:|---:|---:|
| [Référence](android/reference/) | Incomplet | — | — | — | — |
| [Vulkan](android/carte/) | 207 | 207 | 109 ms | 1000 ms | 212,1 Mio |

Le [journal Vulkan](android/carte/journal.txt) montre la réception des 77 454 092 octets du quartier puis la présentation directe de la [promenade](android/carte/promenade.png). Les calculs de relief, de déplacement et de survol sont confirmés. La première commande de promenade arrive à 19 h 32 min 26,796 s et la première texture à 19 h 32 min 37,501 s. Le délai de 10,7 s comprend le chargement à froid. Les 207 trames de la fenêtre ont dépassé leur échéance. La fluidité de l’application reste donc insuffisante sur cet émulateur.

Le parcours de référence a fermé la promenade avec le bouton « Carte ». Le premier essai s’est interrompu après le retour, le sélecteur attendu pour entrer en 3D étant absent. [La capture de diagnostic](android/reference/premier-retour.png) montre que la vue était encore en 3D. [Le second passage](android/reference/second-retour.png) a reproduit la même anomalie. Le [journal](android/reference/second-journal.txt) indique que la promenade a bien été fermée. Ces deux tentatives ne permettent pas de calculer les statistiques du parcours complet de référence. Les quatre séries de mesures sur des scènes fixes ont, elles, abouti.

Le PSS représente la part de mémoire attribuée au processus de l’application à cinq instants du parcours complet, hors processus séparés du navigateur. Les compteurs gfxinfo concernent la fenêtre Android et incluent les écrans de chargement. La référence active explicitement WebGL dans la WebView de l’émulateur. Les deux machines d’exécution sont différentes. Ces séries montrent les à-coups de l’émulation logicielle. La consommation réelle et la température sur smartphone restent à mesurer.

[Recréer le comparateur](../../../outils/comparateur_monplaisir.py) · [Vérifier le paquet et les mesures](../../../outils/verifier_monplaisir.py)

## Contrôles sur ordinateur

- [Itinéraires](calculs/diff.log). Les deux moteurs ont rendu 2 622 trajets identiques et 44 refus identiques. Le compteur signale 2 656 recherches natives. Le test exige le passage en C++ pour chacun des trajets trouvés. Les 1 480 projections GPS concordent. Les 435 recherches chronométrées sur les 29 communes ont pris 83,50 ms en médiane avec Kotlin et 46,39 ms en C++.
- [Annuaire](calculs/annuaire.log). Les 16 073 fiches et les 93 432 numéros ont été vérifiés, ainsi que 507 recherches et 48 touchers. Sur 390 recherches à chaud, la médiane CPU passe de 3,60 à 1,74 ms et le P95 de 22,25 à 29,80 ms. Les résultats d’ouverture varient avec la charge. Le premier essai avait désavantagé la version C++ avant le regroupement des lectures.
- [Plan hors ligne](calculs/tuiles.log). 77 tuiles des zooms 10 à 16, 155 380 objets et 1 739 330 sommets identiques. Les cinq passages de décodage de 25 tuiles prennent 456,39 ms en médiane en JVM et 174,54 ms en C++.
- [Irigo](calculs/irigo.log). Neuf trajets complets, 490 cas de décodage et deux flux réels. La simulation [des rames](calculs/tram.log) donne les mêmes positions et articulations sur 102 860 états et 402 relevés synthétiques. Le [chargement dans la page](calculs/tram-browser2.log) précède la première pose.
- [Crues](calculs/crues.log). 23 scénarios, 623 comparaisons d’exposition entre les favoris et les itinéraires et 97 courbes de hauteur identiques. Il s’agit d’un test de parité du calcul.
- [Toitures](calculs/toitures.log), [bâti](calculs/bati-final.log) et [emprises](calculs/emprises.log). 157 628 maillages IGN, 6 052 383 triangles et 165 383 empreintes. Les [grands maillages](calculs/bati-tranches.log) et les [grandes emprises](calculs/emprises-tranches.log) sont calculés par tranches de 57 344 fragments au maximum. Les 164 457 dessins de maillages, dont plusieurs échelles et des cas synthétiques, et les 165 383 emprises testées n’ont demandé aucun repli. La limite mémoire du module reste à 1 114 112 octets. Les contrôles portent sur les résultats des algorithmes, indépendamment de la précision géographique des données. Un profil de toiture trop grand a utilisé JavaScript.
- [Voirie](calculs/voirie-test.log). 322 cellules, 27 753 axes motorisés, 18 563 anneaux et 2 080 raccords. Le [rendu de Ronceray](calculs/voirie-carte.log) conserve les mêmes pixels. Les [libellés](calculs/labels.log) ont produit les mêmes placements sur 2 000 cas.
- [Lumière nocturne](calculs/eclairage.log). Le chemin logiciel de la promenade calcule les couleurs dans un tampon réutilisé de 128 Kio. Les 16 777 216 couleurs RVB et les huit images testées sont identiques, canal alpha compris. Sur l’hôte, la médiane du filtre sur une image de 720 × 450 passe de 7,35 à 2,85 ms, copies incluses. Le [contrôle de voirie](calculs/voirie-eclairage.log) a été rejoué après intégration du filtre.
- [Parcours Linux](calculs/atlas.json). Le parcours passe dans les 29 centres communaux. Les [quatre captures](linux/) concordent avec celles de l’alpha02 sur la même machine. Les [empreintes des PNG](calculs/identite.json) portent sur le survol, les deux déplacements et la visite à pied.

## Survol des communes

Un [second parcours](calculs/survols.json) a enregistré les [29 points de centrage](calculs/communes.json) en survol. Leurs coordonnées et les empreintes des captures sont conservées. Les points retenus par l’atlas peuvent se situer à l’écart du bourg. Le journal confirme que la projection des détails a également utilisé le moteur classique pendant le parcours. La sélection des moteurs de détail reste adaptative. Le traitement C++ des emprises et le calcul du relief ont des mécanismes distincts.

## Problèmes relevés pendant les essais

Un premier émulateur a signalé un blocage du lanceur Android. Une autre série, avec la compilation [1997538](https://github.com/CorbetQ/alm-maps/actions/runs/52363776307), a détecté une absence de réponse de l’application à la touche Retour en WebGL et un délai d’attente dépassé avant la première image de la promenade Vulkan. Le correctif sépare l’acquittement de la touche du traitement de la WebView, retarde la libération WebGL après la fermeture, limite les animations de fond pendant le chargement et journalise l’entrée et la sortie.

La [série suivante](https://github.com/CorbetQ/alm-maps/actions/runs/52365669575) a reproduit la non-réponse sur la touche physique Retour en mode WebGL. Sur deux essais de promenade avec Vulkan activé, une rue était visible, sans confirmation native du chargement des 77 454 092 octets. Ces essais ne sont pas comptés comme des succès. La nouvelle compilation identifie le mode de secours, journalise la progression, sépare les tampons utilisés pour les longues séries de textures et suspend l’animation du vent si le pilote WebGL est lent. Le parcours de contrôle utilise le bouton accessible « Carte » de la promenade. La touche Retour physique reste à revalider.

## Ce qui reste à convertir

Les bibliothèques Android C++ contiennent le moteur Vulkan, les fonctions de navigation et de guidage, une partie de la gestion des écrans, l’annuaire, le décodage MVT, les transferts GTFS, la lecture GTFS-RT et les calculs de crue. Les six modules WebAssembly exécutent du C++ dans la WebView. Des replis JavaScript existent notamment pour les géométries hors capacité et l’interpolation du modèle de surface auxiliaire.

Compose et Kotlin gèrent encore l’interface, les permissions et services Android, les accès réseau, le stockage, la synthèse vocale et les mises à jour. La WebView et JavaScript restent nécessaires à la préparation des scènes, à des parties du dessin du sol, aux objets urbains, au texte, à la synchronisation des animations et à la composition de la carte. Pour enlever ces dépendances il faut encore porter les couches restantes, l’interface accessible et les échanges avec le système, puis contrôler la parité visuelle et les fonctions existantes.

Les attributions de la carte restent celles de l’atlas ALM, des contributeurs OpenStreetMap et de l’IGN. Les bancs synthétiques et les essais sur émulateur ne constituent pas une validation terrain ni une mesure d’autonomie.
