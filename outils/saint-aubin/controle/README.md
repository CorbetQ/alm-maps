# Reproduire le contrôle des hauteurs

Le dépôt doit contenir les données de la carte correspondant à la version étudiée dans `app/src/main/assets/atlas/data`. Utiliser Python 3, NumPy, Pillow avec libtiff, Shapely 2, pyproj, g++ 14, Node 22 ou plus récent et Blender 4.3 pour l’export éventuel. Exécuter depuis la racine du dépôt. Prévoir près de 4 Go d’espace libre pour le calcul complet. Les commandes de génération remplacent les produits dérivés de contrôle de la copie de travail.

```bash
node tests/controle-bati.mjs
node tests/bellebeille.mjs
node tests/architecture.mjs

base=outils/saint-aubin/controle
travail=$(mktemp -d)
mkdir "$travail/raw"
node outils/architecture/emprises.mjs | gzip > "$travail/tuiles.gz"
python "$base/rasters.py" "$travail/raw"
python "$base/mesures.py" "$travail" "$travail/raw" "$travail/tuiles.gz" -
python "$base/controle.py" "$travail" "$travail/raw" "$travail/tuiles.gz" -
python "$base/exporter.py" "$travail" -
node tests/controle-bati.mjs
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/metropole.py -- "$travail"
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/verifier.py -- "$travail"
```

Le téléchargement des 290 GeoTIFF est séquentiel. Les tuiles peuvent être fournies localement dans `raw`. Le script vérifie les empreintes des fichiers pour détecter les mises à jour du service IGN. Les caches pickle temporaires sont strictement locaux et produits par la commande précédente. Les scripts lisent les corrections Blender antérieures avant d’ajuster les altitudes. L’exporteur donne à Blender les décalages du même fichier `hauteurs-mns.bin` que le lecteur de carte.

L’argument `-` reprend uniquement les codes communaux du registre publié. Les hauteurs des bâtiments et les pixels sont relus dans les tuiles et les rasters. La campagne initiale employait un tableau NumPy indexé par identifiant BD TOPO, avec le rang de la commune ou 255 hors périmètre, et la liste des communes du service de découpage administratif. Le tableau provenait de l’inclusion du point sur la surface de chaque objet en service dans les limites communales. Le test Node relit les triangles avant et après correction sans recourir à ce tableau.

Consulter le [rapport par commune](../../../docs/saint-aubin/controle/) pour les critères de sélection et les limites.
