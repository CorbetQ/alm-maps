# Compiler les équipements sportifs

Les données de production sont déjà intégrées à `app/src/main/assets/atlas/sites-sportifs.js`. Les scripts ci-dessous servent à renouveler les sources. Ils utilisent Python 3.12 et Node 24, depuis la racine du dépôt. Prévoir un extrait PBF Pays de la Loire, les tuiles de l’application et un dossier temporaire hors du dépôt. Les images intermédiaires représentent environ 300 Mo.

## Régénérer les données

```bash
export RELEVES="$(mktemp -d)"
python -m pip install -r outils/sports/requirements.txt
python outils/sports/extraire.py /chemin/pays-de-la-loire-latest.osm.pbf
node outils/architecture/emprises.mjs | gzip > "$RELEVES/tuiles.gz"
python outils/sports/salles.py "$RELEVES/tuiles.gz"
python outils/sports/relecture.py
python outils/sports/exporter.py
node tests/sports.mjs
```

La commande de relecture exploite les URL du registre [vues.csv](../../docs/sports/vues.csv) et s’arrête si le contenu renvoyé diffère du fichier de référence. L’exporteur reproduit le croisement avec l’état disponible des services Data ES et BD TOPO. Il remplace le module d’implantations et les six CSV de contrôle. Les sources évoluent et une extraction récente peut donner des résultats différents.

Pour une nouvelle campagne, remplacer `relecture.py` par `sources.py` puis `appoint.py`, dans un dossier de travail vide. Le premier cadre les équipements du recensement national et recherche des prises de vue de rue. Le second complète les emprises restantes. La liste exacte des cadrages dépend des fichiers déjà réunis lors du calcul. Les emprises du premier passage sont réutilisées si le centre se trouve dans la nouvelle image. Contrôler les cadrages retenus, les conditions de réutilisation et les écarts de dénombrement avant de publier une nouvelle campagne.

## Structure et vérifications

- `contexte.py` reprend le repère local du moteur et les limites des communes. `atlas_local.py` contrôle les anciennes surfaces des tuiles de voirie.
- `geometry.py` interroge la couche `BDTOPO_V3:terrain_de_sport`. `construire.py` calcule axes, rapprochements, variantes et dimensions.
- `exporter.py` échantillonne les couleurs, oriente les tribunes et génère les registres de contrôle. Dans le module publié, chaque ligne d’aire contient l’identifiant, le modèle, le centre en mètres est et sud, l’angle en radians, la longueur et la largeur d’emprise, les dimensions du jeu, le nombre de couloirs, la teinte, la surface OSM et le tracé local.
- `sports-sol.js` peint les emprises et marquages. `sports.js` construit les volumes dans les deux scènes. `sports-eau.js` contient les profils particuliers de Tournesol et d’AquaVita. Les deux derniers modules comprennent des interprétations dessinées à partir des vues, indépendantes du renouvellement automatique.
- `tests/sports.mjs` vérifie les identifiants, les dimensions, les 29 communes, l’index spatial, les modes cartographiques, les calques 3D et la conservation des bâtiments sélectionnés. Il teste notamment le terrain de Kopa, l’anneau du lac de Maine, le bassin d’AquaVita et la coupole Tournesol.

Les photographies restent dans le dossier temporaire. Aucune clé d’API n’est nécessaire.
