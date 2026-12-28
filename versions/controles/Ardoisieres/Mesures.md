# Contrôle du rendu après un changement de vue

Le [test](../../../tests/fluidite.py) déplace la caméra, tourne et zoome dans trois secteurs, le centre d’Angers, les quais et le giratoire Jean-Moulin. Il vérifie le retour exact à l’image initiale ainsi que la réutilisation des données de voirie et du fond. Les huit passages se terminent sans erreur. Au retour, les 48 comparaisons retrouvent exactement les pixels du cadrage initial de leur version. Le geste ne redemande ni sélection locale des rues ni dessin complet du sol.

## Temps de dessin sur la machine de contrôle

| Situation | 2.7.0 médiane | 2.7.0 p95 | 2.8.0 médiane | 2.8.0 p95 |
| --- | ---: | ---: | ---: | ---: |
| 2D · Pendant le geste | 14,00 ms | 28,10 ms | 9,20 ms | 24,60 ms |
| 2D · Caméra fixe | 2,70 ms | 9,10 ms | 1,50 ms | 6,90 ms |
| 3D · Pendant le geste | 14,90 ms | 27,70 ms | 10,80 ms | 25,80 ms |
| 3D · Caméra fixe | 3,60 ms | 11,10 ms | 2,05 ms | 9,40 ms |

Le 95ᵉ percentile indique un temps de dessin respecté par au moins 95 % des observations de l’échantillon. Le calcul porte sur 288 dessins en mouvement ou 144 à l’arrêt pour chaque version et chaque vue. Les observations sont regroupées sur les trois lieux et les quatre passages de chaque version. Les rangs sont calculés sans interpolation.

Le banc utilise Chromium 156 en mode sans écran, avec un écran mobile émulé et une heure fixe. Le chronomètre inclut le dessin et la consultation d’un pixel du canevas. Il exclut le changement initial de secteur et le premier chargement. Les [mesures brutes](mesures) fournissent aussi les délais de démarrage et de stabilisation. La machine partagée et son mode de rendu logiciel entraînent une forte dispersion des temps. Ces observations ne permettent pas d’annoncer un gain universel de fluidité sur téléphone.

## Reproduire les passages

Utiliser le jeu de données de la 2.8.0 pour les deux versions. Passer le répertoire des scripts de la 2.7.0 en paramètre pour le témoin. Exécuter un seul navigateur à la fois, dans cet ordre de fichiers de sortie, en adaptant les noms successivement.

```sh
python3 tests/fluidite.py 28a.json
python3 tests/fluidite.py 27a.json --scripts /chemin/2.7.0/app/src/main/assets/atlas
```

Ordre complet des passages • 28a, 27a, 27b, 28b, 27c, 28c, 28d, 27d. Chaque fichier indique sa version de Chromium.
