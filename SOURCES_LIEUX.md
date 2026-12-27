# Lieux et recherche de proximité

L’annuaire fonctionne sur l’appareil, sans compte ni clé. La recherche ne transmet ni le texte saisi ni la position à un service distant. Les liens web ouvrent le navigateur uniquement à la demande. Les horaires, prix et contacts sont ceux d’un instantané de décembre 2026. Vérifier les conditions auprès de l’établissement avant un déplacement.

## Périmètre vérifié

Le fichier `app/src/main/assets/lieux.bin` contient 16 071 fiches, dont 8 574 hors catégorie Adresses, et un index séparé de 93 432 repères numérotés. Une fiche peut correspondre à un commerce, à un arrêt, à un équipement, à une voie ou à une partie d’un site. Les deux sens d’un arrêt peuvent avoir des fiches distinctes. Les catégories reflètent le classement de la carte. Elles ne constituent pas un recensement exhaustif des établissements ouverts.

| Catégorie | Fiches | Catégorie | Fiches |
|---|---:|---|---:|
| Restaurants | 516 | Cafés | 226 |
| Commerces | 2 205 | Parcs | 223 |
| Culture | 300 | Patrimoine | 296 |
| Loisirs | 657 | Transports | 1 781 |
| Santé | 526 | Services | 1 755 |
| Hébergement | 89 | Adresses | 7 497 |

Les 260 visites en 3D comportent chacune une illustration disponible hors ligne. Les 82 fiches du premier catalogue reprennent leurs visuels photographiques ou aériens, les autres proposent un rendu du modèle. Pour 25 sites, la destination est une entrée documentée dans l’atlas. Le point de départ de la visite reste celui du modèle.

2 620 fiches comportent une indication horaire, 2 148 un lien et 1 921 un numéro de téléphone. Les 287 mentions tarifaires comprennent 187 gratuités déclarées dans OpenStreetMap, 85 accès déclarés payants sans montant et 15 montants ou conditions d’accès. L’absence de renseignement n’implique ni gratuité ni fermeture. Les éventuels horaires saisonniers ou exceptionnels font partie de la fiche. Il n’y a pas de prédiction d’ouverture en temps réel. Les prix de restauration et les menus ne sont pas déduits de la catégorie du lieu.

## Recherche

- Sans texte, les résultats sont triés par distance à vol d’oiseau autour de la position utilisée par l’interface. Les adresses de voie sont alors exclues, sauf sélection explicite de la catégorie. Un résultat proche peut nécessiter un détour, notamment de l’autre côté d’un cours d’eau.
- Les accents, ligatures, tirets, apostrophes et plusieurs abréviations courantes sont normalisés. Chercher par exemple « Gare St Laud », « 10 pl du Ralliement », « 107bis rue maréchal juin Angers », « resto pizza » ou « pharmacie ». Les noms commerciaux, catégories, types d’activité et communes complètent les libellés. La tolérance de frappe intervient quand il existe peu de résultats. Elle accepte une omission, un ajout, une substitution ou deux lettres contiguës inversées par mot de quatre caractères ou plus.
- « Accessibilité » retrouve les fiches documentées par Acceslibre. « Plain-pied », « rampe », « sanitaires adaptés » et « balise sonore » recherchent des caractéristiques précises. Une rampe peut être amovible. Une entrée de plain-pied ne garantit ni un parcours accessible dans tout le bâtiment ni un itinéraire sans obstacle. « PMR » peut aussi désigner une place de stationnement. Les précisions se trouvent dans la fiche.
- Les numéros BAN ne sont instanciés qu’à la demande. Les repères du millésime retenu dans ces 29 communes ont le type « segment ». Leur position sur la voie peut être décalée de l’entrée réelle. On conserve les suffixes et les noms des anciennes communes disponibles. Les favoris numérotés réutilisent l’identifiant BAN complet. Une recherche de numéro ne fabrique aucune adresse par interpolation.

## Origine et droits

Le fichier d’index combine plusieurs sources. La base dérivée d’OpenStreetMap est redistribuée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Les photographies, textes et illustrations conservent leurs licences propres. Les références et les dates distinguent le millésime des données de la date de consultation.

| Contenu | Source | Sélection |
|---|---|---|
| Établissements et équipements | © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), extrait [Geofabrik Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html), 25 décembre 2026 à 21 h 21 UTC, ODbL 1.0 | Nœuds et surfaces dans les limites communales simplifiées de l’atlas. Point intérieur si le centroïde est extérieur. Exclusion des accès privés et des locaux signalés vacants dans le filtre général. Les visites patrimoniales préexistantes restent consultables, y compris les domaines privés. |
| Numéros et voies | [Base Adresse Nationale, département 49](https://adresse.data.gouv.fr/data/ban/adresses/latest/csv/adresses-49.csv.gz), 25 décembre 2026, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) | 29 codes INSEE de la métropole, 6 024 identifiants de voie. Complément des rues du modèle. Coordonnées WGS 84. |
| Accès | [Acceslibre, établissements recevant du public](https://www.data.gouv.fr/datasets/accessibilite-des-etablissements-recevant-du-public-erp-pour-les-personnes-en-situation-de-handicap), export du 26 décembre 2026, Licence Ouverte 2.0 | 295 rapprochements complémentaires à 16 fiches de l’atlas. Nom et commune normalisés identiques, distance maximale de 40 m, vérification des adresses communes et exclusion des correspondances multiples ou incompatibles identifiées. Chaque lien figure dans [le registre](outils/lieux-acces.csv). |
| Visites et images | [Catalogue V13](app/src/main/assets/atlas/data/visites.json), [crédits des 82 visuels](app/src/main/assets/atlas/data/credits.json), [méthode d’accès](app/src/main/assets/atlas/data/acces.md) | Photos Wikimedia Commons et orthophotographies IGN déjà intégrées à la V13. Le champ `photo` est relatif à la racine de l’atlas embarqué. Les crédits individuels donnent les auteurs, URL originales et licences. |

Pour les indications ci-dessous, les informations des gestionnaires consultées le 27 décembre 2026 priment sur les mentions OSM contradictoires. Les règles datées sont conservées dans la fonction `official` du générateur et doivent être revues à chaque édition.

- [Château d’Angers, informations pratiques](https://www.chateau-angers.fr/visiter/informations-pratiques). Tarif individuel 2026 selon la saison. Le prix 2027 reste à confirmer.
- [Tarifs](https://musees.angers.fr/infos-pratiques/tarifs/index.html) et [horaires](https://musees.angers.fr/infos-pratiques/horaires/index.html) des Musées d’Angers. Six établissements, dont les conditions particulières du musée Pincé et la fermeture temporaire du musée-château de Villevêque.
- [Terra Botanica, tarifs 2027](https://www.terrabotanica.fr/tarifs-du-parc/). Sélection des billets datés d’une journée, hors journée végétale.
- Ville d’Angers. Les six pages reliées depuis le [catalogue](app/src/main/assets/atlas/data/places.json) documentent le jardin des Plantes, l’arboretum, le parc du Hutreau, le jardin du Mail, le parc Balzac et le lac de Maine. Les horaires du jardin des Plantes proviennent de la Ville, plus précise que le calendrier OSM sur la fin du mois de mars.

## Rejouer les vérifications

Depuis la racine du projet, avec JDK 17 ou 21, les bibliothèques de la distribution Gradle 8.10.2 et Python 3.11 ou supérieur, définir `GRADLE_HOME` sur le répertoire de cette distribution puis exécuter les commandes suivantes.

```sh
bash tests/PlacesRun.sh
python3 tests/PlacesCheck.py
python3 tests/PlacesCheck.py --ban /chemin/adresses-49.csv.gz
```

[Journal Kotlin](tests/Places.log) et [journal de contrôle indépendant](tests/PlacesCheck.log). Le test JVM utilise le véritable lecteur de l’application et ses données sous un plafond de 54 Mio pour le tas de la JVM de test. Il couvre 29 communes et 13 sélections de catégorie, ainsi que les adresses, les fautes de frappe, les favoris, les visites, les champs pratiques, les critères d’accessibilité et le rejet d’un fichier tronqué. Cette mesure ne qualifie pas la mémoire ou la vitesse d’un téléphone. Le contrôle Python indépendant relit le format binaire, les images, les correspondances et, si le fichier original est indiqué, l’intégralité des 93 432 identifiants et de leurs coordonnées.

## Reconstituer les données

L’étape facultative de génération s’effectue hors téléphone avec Python, Pyosmium et Shapely 2. Les exports originaux volumineux ne sont pas inclus dans le projet. Un nouvel export peut donner des nombres, des identifiants et des emplacements différents. Conserver les anciens témoins et comparer avant de réviser les assertions.

```sh
python3 outils/lieux_extraire.py region.osm.pbf app/src/main/assets/atlas extrait-angers.json.gz
python3 outils/lieux.py app/src/main/assets/atlas extrait-angers.json.gz adresses-49.csv.gz \
  --acces acceslibre.csv --registre outils/lieux-acces.csv
```

| Fichier | SHA-256 |
|---|---|
| Extrait régional OSM | `15e8bc7c2cc7e58a413c1a39cd97fe5c3acbccf08511dd889f9d4b1f49dc50f4` |
| BAN compressée | `fce4b0c1d025b5e478ad8dbc1db45c27fe9d010a3af5ab9279d463a392e01513` |
| CSV national Acceslibre | `94a9eb5de502a52d5b1f17f17dfe538673c4214863c5327c7e450377450db042` |
| Annuaire livré | `163abfdf04d396980aa030c7760d1418591c724d115190dfee460e37e1892ffc` |

