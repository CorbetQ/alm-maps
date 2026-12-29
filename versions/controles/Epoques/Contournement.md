# A11 · Retrouver le relief précédant le contournement nord d’Angers

Les [corridors géographiques](../../../outils/chrono/a11.json) délimitent les endroits où les déblais et remblais de l’A11 risquent d’apparaître à tort sur les cartes de 1900 à 2000. Leur application s’arrête en 2000 inclus. La vue de 2010 conserve les aménagements visibles après l’ouverture de 2008.

## Lecture des photographies

Les comparaisons utilisent les [fonds IGN de la Géoplateforme](IGN.md), notamment les séries BD ORTHO 2000–2005 et 2006–2010, correspondant localement à 2002 et 2008. L’emprise principale couvre les colonnes 32648 à 32678 et les lignes 22915 à 22920 de la pyramide Web Mercator au niveau 16. Une seconde mosaïque et une bande de raccord prolongent l’analyse vers Troussebouc. L’imagerie représente environ 1,6 m par pixel à cette latitude. Les images historiques ont été observées à la fois en plan et en bandes redressées selon la direction locale des chaussées.

| Secteur | Avant les travaux | Après les travaux | Demi-largeur retenue |
| --- | --- | --- | --- |
| Troussebouc | L’autoroute arrivant de Nantes se prolonge déjà vers l’est. Au nord de la courbe, on voit une saignée dans le bois et des travaux préparatoires. | La voie nouvelle se sépare du tracé conservé et traverse le bois en diagonale. | 26 à 32 m sur l’axe, 12 à 18 m pour les branches nouvelles |
| Beaucouzé | Champs et haies coupés par la D 775 | Nouvel axe et giratoire dénivelé | 28 à 36 m, 14 à 16 m pour les bretelles |
| Avrillé ouest | Une autre route en travaux passe à proximité. Les parcelles et les lisières restent lisibles. | La tranchée à ciel ouvert atteint les portails décalés. | 30 à 41 m |
| Tête est et Hauts de Saint-Aubin | Ancienne piste d’aviation désaffectée et abords agricoles | Sortie de la tranchée et bretelles | 38 à 40 m, 15 à 17 m pour les bretelles |
| Viaduc de la Maine | Berges et prairies. Sur la rive gauche, le réseau d’accès est déjà présent. | Élargissement côté Saint-Serge et nouvel ouvrage | 32 à 36 m à l’ouest, 17 à 20 m sur le court raccord est |

Les colonnes **Avant** et **Après** décrivent les clichés disponibles. La restitution vise le millésime choisi. Elle laisse de côté les travaux de terrassement déjà visibles en 2002 pour la carte de 2000.

## Points de contrôle IGN

Les liens donnent accès aux tuiles dans leur orientation nord. Les vues des têtes de la tranchée montrent pourquoi la correction du relief s’interrompt à l’intérieur de la partie couverte.

- Troussebouc · [2002](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2000-2005&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22925&TILECOL=32643) · [2008](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2006-2010&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22925&TILECOL=32643)

- Beaucouzé · [2002](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2000-2005&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22918&TILECOL=32654) · [2008](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2006-2010&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22918&TILECOL=32654)

- Tête ouest · [2002](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2000-2005&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22919&TILECOL=32660) · [2008](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2006-2010&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22919&TILECOL=32660)

- Tête est · [2002](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2000-2005&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22918&TILECOL=32664) · [2008](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2006-2010&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22918&TILECOL=32664)

- Maine · [2002](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2000-2005&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22918&TILECOL=32668) · [2008](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS2006-2010&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_18&TILEMATRIX=16&TILEROW=22918&TILECOL=32668)

## Choix des axes et contrôle

Le fichier contient 28 lignes et 345 sommets. Chaque entrée donne un identifiant, une suite de couples longitude et latitude en degrés WGS84, le rayon d’influence en mètres et le dernier repère temporel concerné. Les 14 sections centrales totalisent environ 11,09 km et les 14 bretelles 4,44 km. Des corridors se recoupent à proximité des échangeurs. Ces longueurs décrivent les zones à traiter, pas la longueur réglementaire de l’autoroute.

Le calcul utilise les profils métriques de [l’inventaire des ouvrages](../../../app/src/main/assets/atlas/data/ouvrages.bin), avec les axes de L’Océane par sens de circulation. Les couples de chaussées sont interpolés à la même abscisse le long d’un tracé orienté d’ouest en est. Leur médiane fournit un seul axe de correction, échantillonné tous les trois mètres en abscisse avant simplification. Les branches utilisent leur propre polyligne. Une vérification sur 9 530 points de l’axe médian à intervalles d’un mètre en abscisse donne un écart maximal de 0,43 m après simplification et rééchantillonnage.

Le contrôle croisé a porté sur 3 311 sommets de l’inventaire entre les deux raccords. Les 170 fragments de voirie rapide de 13 tuiles MVT du niveau 14 ont été échantillonnés tous les 0,6 m au plus. La distance au point échantillonné le plus proche vaut 0,19 m en médiane et 0,65 m au maximum. Ces deux représentations partagent un référentiel commun. Ce contrôle vérifie la cohérence interne de la carte, sans valider une précision centimétrique sur le terrain.

## Zones à protéger

- Les [deux tubes d’Avrillé](../../../app/src/main/assets/atlas/profils-tunnels.js) ont les identifiants 24244354 et 34149500. Leurs axes mesurent respectivement environ 1 684 et 1 674 m. La correction des accès s’arrête aux têtes, à proximité de 47,49062° N et 0,59118° O à l’ouest et de 47,49394° N et 0,57024° O à l’est. Le raccord déborde légèrement sur chaque portail. La partie souterraine n’est pas traitée comme une dépression à combler.
- Les tabliers 44358671 et 44358669 du viaduc sont exclus. Aucune ligne de correction ne traverse le lit de la Maine.
- À l’ouest, le tronc commun à l’arrivée de Nantes et l’ancienne bifurcation vers Angers sont épargnés. À l’est, la correction s’arrête sur le raccord de Saint-Serge avant le franchissement ferroviaire d’Écouflant. Les voies de cette section et l’échangeur de Gatignolle figurent déjà sur les mosaïques antérieures à 2008.

Les largeurs sont des estimations cartographiques à partir de la chaussée, des accotements, des talus et des limites visibles de terrassement. Les photographies verticales seules ne donnent pas l’altitude exacte d’un ancien sol. La reconstruction conserve une incertitude sur les pentes et les sols anciennement remaniés, notamment aux limites de l’[ancien aérodrome](Aviation.md).
