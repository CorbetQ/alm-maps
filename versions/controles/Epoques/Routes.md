# Les routes des 29 communes dans les six visites

Le [bilan détaillé](Routes.csv) donne une ligne par commune et par visite. Les [50 cadrages](Routes.json) réunissent 21 carrefours redessinés et une desserte par commune. Les noms actuels aident à retrouver le lieu. Le chiffre 0 dans les dates de comparaison désigne la carte actuelle.

## Changements visibles

À Saint-Martin-du-Fouilloux, le giratoire de la route de Nantes laisse place à une ligne droite entre deux alignements conservés. Les images plus anciennes montrent des champs de chaque côté de la chaussée. À Saint-Lambert-la-Potherie, la route de Saint-Clément-de-la-Place longe le bois avant la création de l’accès sud. À Feneu, le chemin de la Grange rejoint directement la route de Champigné. À Béhuard, les allées du stationnement disparaissent du terrain cultivé. Les largeurs et les derniers mètres des croisements sont estimés.

| Visite | Tronçons actuels conservés | Tronçons actuels masqués | Carrefours rétablis | Branches reliées | Longueur ajoutée |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1900 | 10 378 | 22 324 | 21 | 74 | 2 466 m |
| 1950 | 11 118 | 21 584 | 21 | 74 | 2 466 m |
| 1965 | 22 610 | 10 092 | 21 | 74 | 2 466 m |
| 1980 | 27 228 | 5 474 | 18 | 64 | 2 122 m |
| 2000 | 30 142 | 2 560 | 12 | 43 | 1 672 m |
| 2010 | 31 741 | 961 | 2 | 7 | 281 m |

Les deux premières colonnes incluent le filtrage déjà présent dans l’application. Les trois dernières portent uniquement sur les carrefours de cette étude. Les 78 branches paramétrées ne coexistent jamais toutes à la même date. Les [travaux sur la rocade](Chantier.md) font l’objet d’un relevé distinct.

Le contrôle des [bâtiments disparus](Disparus.md) complète ces règles. Le tronçon sud de la rue Vaucanson traversait une ancienne halle de Saint-Serge. Au nord du coude, la voie conserve son tracé. Au Plessis-Grammoire, les rues du Béret et de la Marelle du lotissement actuel s’effacent pour restituer les ateliers. Le relevé par identifiant comprend aussi les allées de parking qui desservent cette génération d’aménagements.

## Écart avec la version de départ

Comparaison séparée du même inventaire avant et après correction, avec le moteur du commit `7e61342` comme référence. Le tableau compte les changements de visibilité des identifiants d’origine, hors branches ajoutées. Les distances concernent les axes du modèle et comptent séparément les deux sens lorsque les chaussées sont séparées.

| Visite | Retraits supplémentaires | Longueur | Retours d’axes masqués auparavant | Longueur |
| --- | ---: | ---: | ---: | ---: |
| 1900 | 548 | 54 340 m | 20 | 5 924 m |
| 1950 | 626 | 63 591 m | 33 | 7 622 m |
| 1965 | 717 | 65 011 m | 58 | 12 952 m |
| 1980 | 537 | 48 352 m | 14 | 4 864 m |
| 2000 | 411 | 37 880 m | 6 | 2 861 m |
| 2010 | 160 | 16 847 m | 5 | 2 025 m |

## Attribution et qualité des données

Le contrôle porte sur les 32 728 identifiants distincts d’axes motorisés de surface de l’atlas, issu notamment des [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright). Les ouvrages, les rails et les cheminements piétons relèvent d’autres inventaires. Chaque tronçon est affecté à la première limite communale actuelle contenant son point à mi-longueur. Cette convention évite de compter deux fois une route traversant une limite. Elle laisse 26 axes hors limites et 32 702 dans le bilan territorial, soit environ 3 839 km. Les longueurs ne sont donc pas des métrés de voirie communaux.

Les [séries de l’IGN et leurs dates locales](IGN.md) ont servi à comparer les mêmes points géographiques sur la carte d’état-major et cinq mosaïques aériennes. Chaque série comprend 450 037 profils échantillonnés tous les 9 mètres au plus. Les neuf mesures d’un profil s’étendent à 12 mètres de part et d’autre de l’axe. De 446 656 à 446 671 profils par série disposent de leurs neuf pixels, soit plus de 99 %. Une mesure disponible ne garantit ni la visibilité d’une route à travers le couvert végétal, ni l’exactitude de son emplacement.

1. Pour les dessertes de 32 mètres ou plus, une surface homogène et peu contrastée doit coïncider avec une implantation sensiblement plus tardive des maisons voisines. Un signal clair traversant sur une vue plus ancienne invite à conserver la voie.
2. En sens inverse, une bande nettement plus claire que ses deux accotements, visible sur deux séries successives, permet de conserver des voies que le seul âge du quartier aurait fait disparaître. Les dates connues des grands ouvrages restent prioritaires.
3. Les branches des 21 carrefours ont été choisies après lecture visuelle de planches comparatives. Chaque raccord rejoint un sommet conservé de l’atlas. Les arcs des giratoires et les petites branches à sens unique sont remplacés lorsque la bifurcation antérieure est encore lisible.
4. Le CSV indique les consignes de retrait et indices de présence. Ils se recoupent avec les règles précédentes du moteur. Seule la comparaison avec la version de départ mesure le changement effectif.

### Limites

1900 reste une extrapolation entre une carte du XIXᵉ siècle, les premières vues aériennes et les millésimes des constructions. Les autres visites représentent des périodes de prise de vue parfois larges. Un chemin de terre sombre, un couvert dense ou des destructions peuvent fausser le diagnostic. Le classement automatique par profils concerne le réseau complet, tandis que les contrôles visuels concernent des échantillons. Le plan vectoriel regroupe certains tronçons sans identifiant et utilise alors leur classe et leur centre avec une tolérance d’environ 3 m. Les chemins disparus hors des sites retracés et les phases de travaux restent incomplets.

## Reproduire les vérifications

Lancer `node tests/routes_temps.mjs` et `node tests/voirie-temps.mjs` depuis la racine. Le premier vérifie les 174 lignes, les limites des communes, l’absence des anneaux remplacés et la continuité des branches aux six dates. Le second contrôle le réseau général et les tuiles du plan aux trois niveaux de détail.

Pour refaire l’analyse, préparer le fichier `empreintes.csv` avec `outils/chrono/empreintes.mjs` et les six dossiers IGN avec `outils/chrono/vues.py` dans un cache externe. Exécuter `python outils/chrono/routes.py CHEMIN_DU_CACHE --planches` avec NumPy, SciPy, Pillow et Shapely 2. Le sous-dossier `routes` met en cache les axes et les coupes. Utiliser un cache neuf après changement des sources. Les planches de travail restent locales. Seuls les indices de tracé, les axes restitués et les cadrages sont exportés. Régénérer le bilan avec `node tests/routes_temps.mjs --ecrire`.
