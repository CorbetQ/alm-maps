# Voyage dans le temps · Les fonds IGN

[Vue des missions aériennes d’Angers](https://remonterletemps.ign.fr/telecharger/?x=-0.5515588&y=47.4739884&z=15&layer=pva&year=1965&rayon=3) · [Données du bâti](Bati.md) · [Contrôles des fonds et des clichés](../../../tests/epoques_ign.py)

L’année choisie sert de repère pour explorer l’agglomération. Le millésime de la photographie ou de la feuille topographique peut s’en écarter. La date de construction des bâtiments modélisés est issue d’une autre source et peut, elle aussi, être approximative.

## Quelle date voit-on réellement ?

| Repère | Document et observations locales | Zoom natif |
| --- | --- | --- |
| 1900 | La carte d’état-major de la série 1820–1866 couvre les 29 communes. Les feuilles d’Angers 106 NO et SO sont de 1838 et celles d’Ancenis 105 NE et SE de 1847. Leurs routes et bâtiments peuvent avoir changé avant 1900. | 6 à 15 |
| 1950 | Les 29 centres communaux sont couverts par des photographies de juin **1949**, dans la série 1950–1965. | 0 à 18 |
| 1965 | Dans la série 1965–1980, les métadonnées des 29 centres portent le millésime **1971** dans le champ `pva` et les dates du **5 ou 16 septembre 1979** dans `date_vol`. Cette discordance empêche de donner une date précise. Les missions de 1965 consultables à part sont décrites ci-dessous. | 3 à 18 |
| 1980 | Les 29 centres sont couverts par des prises de vue du 19 mai **1992** dans la série 1980–1995. | 3 à 18 |
| 2000 | Les 29 centres relèvent du millésime **2002** de la mosaïque 2000–2005. La valeur de date au 1ᵉʳ janvier ne suffit pas pour garantir le jour du vol. | 6 à 18 |
| 2010 | L’IGN indique des vols des 21, 23 et 27 septembre **2008** dans la série 2006–2010. | 6 à 18 |
| Récent | Le graphe de mosaïquage indique des vols des 15 et 16 mai **2025** pour les emprises du Maine-et-Loire dans le rectangle étudié. La couche en ligne peut être renouvelée après l’édition des aperçus. | 0 à 19 |

Ces contrôles s’appuient sur les points de centrage de l’atlas, qui peuvent être éloignés de la mairie. Les résultats d’un centre ne datent pas uniformément chaque parcelle de sa commune. Une vue agrandie au-delà du dernier niveau natif n’apporte aucun détail supplémentaire.

La [cartothèque numérisée](https://data.geopf.fr/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=cartes_anciennes%3Aimage&OUTPUTFORMAT=application%2Fjson&COUNT=5000&SRSNAME=EPSG%3A4326&BBOX=-0.787062%2C47.334344%2C-0.268666%2C47.637991%2CEPSG%3A4326) renvoie 117 feuilles intersectant le rectangle de recherche, sans feuille datée de 1867 à 1929. La couche IGN `GEOGRAPHICALGRIDSYSTEMS.1900TYPEMAPS` couvre les environs de Paris uniquement. Les couches annuelles isolées de 2000 et 2010 ont renvoyé un code 404 au centre d’Angers. Les mosaïques pluriannuelles assurent la continuité locale.

## Les clichés originaux de 1965

Le [catalogue des prises de vue aériennes](https://data.geopf.fr/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=pva%3Aimage&OUTPUTFORMAT=application%2Fjson&COUNT=5000&SRSNAME=EPSG%3A4326&CQL_FILTER=BBOX%28geom%2C-0.787062%2C47.334344%2C-0.268666%2C47.637991%2C%27EPSG%3A4326%27%29+AND+date_cliche+BETWEEN+%271965-01-01%27+AND+%271965-12-31%27) retourne 291 clichés dont l’emprise rencontre le rectangle de l’agglomération. Après intersection avec les contours des 29 communes de l’atlas, [l’index local](../../../app/src/main/assets/chrono/pva1965.json) contient **240 références**. Les images originales restent hébergées par l’IGN. Les clichés sont des documents à examiner individuellement. Les déformations de prise de vue et la couverture discontinue empêchent leur utilisation directe comme fond orthorectifié.

| Mission | Date portée par la référence | Type | Clichés retenus |
| --- | --- | --- | ---: |
| 92PHQ1471 | 1965, jour inconnu | Panchromatique | 23 |
| 1522-0041 | 15 décembre 1965 | Panchromatique | 109 |
| 1522-0043 | 15 décembre 1965 | Infrarouge | 105 |
| 1621-0011 | 21 septembre 1965 | Panchromatique | 3 |

Le test géométrique place dix centres dans une emprise de 1965. Il s’agit d’Avrillé, Beaucouzé, Bouchemaine, Les Ponts-de-Cé, Saint-Barthélemy-d’Anjou, Sainte-Gemmes-sur-Loire, Saint-Lambert-la-Potherie, Loire-Authion, Verrières-en-Anjou et Trélazé. Dans les autres cas, un cliché voisin peut montrer une autre partie de la commune ou un lieu limitrophe. Le centre d’Angers lui-même est hors emprise.

Le [cliché 125 aux Ponts-de-Cé](https://remonterletemps.ign.fr/telecharger/?x=-0.527615&y=47.42551&z=15&layer=pva&year=1965&rayon=3&mission=1522-0041&image=IGNF_PVA_1-0__1965-12-15__C1522-0041_1965_FR1012_0125) illustre la forme du lien vers Remonter le temps. L’adresse de consultation a répondu en HTTPS avec un code 200. L’affichage dépend ensuite du chargement des services du site. Les paramètres `x` et `y` contiennent les longitude et latitude en degrés. `mission` et `image` pointent vers les identifiants de l’IGN. Les coordonnées projetées du point de prise de vue, en EPSG:3857, ont été converties en WGS84. Les anneaux sont fournis par le WFS en longitude puis latitude.

## Aperçus embarqués et contrôles

- Les [553 aperçus](../../../app/src/main/assets/chrono/fonds/) occupent 19 536 014 octets. Chaque époque comporte 16 tuiles au niveau 11 sur l’ensemble du rectangle de l’agglomération, puis 26 tuiles au niveau 13 couvrant les 29 points de centrage. Plusieurs communes partagent une tuile. Entre ces zones, le détail au niveau 13 et aux niveaux supérieurs nécessite le service en ligne ou une tuile déjà en cache.
- Les fichiers `<an>/<z>/<x>/<y>.img` contiennent les octets PNG ou JPEG reçus de l’IGN. Le niveau 15 ajoute 37 tuiles par époque sur les 29 centres et autour du château et du Ralliement. Le niveau 11 couvre les colonnes 1019 à 1022 et les lignes 714 à 717 du quadrillage Web Mercator. Le code 0 désigne le fond récent.
- Le contrôle a porté sur 203 tuiles en ligne au niveau 15, puis 21 lectures au dernier niveau natif de chaque couche sur Angers, Béhuard et Rives-du-Loir-en-Anjou. Les images sont décodables, de dimension 256 × 256 et non uniformes après nouvelle tentative sur les demandes intermittentes. Certaines images contiennent des pixels transparents. Ce test n’établit pas une couverture complète au niveau de la rue.
- Les graphes de mosaïquage du [WFS Géoplateforme](https://data.geopf.fr/wfs?SERVICE=WFS&REQUEST=GetCapabilities&VERSION=2.0.0) ont été interrogés avec les couches `ORTHOIMAGERY.ORTHOPHOTOS.GRAPHE.<période>:graphe_bdortho` pour les séries historiques, puis `ORTHOIMAGERY.ORTHOPHOTOS.GRAPHE-MOSAIQUAGE:graphe_bdortho` pour la plus récente.

Depuis la racine du dépôt, après installation des données de l’atlas, les commandes suivantes contrôlent les fichiers locaux avec Pillow, les tuiles en ligne puis les 240 emprises du catalogue en utilisant GDAL. Les deux derniers essais dépendent de la disponibilité et de l’évolution des services IGN.

```sh
python3 tests/epoques_ign.py
python3 tests/epoques_ign.py --reseau
/usr/bin/python3 tests/epoques_ign.py --wfs
```

## Origine et conditions de réutilisation

© IGN, Géoplateforme, consultation du 28 décembre 2026. Les trois fiches de métadonnées associées aux couches dans le [catalogue WMTS](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetCapabilities) spécifient la [Licence Ouverte](https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf).

- [SCAN État-major au 1/40 000](https://data.geopf.fr/csw?REQUEST=GetRecordById&SERVICE=CSW&VERSION=2.0.2&OUTPUTSCHEMA=http://standards.iso.org/iso/19115/-3/mdb/2.0&elementSetName=full&ID=IGNF_SCAN-EM-40K) · repère 1900.
- [BD ORTHO Historique](https://data.geopf.fr/csw?REQUEST=GetRecordById&SERVICE=CSW&VERSION=2.0.2&OUTPUTSCHEMA=http://standards.iso.org/iso/19115/-3/mdb/2.0&elementSetName=full&ID=IGNF_BD-ORTHO-HISTO) · repères 1950, 1965 et 1980.
- [BD ORTHO](https://data.geopf.fr/csw?REQUEST=GetRecordById&SERVICE=CSW&VERSION=2.0.2&OUTPUTSCHEMA=http://standards.iso.org/iso/19115/-3/mdb/2.0&elementSetName=full&ID=IGNF_BD-ORTHO) · repères 2000, 2010 et récent.

Les identifiants des sept couches, styles d’image et limites de zoom sont définis dans [FondsAnciens.kt](../../../app/src/main/java/fr/angersloire/carte/FondsAnciens.kt). Les conditions des photographies externes restent propres aux documents consultés sur le site d’origine.
