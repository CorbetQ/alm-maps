# Belle-Beille · Toitures et façades

[Télécharger les scènes Blender](https://github.com/CorbetQ/alm-maps/releases/download/v2.2.0/Angers-Loire-Carte-2.2.0-Blender.zip) · [Comparateur à ouvrir localement](comparateur.html) · [Photographies de référence](../observations/README.md) · [Rapport illustré](../versions/2.2.0-Belle-Beille.pdf)

### Trois niveaux de précision

| Traitement | Bâtiments | Contrôle |
|---|---:|---|
| Paliers extraits du modèle numérique de surface IGN | 565 | 340 emprises ont plusieurs niveaux. Les seuils de sélection sont documentés dans le [script](../../outils/bellebeille/dalles.py). |
| Correction ponctuelle dans le réseau des arêtes LiDAR | 44 199 | 9 141 pointes et 55 993 petits écarts de hauteur. Les coordonnées au sol sont conservées. |
| Maillage sans correction | 112 864 | Hors des critères, protégé ou sans anomalie répondant au filtre. L’absence de correction ne garantit pas la fidélité. |
| Volume BD TOPO sans toit LiDAR | 7 755 | Hauteur de référence ou estimation, couverture simplifiée. |

La relecture locale des six scènes dans Blender 4.3.2 retrouve **165 383 identifiants** sur 290 tuiles, pour 6 324 816 sommets et 8 155 208 faces. Le générateur écarte 99 primitives dégénérées. Le [bilan local](bilan.json) précise la taille des fichiers sur cette machine. La version de Blender du serveur de distribution peut modifier la compression des scènes.

### Des dalles qui suivent la mesure

Les limites BD TOPO sont transformées en Lambert-93. À l’intérieur de chaque contour, un histogramme des hauteurs IGN69 échantillonnées tous les mètres fait ressortir les niveaux dominants. Les bâtiments avec un faîtage continu ou un manque de données sont écartés du traitement par paliers. Les petites composantes résiduelles sont attribuées au niveau fiable le plus proche. La limite commune est simplifiée une seule fois puis découpée aux contours du bâtiment. Les coordonnées sont quantifiées au décimètre, ce qui ne donne pas une précision de mesure au décimètre.

Au campus Saint-Serge, la différence de niveau entre l’esplanade et la dalle basse nécessite un seuil local. Huit hauteurs ont été retenues sur cette emprise et cinq sur celle de Saint-Léonard. Leur limite commune est simplifiée avec une tolérance plus grande afin de réduire le crénelage aux décrochements. Ce sont les deux cas admis avec une proportion de cellules proches plus basse. Les [résultats par emprise](toits.json) distinguent les cellules effectivement comparées des cellules sans échantillon valide.

Sur 1 431 657 cellules testées dans les 565 emprises retenues, 1 367 747 se trouvent à moins de 70 cm de la hauteur reconstruite, soit 95,5 %. Le test réutilise la source qui a servi à la reconstruction. Il mesure la cohérence interne de cette sélection. Il ne valide pas les bâtiments écartés ni les changements survenus depuis la prise de vue.

La triangulation Blender passe de 126 918 à 25 792 triangles de couverture sur ces emprises. L’export des deux vues conserve les ressauts verticaux, repositionne les 3 358 supports et place les fenêtres des étages en retrait au-dessus du toit inférieur. Les terrasses restent sujettes aux approximations en bord de toit, près des gaines et des équipements de faible section.

### Ouvrir les fichiers

- Les six fichiers **Angers-bati** contiennent les volumes à l’échelle de la métropole. Leurs faces portent les identifiants IGN. Les dimensions sont dans le fichier JSON de l’archive.
- **Belle-Beille/Facades.blend** regroupe les [31 décors de façade](pans.json) exportés sur 29 identifiants, avec 20 540 triangles. La scène s’ouvre sur Bauné. Sélectionnez un objet par son nom dans le plan de scène et cadrez-le avec le point du pavé numérique. Les objets ont une origine verticale au sol local. Le moteur applique l’altitude du sol et le lettrage. Les axes Blender sont l’est, le nord et le haut. Les décors associés à l’ADEME, au musée du Génie et au pavillon de lettres prennent appui sur le parement de l’emprise adjacente. Les teintes et les répétitions de baies sont interprétées.
- **reperes.blend** et **Angers-50-styles.blend** restent des bibliothèques séparées. Dans les 50 familles courantes, les reliefs suivent aussi les travées du rez-de-chaussée, sauf sur les boutiques à devanture propre et les pans mitoyens. Les styles restent attribués par analogie.
- Les objets de sport et des deux parcs sont construits dans le moteur, à partir des [plans et inventaires](../sports/README.md). Ils ne sont pas intégrés aux six scènes de bâti.

### Reproduire les calculs

Depuis la racine du dépôt, restaurer le lot de base avec `bash outils/installer_atlas.sh`. Le catalogue de corrections est fourni. La régénération des six scènes ne nécessite pas les rasters bruts.

```bash
mkdir -p modeles
node outils/architecture/emprises.mjs | gzip -1 > modeles/tuiles.gz
blender -b --factory-startup --python-exit-code 1 -P outils/architecture/metropole.py -- modeles
blender -b --factory-startup --python-exit-code 1 -P outils/architecture/verifier.py -- modeles
blender -b --factory-startup --python-exit-code 1 -P outils/bellebeille/facades.py
node tests/bellebeille.mjs
node tests/architecture.mjs
node tests/reperes.mjs
```

Pour reconstruire aussi les corrections, disposer de 290 rasters MNS originaux de l’IGN à 1 m, en Lambert-93, nommés `x_y.tif` selon les clés des tuiles de l’export. Ces rasters intermédiaires ne sont pas inclus dans le ZIP. Les seuils ont été réglés sur ce millésime. Un MNS différent nécessite de revoir les comparaisons et les compteurs. Utiliser Python avec NumPy, Shapely 2.1, SciPy, Rasterio et pyproj. Les commandes suivantes remplacent les fichiers dérivés. Rejouer ensuite la construction des six scènes.

```bash
python3 outils/bellebeille/dalles.py modeles /chemin/vers/rasters
blender -b --factory-startup --python-exit-code 1 -P outils/bellebeille/nettoyer.py -- modeles
python3 outils/bellebeille/detail.py
blender -b --factory-startup --python-exit-code 1 -P outils/reperes/blender.py -- --scene
```

© IGN LiDAR HD, MNS, BD ORTHO et BD TOPO sous Licence Ouverte 2.0. © Contributeurs OpenStreetMap, ODbL 1.0. Les vues de la carte sont produites par le moteur de l’application. Les photographies d’observation restent accessibles chez leurs éditeurs respectifs.
