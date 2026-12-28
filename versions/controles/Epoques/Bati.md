# Le bâti dans Voyage dans le temps

> Ce document décrit le référentiel utilisé pour estimer les âges. Les bâtiments affichés viennent de l’atlas 3D. Voir [le rapprochement des empreintes](Appariement.md) et [le décompte par commune](README.md#couverture).

Les volumes indiquent quels bâtiments encore debout aujourd’hui remontent vraisemblablement à l’époque choisie. Leurs contours et hauteurs proviennent d’observations contemporaines. Un édifice démoli peut donc rester visible sur un plan ancien sans avoir de volume, et une aile récente peut partager la date du groupe auquel elle appartient. La couche ne permet pas de mesurer la densité totale du bâti à une date passée.

## Données et traitement

- [BDNB Open, CSTB](https://www.data.gouv.fr/datasets/base-de-donnees-nationale-des-batiments/), [millésime 2026-02.b](https://bdnb.io/archives_data/bdnb_millesime_2026_02_b/) en CSV, département de Maine-et-Loire, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Le [dictionnaire de données](https://open-data.s3.fr-par.scw.cloud/bdnb_millesime_2026-02-b/millesime_2026-02-b_doc/documentation.xlsx) distingue les groupes des constructions physiques. Le fichier livré contient uniquement les contours, les hauteurs et les dates retenues.
- La table `batiment_construction` fournit les enveloppes issues de la BD TOPO IGN, ajustées par le CSTB. La sélection porte sur les 29 codes INSEE de [l’atlas](../../../app/src/main/assets/atlas/data/territoire.json). Sur 151 660 constructions, 607 géométries fictives ont été écartées. Les 151 053 constructions conservées appartiennent à 113 299 groupes. Parmi elles, 4 205 hauteurs fictives et 214 hauteurs absentes ou hors de la plage de 1 à 120 m sont marquées inconnues. Les autres sont exprimées au décimètre, sans inventer des étages.
- Par jointure sur `batiment_groupe_id`, les Fichiers fonciers de la DGFiP retraités par le Cerema donnent une année pour 79 794 groupes. Les années anciennes sont souvent arrondies. Une réhabilitation importante peut aussi modifier la date fiscale. Voir la [notice du Cerema sur les années d’achèvement](https://doc-datafoncier.cerema.fr/doc/ff/pb0010_local/jannath). La date est utilisée comme indice d’ancienneté du groupe entier.
- Pour 1 134 autres groupes, les données ouvertes du répertoire des logements locatifs des bailleurs sociaux, du registre des copropriétés, des diagnostics de performance énergétique et des audits de l’ADEME permettent de retenir une période. Les diagnostics sont utilisés par tranches, sans transformer une année indicative en année certaine. Lorsque plusieurs indices sont disponibles, les bornes les plus éloignées sont conservées. Sans borne de début connue, les seules fins retenues sont 1947 et 1948. Une tranche ouverte vers le présent est plafonnée au millésime de la source. Une proposition incohérente est écartée.
- À la date choisie, un volume est éligible si sa borne de fin est connue et antérieure ou égale à cette date. Ainsi, pour un bâtiment daté de 1948 à 1974, l’affichage est différé jusqu’à 1974. Les groupes non datés ne sont montrés que dans la vue récente.

## Polygones par commune

Chaque construction peut avoir plusieurs contours extérieurs. La vue récente comprend également les constructions sans datation. Les colonnes historiques sont cumulatives et concernent uniquement les formes actuelles.

| Commune | 1900 | 1950 | 1965 | 1980 | 2000 | 2010 | Sans date | Actuel |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Angers | 7523 | 12540 | 17065 | 21233 | 27725 | 29393 | 11829 | 44069 |
| Avrillé | 195 | 380 | 801 | 2513 | 3900 | 4329 | 1939 | 7034 |
| Beaucouzé | 139 | 161 | 198 | 560 | 1710 | 2090 | 1059 | 3751 |
| Béhuard | 77 | 91 | 97 | 103 | 112 | 117 | 84 | 203 |
| Bouchemaine | 371 | 448 | 496 | 1588 | 2394 | 2709 | 1370 | 4482 |
| Briollay | 254 | 436 | 512 | 921 | 1103 | 1289 | 1118 | 2655 |
| Cantenay-Épinard | 217 | 247 | 267 | 472 | 754 | 907 | 716 | 1856 |
| Écouflant | 222 | 289 | 327 | 1061 | 1557 | 1808 | 1479 | 3806 |
| Écuillé | 143 | 152 | 152 | 189 | 238 | 292 | 383 | 738 |
| Feneu | 379 | 421 | 441 | 601 | 803 | 960 | 991 | 2063 |
| Longuenée-en-Anjou | 587 | 643 | 686 | 1211 | 1987 | 2525 | 2046 | 5125 |
| Montreuil-Juigné | 152 | 295 | 551 | 1302 | 2236 | 2520 | 1188 | 4231 |
| Mûrs-Erigné | 550 | 662 | 846 | 1311 | 1991 | 2211 | 1686 | 4386 |
| Le Plessis-Grammoire | 262 | 313 | 323 | 550 | 877 | 997 | 1001 | 2277 |
| Les Ponts-de-Cé | 994 | 1358 | 1788 | 2915 | 4038 | 4609 | 2421 | 7635 |
| Saint-Barthélemy-d'Anjou | 204 | 356 | 681 | 1890 | 2788 | 3053 | 2011 | 5810 |
| Saint-Clément-de-la-Place | 347 | 380 | 383 | 508 | 687 | 901 | 931 | 2008 |
| Sainte-Gemmes-sur-Loire | 371 | 484 | 759 | 1177 | 1483 | 1710 | 1427 | 3398 |
| Saint-Lambert-la-Potherie | 90 | 101 | 106 | 518 | 814 | 1026 | 590 | 1978 |
| Saint-Léger-de-Linières | 231 | 257 | 269 | 494 | 1079 | 1341 | 1080 | 2919 |
| Saint-Martin-du-Fouilloux | 197 | 210 | 220 | 406 | 619 | 757 | 663 | 1611 |
| Loire-Authion | 2663 | 3011 | 3124 | 4225 | 5734 | 6735 | 6761 | 14683 |
| Verrières-en-Anjou | 482 | 531 | 574 | 1144 | 2358 | 2779 | 2473 | 6093 |
| Sarrigné | 71 | 76 | 76 | 167 | 280 | 328 | 292 | 725 |
| Savennières | 400 | 458 | 465 | 562 | 669 | 772 | 763 | 1602 |
| Soulaines-sur-Aubance | 205 | 218 | 221 | 322 | 516 | 560 | 579 | 1267 |
| Soulaire-et-Bourg | 279 | 302 | 308 | 446 | 548 | 633 | 773 | 1503 |
| Trélazé | 838 | 1500 | 2017 | 2552 | 3363 | 4132 | 2591 | 8050 |
| Rives-du-Loir-en-Anjou | 697 | 814 | 870 | 1492 | 2000 | 2490 | 2443 | 5212 |
| Total | 19140 | 27134 | 34623 | 52433 | 74363 | 83973 | 52687 | 151170 |

## Contrôle et régénération

Le générateur lit l’archive officielle sans extraire les autres tables sur le disque. Il contrôle son [empreinte publiée par le CSTB](https://open-data.s3.fr-par.scw.cloud/bdnb_millesime_2026-02-b/millesime_2026-02-b_dep49/open_data_millesime_2026-02-b_dep49_csv_metadata.yml), convertit le Lambert-93 en WGS84 avec pyproj, réduit la précision avec GEOS pour préserver la validité des anneaux, puis vérifie la correspondance des constructions, les bornes et les aires. Les valeurs d’année acceptées vont de 1100 à 2026. La hauteur zéro signifie que l’information est inconnue.

Depuis la racine du dépôt avec Python 3.12, la vérification simple ne demande aucune dépendance.

```bash
python3 outils/chrono/bati.py
```

Pour reconstruire la couche avec les versions utilisées pour ce contrôle, installer les dépendances dans un environnement virtuel et exécuter les commandes suivantes.

```bash
python3 -m pip install numpy==2.5.5 pyproj==3.8.0 shapely==2.2.0
mkdir -p verification
curl -fLSs 'https://open-data.s3.fr-par.scw.cloud/bdnb_millesime_2026-02-b/millesime_2026-02-b_dep49/open_data_millesime_2026-02-b_dep49_csv.zip' -o verification/bdnb-49.zip
python3 outils/chrono/bati.py verification/bdnb-49.zip --sortie verification/chrono.bin
cmp app/src/main/assets/chrono/bati.bin verification/chrono.bin
```

Le format binaire `ALM1` commence par ces quatre caractères ASCII, suivis du nombre de polygones sur 32 bits. Tous les entiers sont en petit-boutiste. Chaque polygone commence par quatre entiers non signés sur 16 bits indiquant le début, la fin, la hauteur en décimètres et le nombre d’anneaux. Un anneau encode son nombre de sommets non signé sur 16 bits puis les couples longitude et latitude en dix-millionièmes de degré sur 32 bits signés. Le premier anneau correspond au contour extérieur, les suivants aux vides. Le premier sommet n’est pas répété à la fin.

Le contrôle de lecture du fichier livré donne les résultats suivants.

```text
151170 polygones, 355 trous, 1172825 sommets, 10895018 octets
{'sans hauteur': 4419, 'sans date': 52687, 'intervalle': 2360, 'hauteur max dm': 525, 'anneaux max': 15, 'sommets max': 206}
{1900: 19140, 1950: 27134, 1965: 34623, 1980: 52433, 2000: 74363, 2010: 83973}
e955e09cda0e9f24e6ac5abf42999dc1aa7015a2183c1586dc6028440a3c3add
```
