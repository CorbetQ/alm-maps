# La rive gauche de la Maine avant la voie rapide

[Tracé et cotes](../../../outils/chrono/berges.json) · [Voirie d’époque](Voirie.md) · [Photographies de l’IGN](IGN.md)

Entre le boulevard Charles-Barangé et le secteur Jean-Moulin, le terrain actuel garde les creux des trémies et les hauts talus de la D 323. Même une fois la route masquée, à Ligny, on descendait virtuellement de plus de quatre mètres sous les anciens quais. Le profil de restitution propose de combler ces creux et de rabattre les remblais pour **1900, 1950 et 1965**.

## Ce que montrent les archives

- Les [Archives municipales d’Angers](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/2001-juillet-2010/les-gens-de-ligny/index.html) documentent le port au bois, le quartier des pêcheurs et les transformations du quai. Les vues de Darlot en 1829 (9 Fi 2907) et de Robida en 1892 (3 Fi 119) renseignent sur la forme du site sans donner de nivellement.
- Les photographies IGN du 21 août 1923 [nº 28](https://data.geopf.fr/telechargement/download/pva/1522-0401/IGNF_PVA_1-0__1923-08-21__C1522-0401_1923_NP11_0028.tif) et [nº 40](https://data.geopf.fr/telechargement/download/pva/1522-0401/IGNF_PVA_1-0__1923-08-21__C1522-0401_1923_NP11_0040.tif) permettent de suivre les anciens quais, les accès aux ponts et les bateaux amarrés. Le [cliché nº 6267 de 1965](https://data.geopf.fr/telechargement/download/pva/92PHQ1471/IGNF_PVA_1-0__1965__C92PHQ1471_1965_CDP9073_6267.tif) fournit un autre repère à la Basse-Chaîne.
- Quatre mosaïques IGN couvrent la même emprise, du sud du château à Jean-Moulin (WMTS, zoom 16, colonnes 32664 à 32669, lignes 22918 à 22925). En juin 1949, le quai est étroit au pied du quartier de Ligny. En amont de la Haute-Chaîne, les vues montrent les terrains ouverts de Saint-Serge et le faisceau ferroviaire. La série 1965–1980 montre déjà une large chaussée et les raccordements du sud. Les dates 1971 et 1979 figurent dans ses métadonnées. Cette mosaïque ne peut donc pas servir à décrire l’état exact de 1965. La série 1980–1995 et la couverture récente permettent de suivre la voie rapide et l’urbanisation vers le nord.

L’Almanach d’Angers situe le début des démolitions du quai Ligny en [juillet 1970](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1963-1970/index.html), l’ouverture du quatrième pont le [20 décembre 1973](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1971-1977/index.html) et l’inauguration de l’esplanade du Port-Ligny le [27 juin 1986](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1978-1988/index.html). La restitution simplifie cette succession de chantiers. Dès 1980, certaines rampes et couvertures peuvent apparaître en avance sur leur réalisation.

## Construction du profil

Les 21 tronçons côté Maine et les 20 tronçons côté ville de `atlas/data/ouvrages.bin` donnent les deux chaussées. Un point tous les quatre mètres au maximum sur le premier axe est associé au point le plus proche du second. Les milieux forment la ligne à corriger. Une simplification de 12 cm préserve les courbes. Les limites de trémies, de remblais et les changements de pente découpent cette ligne en 17 secteurs et 65 tronçons.

Chaque entrée donne les coordonnées WGS 84 dans l’ordre longitude, latitude. Le `rayon` de 16 à 31 m indique la demi-largeur de raccordement au terrain environnant. Les anciens axes de circulation sont définis séparément dans [voirie-temps.js](../../../app/src/main/assets/atlas/voirie-temps.js). La `cote` proposée en mètres NGF provient de profils en travers du terrain actuel, grilles locales `centre` au pas de 1 m et `angers` au pas de 2 m. Les points de contrôle s’appuient sur les surfaces de quai, les terrains en retrait des talus et les débouchés de pont. La valeur `fin` inclut 1965.

| Repère | Longitude, latitude | Axe actuel (m) | À 32 m côté ville (m) | Cible du tronçon (m) |
| --- | --- | ---: | ---: | ---: |
| Barangé | −0,568479 · 47,465835 | 25,6 | 20,2 | 20,4 |
| Basse-Chaîne | −0,562355 · 47,469968 | 19,5 | 25,2 | 23,6 |
| Pied du château | −0,561147 · 47,470674 | 21,8 | 21,4 | 21,7 |
| Ligny vers Verdun | −0,558441 · 47,472269 | 15,8 | 20,3 | 20,4 |
| Molière | −0,555981 · 47,474200 | 16,9 | 20,2 | 20,8 |
| Haute-Chaîne | −0,553513 · 47,477428 | 16,2 | 21,1 | 21,3 |
| Jean-Moulin | −0,545560 · 47,488866 | 17,8 | 22,3 | 20,7 |

## Contrôles et incertitudes

Les 65 tronçons se raccordent exactement, soit 95 sommets successifs sur 3 324 m. La réunion des zones de correction représente environ 15,39 ha. Le contrôle par intersection avec les contours locaux de la Maine (tuiles vectorielles au zoom 14, identifiant 1429911) donne **0 m² de recouvrement** et une marge minimale de 3,21 m. Au pied du château, le rayon est limité à 19 m pour laisser intact le coteau qui atteint déjà 31,4 m à 41 m de l’axe.

Ces contrôles portent sur les emprises avant interpolation. Les cotes intermédiaires sont des hypothèses de restitution qui peuvent s’écarter de plusieurs mètres des niveaux anciens, particulièrement à Saint-Serge. Le profil conserve le lit cartographié aujourd’hui et ne reconstitue ni les variations de crue, ni chaque cale, ni les bretelles extérieures à la bande traitée. Un plan de nivellement des quais antérieur à 1970 permettrait de mieux caler les rampes et de distinguer les trois états anciens.

## Le front de maisons du Port-Ligny

[Modèles du quartier](../../../app/src/main/assets/atlas/ligny-temps.js) · [Contrôles des emprises et des passages](../../../tests/ligny_temps.mjs)

Du château au pont de Verdun, **36 façades sur le quai et 26 corps de bâtiment en arrière** restituent six ensembles. En promenade, on peut longer les devantures, quitter le quai par sept traverses et retrouver les cours entre les ailes. Les mêmes 62 contours apparaissent en plan, en survol et dans les collisions de la promenade pour les repères 1900, 1950 et 1965. Les maisons disparaissent au repère 1980.

### Lecture des vues

Le [récit des premiers quais](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/janvier-2020/les-premiers-quais/index.html) date le chantier du quai de 1831 à 1840 et son raccordement à la Basse-Chaîne de 1842. La [vue de F. Benoist vers 1839](https://archives.angers.fr/fileadmin/user_upload/1_fi_1577.jpg) montre l’état qui précède la reconstruction des maisons. La [chromolithographie de L.-A. Asselineau des années 1850](https://archives.angers.fr/fileadmin/user_upload/frac049007_02fi_0331.jpg) donne une vue d’ensemble depuis la Maine. Les petites maisons aux volumes irréguliers figurées par [Robida en 1892](https://archives.angers.fr/fileadmin/user_upload/03fi_00119_w2.jpg) renseignent sur la rue du Port-Ligny en arrière du quai.

Sur le [cliché du 21 août 1923](https://data.geopf.fr/telechargement/download/pva/1522-0401/IGNF_PVA_1-0__1923-08-21__C1522-0401_1923_NP11_0028.tif), une rotation de 36° dans le sens horaire rapproche les toits du quai de l’horizontale. Les pans éclairés et l’ombre des cheminées révèlent deux longues files de faîtages parallèles au pied du château. Vers Verdun, les ailes perpendiculaires et les vides de cours deviennent plus fréquents. La mosaïque IGN de juin 1949, zoom 18, colonnes 130661 à 130667 et lignes 91693 à 91698, sert au calage géographique. On retrouve les mêmes grandes coupures entre les files de toits.

### Calage et limites

Le repère part de −0,5597841° de longitude et 47,4717158° de latitude. Il suit les façades à 41,5° au nord de l’est. La chaussée a été rapprochée du front bâti pour laisser place au terre-plein côté Maine. Sur la géométrie locale, la façade la plus proche reste à 6,95 m au moins de l’axe de la chaussée de 6,10 m de large. Les socles couvrent 6 356 m². Le contrôle automatique vérifie les chevauchements, les passages, les deux bords de chaussée, le retrait des arbres au centre des volumes et la concordance des contours à deux niveaux de détail.

Le décompte porte sur les volumes dessinés. Le parcellaire exact, le nombre de logements, les hauteurs d’étage et les couleurs n’ont pas pu être établis. Les travées en pierre claire, volets, encadrements, devantures en bois, cheminées et lucarnes sont des interprétations. La continuité des grandes lignes de toiture a conduit à conserver un gabarit commun aux trois époques anciennes. Les annexes remaniées entre deux prises de vue et les maisons plus haut sur le coteau restent à documenter.
