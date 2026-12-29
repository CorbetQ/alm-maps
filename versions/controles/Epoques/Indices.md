# Chercher le bâti sur les vues aériennes

Les photographies de l’IGN apportent une information que l’âge du voisinage ne donne pas. Une ferme ancienne peut côtoyer un lotissement qui n’existait pas encore à la date choisie. Ce traitement réduit le nombre de bâtiments visiblement trop récents dans le mode historique.

## Ce qui a changé

Le [recensement des 29 communes](Couverture.csv) retient 165 383 empreintes issues des tuiles vectorielles. Parmi elles, 93 752 bénéficient d’une année de référence. Les dates connues ont priorité. Pour les autres, la carte commence par vérifier l’urbanisation dans un rayon de 90 m. Elle applique ensuite un indice d’absence issu des fonds historiques. **1 093 bâtiments sans date** sont exclus pour une ou plusieurs des visites. Les effectifs changent dans 28 communes. Les bâtiments contemporains restent disponibles en vue récente.

| Visite | Bâtiments de contexte retirés du décompte antérieur | Contexte avant les corrections 4.0.0 |
| --- | ---: | ---: |
| 1900 | 134 | 25 946 |
| 1950 | 356 | 31 777 |
| 1965 | 270 | 36 506 |
| 1980 | 466 | 46 583 |
| 2000 | 305 | 56 847 |
| 2010 | 86 | 60 368 |

Le [décompte actualisé](Couverture.csv) intègre les sept dates et les corrections des bourgs et des gares. Les valeurs du tableau isolent l’effet de la campagne photographique initiale. Un même bâtiment peut être absent à plusieurs dates. Ce décompte précède les remplacements par des maquettes et le choix du niveau de détail.

## Ce que les photographies permettent de conclure

Le traitement lit 981 tuiles au niveau 15 pour chacun des six fonds, soit **4 905 tuiles photographiques** et **981 tuiles de carte d’état-major**. Les images couvrent les tuiles contenant les centres des empreintes. Elles ne couvrent pas chaque mètre carré de la métropole. Le sol est échantillonné tous les 3,23 m environ. Les dates de vol s’écartent parfois sensiblement des dates de visite. Consulter [la chronologie de l’IGN](IGN.md), en particulier pour 1965 et 1980.

Dans chaque série photographique, les mesures portent sur le contraste, les variations directionnelles et la végétation dans des fenêtres de 5, 9 et 13 pixels. Cinq classifieurs à arbres renforcés sont ajustés hors ligne sur les empreintes datées, en excluant les périodes ambiguës. Les tuiles de contrôle ne servent pas à l’apprentissage. Le [tableau de validation](Validation.csv) compte, sur 67 441 observations de contrôle réparties entre les cinq séries, 8 258 indices de retrait. Sur ce sous-ensemble, 8 048 correspondent à une date de référence postérieure et 210 à une date ancienne. Ce dernier chiffre montre le risque d’écarter à tort une construction. Ces résultats sur les bâtiments datés ne mesurent pas la précision parmi les 1 093 bâtiments sans date.

La carte retient un signal uniquement si le score atteint 0,971 et si les petites fenêtres montrent un faible contraste. Les grands bâtiments, les fenêtres en bord de tuile et les zones transparentes sont écartés. Dès qu’une présence devient plausible, le volume cesse d’être exclu aux dates ultérieures. Un indice isolé sur la toute dernière date ne suffit pas. Pour 1900, le vol de 1949 sert de référence indirecte et la carte d’état-major peut annuler le retrait. Une démolition ou un bombardement entre 1900 et 1949 peut néanmoins conduire à une erreur.

Le fichier `indices-temps.bin` pèse 4 372 octets. L’application consulte cet index local sans modèle statistique embarqué. Elle ne modifie aucune date de construction.

## Reproduire

Utiliser Node.js, Python avec Pillow, NumPy et scikit-learn, un répertoire de travail vide et une connexion à la Géoplateforme. Les images d’étude restent hors du dépôt.

```sh
mkdir collecte
node outils/chrono/empreintes.mjs > collecte/empreintes.csv
python3 outils/chrono/vues.py collecte
python3 outils/chrono/indices.py collecte
node tests/indices_temps.mjs
node tests/inventaire_historique.mjs > collecte/Couverture.csv
```
