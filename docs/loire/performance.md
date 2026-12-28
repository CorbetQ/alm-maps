# Fluidité de la carte

Le coût dominant dépend de la vue. En 2D, chaque mouvement relançait la sélection des rues et le dessin du sol. En relief, une nouvelle demande à caméra fixe retraversait les données des chaussées, y compris quand le calcul de la perspective était déjà terminé.

## Mesure comparative

Trois cadrages de la carte, une fenêtre mobile de 390 × 625 pixels CSS et une densité de 1,7 dans Chromium 156 sous Linux. Pour chaque cadrage, le test mesure 12 dessins fixes et 24 images de déplacement, rotation et zoom combinés par mode. Les temps incluent une lecture d’un pixel pour attendre le dessin du canevas. Le témoin utilise les méthodes de dessin et de placement des libellés de la version `ed209b2`, avec les mêmes données chargées et la même caméra que le moteur optimisé. Les nouvelles couches hydrographiques sont exclues de ce comparatif.

| Scénario | Images par moteur | Médiane avant | Médiane après | 95e centile avant | 95e centile après |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2D fixe | 36 | 4,85 ms | 1,20 ms | 20,1 ms | 15,8 ms |
| Geste 2D | 72 | 57,10 ms | 17,35 ms | 263,3 ms | 55,1 ms |
| 3D fixe | 36 | 31,00 ms | 1,70 ms | 74,9 ms | 10,0 ms |
| Geste 3D | 72 | 13,85 ms | 6,40 ms | 32,1 ms | 36,6 ms |

Les appels à la sélection des tuiles passent de 300 à 6 sur l’ensemble de la séquence, retour au cadrage initial inclus. Les sélections détaillées des rues passent de 114 à 0 pendant cette séquence à données déjà chargées. Le retour à la caméra initiale redonne exactement les mêmes pixels pour les six vues du fond, libellés compris. Les six empreintes SHA-256 concordent également avec une exécution indépendante du moteur témoin. Les couches mobiles et l’interface Android ne font pas partie de cette comparaison de pixels.

**Les saccades restent possibles.** Sur cette exécution, le geste 3D au centre a pris 21,85 ms en médiane contre 12,40 ms auparavant. Les deux autres cadrages ont progressé. Le 95e centile global de ce geste augmente aussi. La charge du serveur partagé a varié et les dessins ont été exécutés en série. Les chiffres caractérisent le coût du dessin avec des données en mémoire. Il reste à mesurer sur téléphone la cadence de présentation réelle, le chargement à froid et les ralentissements pendant une longue navigation.

Une autre passe avec les couches intégrées, y compris les fonds des cours d’eau, confirme la stabilité des six vues au retour du geste. Aucun calcul de chaussée n’a été relancé pendant ces séquences. Le premier relief complet a demandé 23,3 s dans ce navigateur de test avec le serveur HTTP local. Le démarrage et le changement de secteur restent donc à examiner sur Android. Cette passe ne simule ni réception Vigicrues ni crue réelle.

[Mesures brutes par image et par cadrage](mesures-rendu.json)

## Changements

- Pendant un mouvement, la carte reprojette le dernier plan ou relief. Un fond simplifié orienté au nord, de 900 × 900 pixels maximum, couvre les bords découverts. Les petits déplacements et rotations réutilisent ce fond. Le relâchement du dernier doigt déclenche le calcul détaillé. Une pause au milieu d’un pincement ne relance plus ce calcul.
- À caméra fixe, la carte garde le placement des libellés tant que les rectangles réservés aux épingles et aux terminus restent identiques. Les couches mobiles continuent de se mettre à jour. Une variation des niveaux d’eau, du relief, des tuiles, de la caméra ou des couches invalide le fond.
- Pendant la projection 3D par le worker, la carte peut montrer la zone centrale du sol déjà calculée. Sur les surfaces de 1,4 million de pixels maximum, une seconde demande identique conserve une copie du fond 3D à la résolution de l’écran, avant les textes. Cela évite de répéter le filtrage haute qualité et coûte au plus 5,6 Mo de pixels bruts.
- En suivi, une rame qui traverse le cadre ne déclenche pas de dézoom. Quand un calcul 3D est encore en cours, la tolérance de recentrage horizontal passe de 12,5 % à 20 % de la largeur de l’écran, et la tolérance verticale de 12 % à 15 % de sa hauteur. À 390 pixels de large, 3,9 pixels par mètre et 50 km/h sur un axe horizontal, le temps théorique pour atteindre le seuil passe de 0,90 à 1,44 seconde. Ce calcul illustre la fréquence des changements de caméra en simulation. La cadence des relevés Irigo reste inchangée. Au retour du worker, seule la dernière cible demandée doit être préparée.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node 24, Python, Playwright et Chromium installés. Les contrôles de gestes vérifient aussi la pause pendant le pincement, l’annulation, le recentrage et l’invalidation hydrographique.

```sh
node tests/fluidite.mjs
python tests/fluidite.py /tmp/rendu-integre.json
```

Pour isoler les modifications du moteur, la mesure publiée a utilisé les modules JavaScript de premier niveau du témoin avec uniquement les modifications de performance de `atlas.js` et `paysage.js`. Pour comparer le moteur du dépôt actuel et celui du témoin avec toutes les couches actuelles actives, utiliser les commandes suivantes. Le test écrit le détail en millisecondes et les compteurs d’appels. L’option `--scripts` permet de substituer un dossier de modules JavaScript pour isoler un autre état du moteur.

```sh
git show ed209b2:app/src/main/assets/atlas/atlas.js > /tmp/atlas-temoin.js
python tests/fluidite.py /tmp/rendu-compare.json --temoin /tmp/atlas-temoin.js
```
