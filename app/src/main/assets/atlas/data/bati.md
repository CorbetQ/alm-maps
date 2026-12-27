# Les bâtiments de l’agglomération angevine

## Provenance et périmètre

Les empreintes et les hauteurs proviennent de la [BD TOPO® de l’IGN](https://www.data.gouv.fr/datasets/bd-topo-r/), diffusée sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). La collecte a utilisé la couche `BDTOPO_V3:batiment` du service WFS 2.0 de la [Géoplateforme](https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities). Les réponses du service portent la date du 26 décembre 2026. C’est la date d’extraction. L’âge des observations varie selon les bâtiments.

Les 29 communes et leurs contours proviennent de l’[API Découpage administratif](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour,centre) pour la communauté urbaine Angers Loire Métropole, identifiant 244900015. Les contours servent à la sélection géographique. Ils ne constituent pas une délimitation foncière.

## Sélection et contrôles

La collecte a subdivisé l’emprise en 93 fenêtres finales et vérifié pour chacune l’égalité du nombre de résultats annoncés et reçus. Les 2 485 occurrences répétées en bord de fenêtre ont été dédoublonnées sur l’identifiant IGN `cleabs`. La sélection attribue un objet à la commune contenant son point représentatif intérieur. Ce choix conserve sa forme entière, y compris au droit d’une limite administrative.

Sur 165 512 objets retenus par le filtre spatial, 165 383 sont déclarés en service, dont 48 741 à Angers. Les objets en construction (73), en ruine (55) et en projet (1) sont exclus. Un objet IGN peut représenter un groupe de bâtiments contigus ou une partie d’un même édifice. Les 114 objets de nature « Château » ne décrivent donc pas nécessairement 114 châteaux distincts.

## Méthode de représentation

La [définition de la hauteur par l’IGN](https://bdtopoexplorer.ign.fr/batiment#attribute_501) mesure la différence verticale entre le point bas du sol et le point haut de la gouttière ou du bord de toit. Les flèches, faîtages, lucarnes, détails de façade et variations de toiture ne sont pas représentés par ce seul attribut. Les volumes projetés constituent une représentation simplifiée du bâti.

Le modèle conserve les 163 989 hauteurs positives de la source (99,16 %). Il remplace les 1 394 valeurs absentes, nulles ou non significatives (0,84 %) par la médiane des hauteurs positives des objets de même usage dans l’agglomération. Le champ `estim` permet d’identifier ces substitutions. Les médianes employées, en mètres, valent 2,8 pour une annexe, 3,1 pour un usage indifférencié, 3,9 pour l’agriculture, 4,6 pour le résidentiel, 5,1 pour les commerces et services, 5,9 pour l’industrie, 6,6 pour le sport et 9,2 pour le culte.

La précision planimétrique renseignée par l’IGN est le plus souvent de 3 m. Les valeurs d’altimétrie renseignées vont de 0,5 à 2,5 m. L’IGN ne fournit pas de précision altimétrique exploitable pour 1 357 objets. Il convient d’interpréter ces attributs comme des indications de qualité de la source et non comme des garanties de précision des dimensions affichées.

L’emprise en mètres carrés est l’aire du contour horizontal projeté en Lambert-93 (EPSG 2154), arrondie au mètre carré avant l’encodage des tuiles. Cette mesure indicative peut différer de l’emprise réglementaire et de l’aire exacte au sol, notamment pour certains contours issus de la photogrammétrie.

## Données pour le moteur cartographique

Chaque objet entier apparaît une seule fois dans la tuile de son centroïde. Les fichiers sont au format MVT v2, non compressés, organisés selon le schéma XYZ au zoom 14. La couche porte le nom `batiments`. L’origine des coordonnées est au nord-ouest de la tuile et l’axe vertical croît vers le sud. La grille de 8 192 unités par côté représente environ 20 cm au sol par unité à Angers. La quantification conserve les anneaux intérieurs décrivant les cours.

| Champ | Sens |
|---|---|
| h | Hauteur représentée en mètres |
| estim | 1 pour une médiane de substitution, 0 pour la valeur positive de l’IGN |
| u | Usage principal |
| n | Nature selon la nomenclature IGN |
| m2 | Aire du contour horizontal projeté en m² |
| p | Précision altimétrique en mètres si disponible |
| q | Précision planimétrique en mètres si disponible |
| a | Altitude minimale positive du sol en mètres si disponible |
| e | Nombre de niveaux si renseigné et positif, rez-de-chaussée inclus |

La collection constitue un instantané. Une actualisation périodique du WFS, une vérification par orthophotographie et un modèle de toiture calculé à partir du LiDAR HD amélioreraient la fidélité des volumes.

## Vérification de l’export

Le décodage de toutes les tuiles retrouve 165 383 identifiants distincts, 165 358 polygones et 25 multipolygones valides, avec 352 anneaux intérieurs. Les 290 fichiers PBF totalisent 9 334 144 octets. Le plus volumineux pèse 355 749 octets. Le centre de rattachement est arrondi sur la grille de la tuile. Le dépassement maximal des sommets mesuré par rapport aux limites atteint 1 059 unités sur 8 192. Le moteur doit donc prévoir une marge latérale d’au moins 13 % d’une tuile, augmentée de la marge de projection des façades.

## Actualisation technique

Pour refaire l’extraction à partir du même périmètre, décompresser le dossier de scripts dans un répertoire vide, installer les dépendances dans un environnement virtuel de Python 3.12 puis exécuter les commandes suivantes depuis ce répertoire.

```bash
python3 -m pip install -r requirements.txt
python3 collect.py
python3 whole.py
python3 verify.py
```

Le répertoire `wfs` met les réponses en cache. Pour un autre millésime, travailler dans un nouveau répertoire vide avec les mêmes scripts et un fichier `communes.json` actualisé via l’API officielle. Relire les décomptes de `whole-stats.json` avant tout remplacement des tuiles. Une nouvelle extraction d’un service vivant peut produire des données différentes.
