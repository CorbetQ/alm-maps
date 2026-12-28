# Grand-Maine 2.5.0 · Lecture aérienne des carrefours

**27 738 nœuds analysés par programme.** La mesure porte sur les couleurs et les contrastes autour de chaque point du réseau motorisé. Elle aide à choisir une vue pour une inspection visuelle. Elle ne permet pas de confirmer le nombre de files, le type d’une peinture, la priorité, la qualité d’un raccord ou le niveau de la voie. Un véhicule, un arbre, un toit ou une ombre peuvent cacher la chaussée.

## Bilan des mesures

L’examen couvre les **27 738 disques à 1 m**. Il a mobilisé 203 des 217 dalles et 3 137 293 échantillons de pixels. Pour 332 nœuds, le disque traverse une limite de dalle.

Les images **à 15 cm** contiennent 14 615 centres dans les 29 communes. Sur les 998 images du registre, 866 ont été retenues pour au moins un centre. Le programme y a analysé 72 808 282 échantillons de pixels. Le disque HD est complet pour 14 008 nœuds et partiel pour 607. Pour 6 656 nœuds, on dispose à la fois du disque HD complet et d’une caméra Panoramax à 20 m ou moins.

Les seuils proposés signalent **290 cœurs verts et 34 cœurs sombres**. Ils désignent des sites où le sol peut être difficile à interpréter. Par ailleurs, 23 nœuds impliquent un ouvrage qui appelle un contrôle du niveau. Ces indicateurs peuvent se cumuler.

Pour retrouver un cas concret, filtrer le nœud 194 de la D 963 à Saint-Lambert-la-Potherie. Son disque de 6 m comprend 113 pixels à 1 m, puis 5 025 dans la fiche HD m051. Le test de contraste y retient 10,1 % des pixels. Pour revoir le site, consulter la fiche m051 dans le registre IGN et la ligne 194 de l’index Panoramax.

| Commune | Nœuds | Centres HD | Disques HD complets | Cœurs sombres | Cœurs verts |
|---|---:|---:|---:|---:|---:|
| Angers | 7879 | 5431 | 5179 | 8 | 73 |
| Avrillé | 1471 | 946 | 912 | 0 | 9 |
| Beaucouzé | 1630 | 903 | 849 | 0 | 15 |
| Béhuard | 50 | 25 | 25 | 0 | 2 |
| Bouchemaine | 862 | 351 | 339 | 0 | 13 |
| Briollay | 385 | 123 | 119 | 0 | 3 |
| Cantenay-Épinard | 290 | 125 | 122 | 0 | 0 |
| Écouflant | 690 | 343 | 329 | 0 | 3 |
| Écuillé | 194 | 58 | 54 | 0 | 5 |
| Feneu | 255 | 75 | 75 | 4 | 3 |
| Le Plessis-Grammoire | 307 | 128 | 124 | 1 | 5 |
| Les Ponts-de-Cé | 1196 | 763 | 740 | 4 | 7 |
| Loire-Authion | 2374 | 648 | 625 | 9 | 76 |
| Longuenée-en-Anjou | 800 | 275 | 264 | 0 | 4 |
| Montreuil-Juigné | 825 | 418 | 404 | 0 | 5 |
| Mûrs-Erigné | 642 | 347 | 332 | 1 | 3 |
| Rives-du-Loir-en-Anjou | 873 | 178 | 166 | 0 | 16 |
| Saint-Barthélemy-d'Anjou | 1577 | 965 | 930 | 2 | 11 |
| Saint-Clément-de-la-Place | 224 | 80 | 79 | 0 | 2 |
| Saint-Lambert-la-Potherie | 333 | 140 | 135 | 0 | 2 |
| Saint-Léger-de-Linières | 665 | 338 | 327 | 0 | 5 |
| Saint-Martin-du-Fouilloux | 213 | 80 | 78 | 0 | 0 |
| Sainte-Gemmes-sur-Loire | 609 | 292 | 283 | 0 | 4 |
| Sarrigné | 55 | 31 | 30 | 0 | 0 |
| Savennières | 217 | 54 | 53 | 0 | 6 |
| Soulaines-sur-Aubance | 130 | 43 | 43 | 0 | 0 |
| Soulaire-et-Bourg | 446 | 125 | 117 | 0 | 3 |
| Trélazé | 1175 | 743 | 709 | 2 | 8 |
| Verrières-en-Anjou | 1359 | 585 | 564 | 3 | 7 |
| limite | 12 | 2 | 2 | 0 | 0 |
| **Total** | **27 738** | **14 615** | **14 008** | **34** | **290** |

## Exploiter le CSV

Décompresser l’éventuelle archive, puis ouvrir `carrefours-ign.csv` en UTF-8. Le séparateur est le point-virgule et le séparateur décimal est le point. Une cellule vide correspond à une mesure indisponible. Un zéro correspond à une valeur mesurée nulle ou arrondie à zéro. Les pourcentages ont une décimale.

| Colonne | Utilisation |
|---|---|
| `noeud` | Jointure avec [l’index des carrefours](https://github.com/CorbetQ/alm-maps/blob/9e08f5b38988e9dfdd897f9337bbcd96125d5334/docs/rocade/photos/carrefours.csv.gz) de cette version pour retrouver l’image de rue la plus proche et sa distance. |
| `commune`, `branches`, `axes_uid`, `voies` | Attributs repris sans modification. Un nœud est un sommet partagé par au moins deux axes et trois branches. Un giratoire en comprend souvent plusieurs. Douze points en limite de contours simplifiés sont regroupés sous « limite ». |
| `x`, `y`, `est_l93_m`, `nord_l93_m` | Position locale de l’application, en mètres vers l’est et le sud depuis le point −0,555° et 47,47°, puis position en Lambert-93. Les décimales servent au recalcul et ne garantissent pas la précision des données sources. |
| `photo_20m` | Une caméra Panoramax est présente dans un rayon de 20 m en plan lorsque ce champ vaut 1. La scène peut être masquée ou hors champ. |
| `supports`, `bretelle` | Types des axes incidents et présence d’au moins une bretelle, d’après [le registre des axes](https://github.com/CorbetQ/alm-maps/blob/9e08f5b38988e9dfdd897f9337bbcd96125d5334/docs/rocade/photos/axes.csv.gz). |
| `dalle_centrale`, `dalles_utilisées` | Fichiers IGN à 1 m incluant les voisins nécessaires en bordure, identifiables dans [dalles.csv](https://github.com/CorbetQ/alm-maps/blob/9e08f5b38988e9dfdd897f9337bbcd96125d5334/docs/rocade/dalles.csv) par `dalle`. |
| `nombre_fiches_HD`, `hd_fiche`, `hd_marge_m` | Nombre d’images à 15 cm qui contiennent le centre, identifiant retenu dans [ortho-detail.csv](https://github.com/CorbetQ/alm-maps/blob/9e08f5b38988e9dfdd897f9337bbcd96125d5334/docs/rocade/ortho-detail.csv) et distance du centre au bord le plus proche de cette image. |
| `disque_complet_1m`, `hd_disque_complet` | Le disque de rayon 6 m est couvert lorsque le champ vaut 1. Une image HD partielle est décrite uniquement sur sa partie disponible. |
| `pas_indicateurs_m`, `vigilance` | Résolution employée pour les repères de relecture et liste des points à vérifier. Les valeurs 0,15 et 1 m correspondent au pas de l’image demandée au serveur, indépendamment de la résolution native du vol ou de son millésime. |

## Mesures

Deux disques concentriques de **3 m et 6 m de rayon** sont centrés sur le point des axes. Chaque pixel est compté si son centre est dans le disque. Les disques peuvent inclure des trottoirs et des îlots. Les surfaces de deux nœuds proches peuvent se recouvrir.

La série suffixée `_1m` suit les 217 dalles IGN référencées dans l’étude des axes. Le programme charge uniquement les dalles utiles. Les raccords se font dans la grille Lambert-93 des images de 2 km de côté. La série préfixée `hd_` utilise les images cadrées dans le repère local de la carte. Entre plusieurs images HD, le programme choisit celle qui laisse la plus grande marge au bord, puis la première du registre en cas d’égalité. Les deux séries restent séparées.

La luminance simplifiée est la partie entière de (rouge + 2 × vert + bleu) / 4 pour des canaux entre 0 et 255. Les classes reprennent les seuils de [l’étude aérienne des axes](https://github.com/CorbetQ/alm-maps/blob/9e08f5b38988e9dfdd897f9337bbcd96125d5334/outils/rocade/aerien.py), dans l’ordre suivant.

1. Un pixel sombre a une luminance inférieure à 48. Cela inclut les ombres et certains matériaux.
2. Un pixel clair atteint au moins 232.
3. Un pixel vert dépasse chacun des deux autres canaux d’au moins 8 unités. Une pelouse, un arbre ou une voie colorée peuvent produire ce signal.
4. Un pixel neutre a une luminance entre 72 et 212 inclus et un écart maximal de 20 entre canaux.
5. Les autres pixels sont regroupés dans la dernière classe.

Le grand disque fournit les cinq proportions et l’écart type de luminance. Le petit disque donne les fractions sombres et vertes. Les repères `cœur_sombre` et `cœur_vert` apparaissent à partir de 40 % des pixels du petit disque, seuil de tri empirique. Ils s’appuient sur le pas de 15 cm lorsque le grand disque tient entièrement dans le cliché HD et sur le pas de 1 m dans les autres cas. Le repère `niveau_à_vérifier` signale un axe incident sur pont, en tunnel ou couvert. L’absence de repère ne valide pas la géométrie.

Pour le contraste HD, le programme compare chaque pixel à deux voisins opposés sur quatre directions. La distance est de 4 pixels à l’horizontale ou à la verticale et de 3 pas par axe en diagonale, soit environ 60 à 64 cm. Pour être compté, un pixel doit avoir une luminance d’au moins 150, un écart entre canaux de 30 au plus et dépasser les deux voisins d’au moins 30 sur au moins une direction. `hd_contraste_local_pct` exprime la part des pixels qui répondent à ces critères parmi ceux disposant des huit voisins. Les bordures, reflets sur capots et bandes peintes peuvent tous produire ce contraste.

## Reproduire

Depuis le dépôt de la version 2.5.0, les deux derniers répertoires sont les caches JPEG correspondant aux fiches de détail. Les liens WMS et les empreintes des fichiers se trouvent dans les deux manifestes. Le script contrôle les empreintes SHA-256 et les dimensions avant toute analyse. Le serveur peut livrer une autre orthophoto en cas d’actualisation. Pour reproduire les valeurs à l’identique, conserver les JPEG qui correspondent aux empreintes. Le script ne télécharge rien. Les deux derniers chemins peuvent être omis pour le seul calcul à 1 m.

```bash
python -m pip install numpy pillow pyproj
python analyser.py docs/rocade /chemin/dalles_1m /chemin/sortie /chemin/details_1 /chemin/details_2
```

Calcul initial avec NumPy 2.5.5, Pillow 13.0.0 et pyproj 3.8.0. Orthophotographies IGN, couche ORTHOIMAGERY.ORTHOPHOTOS sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Géométrie routière des [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL. [Crédits Panoramax et méthode de rapprochement](https://github.com/CorbetQ/alm-maps/blob/9e08f5b38988e9dfdd897f9337bbcd96125d5334/docs/rocade/photos.md). Cette annexe ne contient aucune photographie.

Empreinte SHA-256 du CSV de référence

`809f51dc110c24b80e89e7da786deb74dd3aa68472fb97835696fb5f131fd4f1`
