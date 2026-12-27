# Lieux et recherche de proximité

L’annuaire fonctionne sur l’appareil, sans compte ni clé. La recherche ne transmet ni le texte saisi ni la position à un service distant. Les liens web ouvrent le navigateur uniquement à la demande. Les horaires, prix et contacts sont ceux d’un instantané. Vérifier les conditions auprès de l’établissement avant un déplacement.

## Génération publique sur GitHub Actions

Le script `outils/generer_lieux.sh` produit `app/src/main/assets/lieux.bin` au format ALC3. Il utilise exactement le même extrait régional et les mêmes communes que le générateur des itinéraires. La commande fonctionne sans catalogue photographique. Les volumes, établissements et horaires changent avec les mises à jour des sources. Le journal de chaque génération fournit son empreinte et ses comptes réels.

Depuis la racine du dépôt, avec Python 3.11 ou supérieur, curl et gzip, utiliser les commandes suivantes. Le premier appel est facultatif si les fichiers des parcours existent déjà dans `DATA_DIR`.

```sh
export DATA_DIR="$PWD/.data"
python3 -m pip install 'osmium>=4,<5' 'shapely>=2,<3'
bash outils/generer_routes.sh --sources-only
bash outils/generer_lieux.sh
python3 tests/PlacesCheck.py --territoire "$DATA_DIR/territoire.json"
```

La commande de génération exécute elle-même le contrôle Python. Le script cherche les établissements dans les polygones communaux en WGS 84, conserve les nœuds et choisit un point intérieur pour les surfaces si le centroïde est extérieur. Il utilise aussi les voies nommées pour compléter les adresses. L’application ouvre l’index depuis les ressources embarquées. Les photos et les visites de l’ancienne édition ne sont pas incluses dans cette reconstruction publique. Ni l’interface de recherche ni les fiches n’en ont besoin.

- Les numéros proviennent de la [Base Adresse Nationale, département 49](https://adresse.data.gouv.fr/data/ban/adresses/latest/csv/adresses-49.csv.gz). Si l’archive ne peut être téléchargée, le journal le signale et le générateur utilise les numéros et rues de l’extrait OpenStreetMap. Dans ce cas la couverture peut être moindre. Le point d’adresse ne garantit pas la position exacte d’une entrée. La recherche ne fabrique aucune adresse par interpolation.
- Pour compléter les renseignements d’accessibilité, placer l’export national [Acceslibre](https://www.data.gouv.fr/datasets/accessibilite-des-etablissements-recevant-du-public-erp-pour-les-personnes-en-situation-de-handicap) dans `$DATA_DIR/acceslibre.csv` ou définir `ACCESLIBRE_CSV`. Le rapprochement utilise un nom et une commune normalisés identiques et une distance maximale de 40 m. Les adresses communes sont vérifiées et les correspondances incompatibles identifiées sont exclues. Le registre est régénéré dans `outils/lieux-acces.csv`. En l’absence du CSV, le script conserve les indications de fauteuil d’OpenStreetMap lorsqu’elles sont présentes.
- Les tarifs et horaires officiels portent uniquement sur les lieux identifiés en amont à partir d’un identifiant OSM. Les informations en vigueur en décembre 2026 doivent être revues à chaque édition. Les références sont précisées ci-dessous. Quand aucun montant n’est disponible, une mention de gratuité ou de paiement n’est affichée que si la source l’indique.
- Pour lancer les tests du moteur Kotlin, définir `GRADLE_HOME` sur le répertoire de la distribution Gradle 8.10.2, utiliser JDK 17 ou 21 puis exécuter `bash tests/PlacesRun.sh`. Le contrôle du format s’exécute indépendamment de la JVM. Le paramètre complémentaire `--ban /chemin/adresses-49.csv.gz` permet au contrôle Python de confronter intégralement les coordonnées et identifiants au fichier BAN utilisé lors de la génération.

## Recherche

- Sans texte, les résultats sont triés par distance à vol d’oiseau autour de la position utilisée par l’interface. Les adresses de voie sont alors exclues, sauf sélection explicite de la catégorie. Un résultat proche peut nécessiter un détour, notamment de l’autre côté d’un cours d’eau.
- Les accents, ligatures, tirets, apostrophes et plusieurs abréviations courantes sont normalisés. Chercher par exemple « Gare St Laud », « 10 pl du Ralliement », « 107bis rue maréchal juin Angers », « resto pizza » ou « pharmacie ». Les noms commerciaux, catégories, types d’activité et communes complètent les libellés. La tolérance de frappe intervient quand il existe peu de résultats. Elle accepte une omission, un ajout, une substitution ou deux lettres contiguës inversées par mot de quatre caractères ou plus.
- « Accessibilité » retrouve les fiches documentées par Acceslibre lorsque cette source est activée. « Plain-pied », « rampe », « sanitaires adaptés » et « balise sonore » recherchent des caractéristiques précises. Une rampe peut être amovible. Une entrée de plain-pied ne garantit ni un parcours accessible dans tout le bâtiment ni un itinéraire sans obstacle. « PMR » peut aussi désigner une place de stationnement.
- Les numéros ne sont instanciés qu’à la demande. On conserve les suffixes et les noms des anciennes communes disponibles. Les favoris numérotés réutilisent l’identifiant BAN ou, à défaut, un identifiant dérivé des données OSM.
- Les deux sens d’un arrêt peuvent avoir des fiches distinctes. Les catégories reflètent le classement de la carte. Elles ne constituent pas un recensement exhaustif des établissements ouverts. L’absence de renseignement n’implique ni gratuité ni fermeture. Il n’y a pas de prédiction d’ouverture en temps réel.

## Origine et droits

Le fichier d’index combine plusieurs sources. La base dérivée d’OpenStreetMap est redistribuée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Les photographies, textes et illustrations conservent leurs licences propres. Les références et les dates distinguent le millésime des données de la date de consultation.

| Contenu | Source | Sélection |
|---|---|---|
| Établissements et équipements | © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), extrait [Geofabrik Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html), ODbL 1.0 | Nœuds et surfaces dans les limites communales. Exclusion des accès privés et des locaux signalés vacants dans le filtre général. |
| Communes | [API Découpage administratif](https://geo.api.gouv.fr/), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) | Codes INSEE, limites et centres des communes de la métropole. |
| Numéros et voies | [Base Adresse Nationale](https://adresse.data.gouv.fr/), Licence Ouverte 2.0 | Filtrage par code INSEE et complément par les voies OSM. |
| Accès | [Acceslibre, établissements recevant du public](https://acceslibre.beta.gouv.fr/), Licence Ouverte 2.0 | Export facultatif lors de la génération publique. |

Pour les indications ci-dessous, les informations des gestionnaires consultées le 27 décembre 2026 priment sur les mentions OSM contradictoires. Les règles datées sont conservées dans la fonction `official` du générateur.

- [Château d’Angers, informations pratiques](https://www.chateau-angers.fr/visiter/informations-pratiques). Tarif individuel 2026 selon la saison. Le prix 2027 reste à confirmer.
- [Tarifs](https://musees.angers.fr/infos-pratiques/tarifs/index.html) et [horaires](https://musees.angers.fr/infos-pratiques/horaires/index.html) des Musées d’Angers. Six établissements, dont les conditions particulières du musée Pincé et la fermeture temporaire du musée-château de Villevêque.
- [Terra Botanica, tarifs 2027](https://www.terrabotanica.fr/tarifs-du-parc/). Sélection des billets datés d’une journée, hors journée végétale.
- [Ville d’Angers](https://www.angers.fr/). Jardin des Plantes, arboretum, parc du Hutreau, jardin du Mail, parc Balzac et lac de Maine.

## Rejeu historique avec un atlas complet

Le mode historique séparé suppose un dossier d’atlas contenant `data/territoire.json`, `data/visites.json`, `data/places.json`, `data/enrichissement.json`, `data/credits.json`, `data/rues.json` et leurs images. Les 260 visites et les 82 visuels photographiques ou aériens de l’édition de référence ne s’appliquent qu’à ce mode. Les auteurs et licences de ces médias doivent être conservés. Les tests de comptage historique sont conditionnés à la présence du catalogue.

```sh
python3 outils/lieux_extraire.py region.osm.pbf app/src/main/assets/atlas extrait-angers.json.gz
python3 outils/lieux.py app/src/main/assets/atlas extrait-angers.json.gz adresses-49.csv.gz \
  --acces acceslibre.csv --registre outils/lieux-acces.csv
python3 tests/PlacesCheck.py
```

Les valeurs suivantes identifient les sources historiques du 25 et 26 décembre 2026. Elles ne sont pas les empreintes des futures éditions.

| Fichier historique | SHA-256 |
|---|---|
| Extrait régional OSM | `15e8bc7c2cc7e58a413c1a39cd97fe5c3acbccf08511dd889f9d4b1f49dc50f4` |
| BAN compressée | `fce4b0c1d025b5e478ad8dbc1db45c27fe9d010a3af5ab9279d463a392e01513` |
| CSV national Acceslibre | `94a9eb5de502a52d5b1f17f17dfe538673c4214863c5327c7e450377450db042` |
| Annuaire de référence | `163abfdf04d396980aa030c7760d1418591c724d115190dfee460e37e1892ffc` |
