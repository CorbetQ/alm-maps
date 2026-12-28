# Maine · Audit du réseau routier

**Les 29 communes sont couvertes.** Le contrôle porte sur les 33 383 axes motorisés livrés, y compris les routes de service, les axes sans nom, 488 tronçons de bretelles et 1 451 tronçons de giratoires. Leur longueur cumulée atteint 3 906,262 km avant dédoublonnage des superpositions. Deux chaussées séparées comptent comme deux axes.

## Consulter les résultats

- [Bilan des 29 communes](audit-communes.csv) et [détail par rue et identifiant](audit-axes.csv.gz). Décompresser le second fichier et filtrer sur la commune et le nom. Le séparateur est le point-virgule.
- [142 repères à examiner](audit-reperes.csv) avec lien OpenStreetMap, coordonnées GPS, coordonnées locales et résultat du second contrôle. La distance finale est exprimée en mètres sauf pour un profil voisin, identifié par son numéro OSM.
- [Toutes les sondes hors masque brut](audit-ecarts.csv.gz). Joindre les fichiers par la colonne `uid`, commune aux inventaires [de l’orthophoto](../rocade/axes.csv.gz) et [des chaussées](../rocade/chaussees.csv.gz) de la version précédente. La commune est celle du milieu de l’axe, sans découpage aux frontières.
- [Corrections de voirie et photographies aériennes](voies.md) et [contrôle des ouvrages](ouvrages.md).

## Résultats

Chaque arête non nulle a été découpée en intervalles égaux de 98 cm maximum. Au milieu de chacun, trois points sont testés, sur l’axe puis à un quart de la largeur de chaque côté. Les 4 104 977 sections donnent **12 314 931 sondes**. Aucune arête de longueur nulle. Le graphe comporte 33 939 jonctions entre axes, dont 27 743 à trois branches ou plus, 17 762 changements de largeur supérieure à 50 cm et 730 changements de support. Ces groupes peuvent se recouper. Chaque jonction est affectée au plus petit identifiant local concerné.

| Support | Axes | Stations | Hors axe central | Hors traces latérales |
| --- | ---: | ---: | ---: | ---: |
| Masque d'enrobé au sol | 32 209 | 3 859 609 | 6 785 | 17 335 |
| Profils rapides | 685 | 219 393 | 0 | 3 |
| Ponts, tunnels et couvertures | 390 | 24 418 | 0 | 0 |
| Sous-sols comparés au sol à titre indicatif | 99 | 1 557 | 1 433 | 2 864 |

Parmi les 28 420 sondes hors masque, 23 351 sont dans le bâti ou une cour, ou à moins de 15 cm, 315 près d’îlots, 230 près d’un terre-plein, 102 près d’une place et 3 près d’un autre profil. Les 4 297 sondes des sous-sols sont décomptées séparément. Ces rapprochements spatiaux suggèrent une cause, sans prouver que la modélisation est exacte. Les distances en millimètres des tableaux additionnent les intervalles concernés puis arrondissent par axe.

### Seconde lecture des 122 alertes latérales et des 20 anomalies du graphe

- Les trois sondes hors du profil rapide d’origine tombent dans la chaussée voisine. Les trois numéros OSM de voisinage sont conservés.
- 90 sondes sur neuf arcs concernent sept giratoires. La distance maximale au masque polygonal atteint 1,118 m. Les cercles de référence de la campagne photographique précédente donnent un écart radial de −2 cm à +1,074 m. Les largeurs déclarées dépassent le bord extérieur de certains anneaux ajustés.
- Les 29 autres sondes, sur 18 axes, s’écartent au maximum de 53 cm du masque. Le contrôle complémentaire des sources ayant servi à sa fabrication situe 5 points du même axe sur du bâti IGN et 24 sur des refuges. Un remplissage uniforme empiéterait sur ces emprises.
- Les 16 paires de bouts de même niveau séparées de 1,50 m au plus sont toutes reliées par une surface continue d’enrobé. Ce résultat ne garantit ni la possibilité de tourner ni une connexion du graphe de navigation.
- Quatre arêtes répétées correspondent au même petit pont de la D 82 à Loire-Authion. Les axes 21649 et 21650 reprennent les mêmes 7,683 m. Le fichier des ouvrages ne contient qu'un seul profil. Le moteur évite le double traitement.

## Reproduire et interpréter

Depuis la racine du dépôt, utiliser Node 22 ou plus récent, Python 3.10 ou plus récent, NumPy et Shapely 2.1 ou plus récent.

```sh
python outils/maine/audit.py
python outils/maine/voisinage.py
python tests/maine.py
```

Le premier script extrait les couches intégrées de l’application, déduplique les cellules et calcule les écarts. Le second contrôle le tronçon reliant chaque paire de bouts et les profils voisins. Le test vérifie les totaux et les correspondances par rue. Les ajustements photographiques antérieurs et les emprises IGN de fabrication sont des contrôles complémentaires, non régénérés par ces commandes.

Il s’agit d’un audit géométrique de l’atlas sur trois traces. L’asphalte est contrôlé sur les polygones sources avant lissage, les voies rapides sur le contour des sections nominales et les ouvrages sur leur axe et leur largeur documentés. Les sondes ne constituent ni un contrôle continu de toute la largeur, ni un rendu pixel par pixel. Elles ne détectent pas tous les problèmes de pente, occultation, marquage, anticrénelage ou changement de niveau de détail. Aucun décompte ne vaut certification visuelle de chaque mètre de route réelle.

## Vérifier aussi les portions absentes

Les tests au pas de 98 cm suivent les géométries enregistrées. Ils ne peuvent pas déceler une voie qui n’existe plus dans l’extrait. Le contrôle complémentaire a donc regroupé les 142 repères en 38 secteurs et confronté les abords de chaque point à une vue IGN. Les 16 liaisons très courtes sont bien revêtues. Des coupures plus éloignées ont été repérées sur les mêmes images, notamment aux limites du territoire.

Sur la route des Fondereaux à Briollay, le point de contrôle porte sur les axes 8735 et 8736. Le revêtement s’interrompait à quelques mètres de là entre les axes 8734 et 8735. Le même phénomène touche la D 130 à Soulaines-sur-Aubance et la D 192 à Loire-Authion. À Saint-Martin-du-Fouilloux, deux tracés IGN s’arrêtent avant la jonction sur la vue aérienne. Les corrections prolongent graphiquement la chaussée aux endroits documentés. Les axes de navigation restent ceux du calcul initial et les kilomètres affichés ne comptent pas ces prolongements.

Le complément associe 248 voies OSM et le tronçon IGN TRONROUT0000002492672593 à Saint-Martin-du-Fouilloux. La recherche a été limitée à 60 m autour des sorties de territoire. Les 320 surfaces complémentaires ont été contrôlées sur 12 traces échantillonnées tous les 20 cm au plus, soit 2 146 points. Les zones de bâti ont été découpées, notamment sur la levée Ligérienne où le rétrécissement reste visible. La géométrie des prolongements est plus détaillée que leurs marquages. Les données de part et d’autre des limites communales peuvent différer.

Les tests de `tests/limites-voirie.mjs` vérifient également la coupe commune de l’insertion à trois files au nord d’Angers. Les voies de raccordement très courtes qui traversent un carrefour au même niveau conservent le revêtement du carrefour. Sur les trois giratoires revus dans cette passe, 77 bandes ont été recalées pour onze passages. Les deux campagnes totalisent 128 bandes pour 19 traversées, 26 carrés de priorité et six traits de séparation ou de hachure.
