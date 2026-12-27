# Relief et surfaces d’Angers Loire Métropole

Le [modèle numérique de terrain](https://www.data.gouv.fr/datasets/mnt-lidar-hd) de l’IGN décrit l’altitude du sol et des surfaces d’eau. Le [modèle numérique de surface](https://www.data.gouv.fr/datasets/mns-lidar-hd) inclut aussi les bâtiments, la végétation et les ouvrages d’art. Ces deux produits du programme LiDAR HD sont diffusés sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2017/04/ETALAB-Licence-Ouverte-v2.0.pdf). Les levés de l’emprise s’échelonnent de janvier 2024 à janvier 2025. Le centre d’Angers a été survolé le 14 janvier 2025. Les services de la Géoplateforme ont été consultés le 26 décembre 2026.

## Données intégrées

| Grille du sol | Pas | Dimensions | Altitudes NGF-IGN69 | Part de la source interpolée pour lacunes ou valeurs aberrantes |
|---|---:|---:|---:|---:|
| Métropole et marges | 25 m | 1 609 × 1 401 | 10,7 à 104,8 m | 0,095 % |
| Angers et marges | 5 m | 1 771 × 2 067 | 14,9 à 71,9 m | 0,503 % |
| Centre et quais | 2 m | 1 501 × 1 601 | 14,7 à 55,9 m | 0,0064 % |

Les trois grilles imbriquées contiennent 8 317 967 altitudes et occupent 3,67 Mo compressés hors index. La carte ne charge que les dalles utiles de ces trois grilles. Elles couvrent les 82 lieux du catalogue. Les valeurs sous un pont peuvent décrire le cours d’eau. Elles ne donnent aucune profondeur d’eau.

Pour les 61 lieux situés hors des quatre dalles centrales de toitures, une fenêtre de 250 × 250 m du modèle de surface complète le relief. Les 3 843 061 points au pas de 1 m occupent 2,82 Mo compressés. Les lacunes sont conservées au lac de Maine (5 145 points) et au château de la Romanerie (126). La végétation en surplomb peut masquer des toitures.

## Méthode

Les rasters GeoTIFF proviennent du [service WMS de l’IGN](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) en Lambert-93. Les couches sont `IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93` et `IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`. Le service WFS `IGNF_LIDAR-HD_METADONNEE:metadata` renseigne les dates de levé.

Douze rasters de terrain, demandés aux pas de 16, 4 et 1 m, sont assemblés, contrôlés puis reprojetés. Les lacunes et les valeurs anormalement basses liées aux pixels sans mesure sont interpolées depuis le voisinage avec GDAL. Dans les plus grandes lacunes, la valeur mesurée la plus proche peut se trouver à 229 m. Un filtrage léger précède le rééchantillonnage bilinéaire. Le raccord progressif sur les bords limite l’écart entre niveaux à 5 cm. Pour les surfaces, la maille source de 50 cm est rééchantillonnée en préservant les ruptures de hauteur.

Le repère local est le Mercator web réduit à l’échelle de 47,47° N, centré sur 0,555° O. Les abscisses croissent vers l’est et les ordonnées vers le sud. Les fichiers contiennent des entiers signés de 16 bits en petit-boutiste, ligne par ligne depuis le nord-ouest, compressés en gzip. Les trois grilles de terrain sont réparties en 34 dalles dont les bords partagent un échantillon pour assurer l’interpolation. La première ligne de chaque dalle donne les altitudes en décimètres. Chaque ligne suivante donne la différence en décimètres par rapport à la ligne précédente de la même colonne. Le contrôle par relecture retrouve exactement les 8 317 967 altitudes avant découpage. Les fenêtres du modèle de surface conservent leurs altitudes absolues en décimètres. La valeur −32 768 y marque les absences.

## Contrôles et limites

- Sur les 1 083 542 centres de pixels de la [BD ALTI V1](https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_BD-ALTI) à 25 m dans la métropole, la différence absolue médiane avec la grille métropolitaine atteint 1,27 m. Le 95ᵉ centile vaut 3,94 m. Les deux produits diffèrent par leur méthode et leur ancienneté.
- Les écarts du sol modélisé avec quatre repères du Réseau de base français atteignent [−0,03 m](https://data.geopf.fr/annexes/geodesie/pt-rsgf-114674.pdf) et [−3,17 m](https://data.geopf.fr/annexes/geodesie/pt-rsgf-114675.pdf) à Loire-Authion, puis [+0,07 m](https://data.geopf.fr/annexes/geodesie/pt-rsgf-114818.pdf) et [+0,26 m](https://data.geopf.fr/annexes/geodesie/pt-rsgf-114819.pdf) à Feneu. Le second repère est fixé sur le muret d’une digue dont le relief fin échappe en partie à la grille de 25 m.
- Au centre, la comparaison de 999 874 échantillons au terrain IGN à 50 cm de même origine mesure l’effet de la simplification. L’écart absolu médian est de 0,03 m, le 95ᵉ centile de 0,17 m et le maximum de 8,98 m. Les ruptures de pente et les quais méritent un contrôle local.

Ces contrôles évaluent la cohérence du modèle pour une visite interactive. Une étude de crue, de chantier ou d’accessibilité nécessite des relevés et une validation adaptés.
