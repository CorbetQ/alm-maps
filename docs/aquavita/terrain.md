# Relief du territoire

Le modèle numérique de terrain (MNT) de l’IGN décrit la surface du sol. Il sert à positionner les chemins, les chaussées et les assises des bâtiments. Les toits suivent une source distincte, le modèle numérique de surface. Une altitude du MNT au droit d’un pont peut décrire la rive ou l’eau en dessous du tablier.

## Trois résolutions

| Grille | Pas antérieur | Nouveau pas | Dimensions en nœuds | Dalles | Altitudes codées |
|---|---:|---:|---:|---:|---:|
| Métropole | 25 m | 5 m | 8 041 × 7 001 | 224 | 56 295 041 |
| Angers et environs | 5 m | 2 m | 4 426 × 5 166 | 99 | 22 864 716 |
| Centre | 2 m | 1 m | 3 001 × 3 201 | 42 | 9 606 201 |

Les **88 765 958 nœuds** incluent les trois niveaux de détail qui se chevauchent. Le pas est une distance d’échantillonnage, indépendante de la précision verticale de la source. Une maille de 1 m ne garantit pas la restitution de chaque bordure, escalier ou ressaut.

Les rasters GeoTIFF de l’IGN sont assemblés en Lambert-93. Les valeurs non finies, supérieures à 200 m ou inférieures au seuil local (10 m sur la métropole, 14 m sur les grilles urbaines) et leur voisinage immédiat sont comblés par interpolation GDAL. Une faible part des données, en particulier sur l’eau, représente donc une estimation. Un filtre gaussien limite l’effet d’escalier avant l’échantillonnage bilinéaire dans le repère local de la carte. Les hauteurs des dalles sont codées au décimètre, par différences de lignes successives sur 16 bits signés, puis compressées avec gzip.

## Contrôle des raccords

Chaque dalle couvre au plus 512 intervalles par direction et partage une rangée ou une colonne avec sa voisine. Le test relit tous les octets décompressés et vérifie les dimensions et les altitudes. Il compare les lignes et colonnes communes nœud par nœud. Un écart interne, même de 10 cm, déclenche une erreur.

Entre les niveaux, la grille fine rejoint sa grille parente sur une bande de deux pas de cette dernière, soit 10 m autour d’Angers et 4 m autour du centre. Le contrôle vérifie les quatre côtés des grilles fines par interpolation bilinéaire de la grille parente. Il accepte au plus 5 cm de différence aux nœuds, ce qui correspond à l’arrondi au décimètre. Les tests au mètre incluent aussi les points intermédiaires du raccord 5 m / 2 m.

| Vérification des dalles livrées | Résultat |
|---|---:|
| Échantillons dupliqués comparés entre dalles | 329 757 |
| Désaccords entre dalles de même résolution | 0 |
| Plus grand écart brut aux nœuds de la grille Angers | 4 cm |
| Plus grand écart brut aux nœuds du centre | 5 cm |
| Plus grand écart brut à pas de 1 m, toutes limites confondues | 45 cm |
| Plus grand écart au raccord après interpolation dans le lecteur | 0 cm |

Les intervalles de 5 m ne sont pas un multiple entier des intervalles de 2 m. Même arrondis correctement aux nœuds, les profils interpolés pouvaient donc différer jusqu’à 45 cm entre deux nœuds en bord de grille. Le lecteur rejoint progressivement l’interpolation parente dans une bande périphérique de 2 m. Le contrôle JavaScript relit les dalles avec le moteur de l’application et teste les 50 768 positions des quatre côtés des deux grilles fines, à pas de 1 m, coins compris dans chaque côté. Le résultat suppose les deux résolutions chargées. À très petite échelle ou en cours de chargement, l’application peut afficher une grille moins détaillée.

Les 365 fichiers compressés représentent 26 030 898 octets. Les altitudes stockées vont de 10,0 à 105,1 m pour la métropole, de 14,8 à 72,3 m pour Angers et de 14,7 à 56,1 m au centre. Sur 97 149 723 cellules de source, l’assemblage a interpolé 164 607 cellules, marges de voisinage incluses, soit 0,17 %.

## Reproduire

Depuis la racine du dépôt, exécuter `python tests/terrain.py` avec NumPy pour vérifier les fichiers de l’application, puis `node tests/raccords-terrain.mjs` avec Node 22 ou plus récent pour vérifier leur raccord dans le lecteur. Pour reconstituer les grilles dans un répertoire temporaire, il faut aussi GDAL avec ses modules Python, SciPy, pyproj, Requests et curl.

```bash
travail=$(mktemp -d)
python outils/aquavita/terrain/fetch.py "$travail"
python outils/aquavita/terrain/assembler.py "$travail" "$travail/out"
python tests/terrain.py "$travail/out"
node tests/raccords-terrain.mjs "$travail/out"
```

Le [registre des 41 rasters](terrain.json), créé sous le nom `sources.json` dans le répertoire de travail, rassemble les statistiques des rasters, les requêtes et les empreintes des fichiers reçus. Une nouvelle interrogation du service peut donner un millésime différent.

Données © IGN, [MNT LiDAR HD](https://geoservices.ign.fr/lidarhd), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Service WMS de la Géoplateforme, couche `IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`.
