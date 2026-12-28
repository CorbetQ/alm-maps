# Comment sélectionner les bâtiments de l’atlas 3D

Un bâtiment daté garde son modèle, ses textures et son identifiant de l’atlas. Le même identifiant sert en survol et en promenade. La date de sélection indique à partir de quelle année son existence est documentée. Elle ne date ni chaque aile ni les détails de sa façade.

## Des empreintes aux volumes

Le script [appariement.py](../../../outils/chrono/appariement.py) lit les 165 383 volumes des tuiles de l’atlas et 26 compléments OpenStreetMap des variantes Blender. Il utilise le même décodeur MVT et le même repère que le moteur de rendu.

Il rapproche ces empreintes des 151 170 polygones du [référentiel de datation BDNB](Bati.md). Une boîte englobante présélectionne les candidats. L'intersection géométrique tient compte des cours intérieures et des découpages différents entre les deux bases. Pour attribuer une date à un volume, il faut que les parties datées recouvrent ensemble au moins 70 % de sa surface. Une intersection inférieure à 3 % du volume est écartée pour limiter les effets de bord. Pour les volumes composites, le filtre retient la plus tardive des bornes hautes utiles. Les seuils de 3 % et 70 % sont des choix de traitement, sans valeur de précision historique.

## Édifices remarquables

Le script détaille 97 volumes pour lesquels une source plus spécifique complète ou remplace la datation automatique. Les identifiants sont propres à cette édition des tuiles.

- Les 58 références du [ministère de la Culture, POP Mérimée](https://www.data.gouv.fr/datasets/immeubles-proteges-au-titre-des-monuments-historiques-2) permettent de retrouver les notices sur [POP](https://pop.culture.gouv.fr/), par exemple [le logis Barrault](https://pop.culture.gouv.fr/notice/merimee/PA00108909). L’extrait public consulté le 28 décembre 2026 est sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Lorsqu’une notice ne fournit qu’un siècle, le filtre retient sa borne haute. Une protection peut également servir de preuve d’existence.
- Le [plan de 1899 et les Archives municipales](Archives.md) permettent d’identifier plusieurs volumes du centre. Le plan atteste par exemple la présence de l’ancien hôtel de ville. L’Almanach donne le 3 avril 1980 comme date d’ouverture de la nouvelle partie. Les [orthophotographies IGN](IGN.md) permettent de distinguer les deux emprises au fil du temps.
- Les notices de lieux de l’atlas complètent la datation des châteaux de Pignerolle et du Plessis-Bourré. Les variantes issues d’OpenStreetMap conservent l’attribution de l’atlas, © les contributeurs [OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright).

L’indice ne permet pas de retrouver à lui seul des édifices démolis. Les [restitutions documentées séparément](Archives.md) peuvent remplacer les modèles actuels sur les emprises concernées.

## Contrôle de l’index

| Époque | Volumes datés admissibles avant filtrage des emprises disparues |
| --- | ---: |
| 1900 | 18 246 |
| 1950 | 25 972 |
| 1965 | 33 218 |
| 1980 | 50 606 |
| 2000 | 71 962 |
| 2010 | 81 202 |

Au total, 93 756 volumes sur 165 409 ont une date, y compris les constructions récentes. Les 71 653 autres renvoient zéro. Le moteur peut les présenter comme contexte si la maille locale présente une occupation compatible avec l’époque. Ce contexte ne prouve pas l’existence de chaque construction. Les totaux ci-dessus l’excluent.

Pour reproduire le calcul depuis la racine du dépôt avec les données livrées, utiliser Node.js 22.12 ou ultérieur, Python 3.11, NumPy et Shapely 2.1.

```sh
python3 outils/chrono/appariement.py
node tests/millesimes.mjs
```

Le fichier MIL1 de 562 544 octets contient un en-tête de huit octets, les identifiants triés sur 32 bits et les bornes sur 16 bits en petit-boutiste. Les deux vues partagent cet index. Le test lit toutes les entrées, vérifie les totaux, les absences de données, les tentatives de réouverture après erreur et des monuments témoins.
