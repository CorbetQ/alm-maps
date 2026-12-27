# Angers Loire Carte

**1.0.0 · Ralliement** est la première édition Android de la carte des 29 communes d’Angers Loire Métropole. Son nom vient de la place du Ralliement, à Angers. Chaque version porte le nom d’un lieu emblématique, d’un quartier ou d’une commune de la métropole.

[Publications et téléchargements](https://github.com/CorbetQ/alm-maps/releases) · [Notes de Ralliement](versions/1.0.0.md) · [Compilations Android](https://github.com/CorbetQ/alm-maps/actions/workflows/android.yml)

## Utiliser l’application

Android 8.0 minimum. L’affichage natif fonctionne sans WebGL. Android System WebView à jour est nécessaire pour tester le mode WebGL optionnel. Ouvrir la publication et télécharger le fichier APK. Le ZIP de données sert à la compilation et les données sont déjà intégrées à l’APK.

Si la publication porte la mention **Pre-release**, l’APK d’essai utilise le paquet `fr.angersloire.carte.essai`. Il peut cohabiter avec le futur paquet de distribution `fr.angersloire.carte`. Les favoris de ces deux installations sont indépendants. Seule l’édition de distribution propose les mises à jour intégrées.

- **Explorer** pour trouver une adresse ou consulter les fiches des restaurants, parcs et commerces. Les horaires, prix et informations d’accessibilité dépendent des données disponibles.
- **Itinéraire** pour choisir un trajet à pied, à vélo, en voiture ou avec Irigo. Le départ peut être une adresse, le centre de la carte ou la position GPS.
- **Irigo** pour lire les prochains départs théoriques à proximité. Les retards et perturbations ne sont pas pris en compte.
- **Réglages** pour activer le contraste renforcé, l’agrandissement et les instructions vocales Android.

Le GPS ne démarre que sur demande et le suivi se suspend en arrière-plan. Le calcul des itinéraires et de la recherche s’effectue sur le téléphone. Les favoris sont conservés dans le stockage privé de l’application. Les liens externes et la consultation des publications GitHub nécessitent Internet.

## Contenu de la carte

Le moteur Android dessine les tuiles vectorielles locales en plan ou en relief stylisé. Le mode expérimental MapLibre GL JS peut être activé depuis les réglages pour une session. Les volumes des bâtiments suivent les emprises OpenStreetMap. Les hauteurs manquantes sont estimées à partir des étages ou du type de bâtiment. Les données couvrent aussi une petite marge autour de la métropole.

| Couche | Contenu de Ralliement |
| --- | ---: |
| Bâtiments | 184 008 |
| Objets de voirie, voies ferrées et cours d’eau linéaires | 80 962 |
| Arbres ponctuels | 22 960 |
| Graphe de déplacement | 116 030 nœuds et 153 550 tronçons |
| Recherche | 16 165 fiches et 93 432 repères d’adresse |
| Transport théorique | 37 lignes et 1 446 arrêts |

Cette édition est une reconstruction à partir de données ouvertes. Elle ne contient pas les maillages LiDAR, les visites illustrées, les véhicules animés ni les objets sur mesure de l’atlas privé V13. Les ponts et tunnels sont hiérarchisés en plan. La géométrie des carrefours et des bâtiments reste indicative.

## Compiler Ralliement

Utiliser JDK 17, Android SDK 35 avec Build Tools 35.0.0 et Gradle 8.10.2. Le module Android combine Kotlin 2.0.21, Jetpack Compose, Material 3 et une WebView locale limitée aux fichiers de la carte.

Depuis la racine du dépôt, après publication du lot de données, exécuter sous Linux les commandes suivantes.

```bash
gh release download v1.0.0 --repo CorbetQ/alm-maps --pattern '*-donnees.zip' --pattern '*-donnees.zip.sha256'
sha256sum --check Angers-Loire-Carte-1.0.0-donnees.zip.sha256
unzip -o Angers-Loire-Carte-1.0.0-donnees.zip -d app/src/main/assets
gradle :app:testDebugUnitTest :app:assembleDebug :app:assembleRelease
```

L’APK de test est générée dans `app/build/outputs/apk/debug/`. Le variant de distribution sort sans signature et doit être signé séparément. La branche de publication est `main`. Le tag Git est `v1.0.0` et le nom de version Android reste `1.0.0`.

### Actualiser les données

Le [workflow de préparation](.github/workflows/donnees.yml) génère quatre lots à partir des données disponibles au jour de son exécution. Il est également possible de les régénérer sous Ubuntu 24.04, avec Python 3.12 en environnement virtuel et Node.js avec npm. Prévoir plusieurs gigaoctets pour le PBF et les fichiers temporaires.

```bash
sudo apt-get install -y osmium-tool gdal-bin
python3 -m pip install 'osmium>=4,<5' 'shapely>=2.1,<3' requests
export DATA_DIR="$PWD/.data"
bash outils/generer_routes.sh
bash outils/generer_lieux.sh
bash outils/generer_irigo.sh
bash outils/generer_carte.sh
```

Les horaires et certaines assertions d’intégration sont propres aux données figées de Ralliement. Le contrôle `tests/carte.cjs` charge les tuiles hors connexion dans Chromium. Le script `tests/mobile.sh` vérifie le lancement de l’APK d’essai sur émulateur.

## Distribution

La signature de distribution repose sur le certificat public dont l’empreinte SHA-256 est `71e8552cd12a6eb7092f2b6fc9a17ae4c1efc1f0c3541704af2b70a3ae530ff7`. Les mises à jour devront conserver cette signature et augmenter le code de version Android. La compilation de distribution se fait sur une machine isolée et la signature s’effectue séparément. La branche de sauvegarde `signature-android` conserve le certificat public et le magasin PKCS12 chiffré. Conserver séparément le secret du dépôt dans un gestionnaire de mots de passe et faire une copie de la sauvegarde chiffrée.

## Attributions

- [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), données sous ODbL 1.0 via [Geofabrik](https://download.geofabrik.de/europe/france/pays-de-la-loire.html). Les bases dérivées OpenStreetMap sont disponibles dans le lot de données sous ODbL 1.0. [Détails du routage](ROUTES.md).
- [Base Adresse Nationale](https://adresse.data.gouv.fr/) et [API Découpage administratif](https://geo.api.gouv.fr/) sous Licence Ouverte 2.0. [Détails de l’annuaire](SOURCES_LIEUX.md).
- [Irigo](https://www.irigo.fr/) et Angers Loire Métropole, horaires GTFS. [Détails du calcul](IRIGO.md).
- [MapLibre GL JS](https://maplibre.org/) et Open Sans. Les textes de licence figurent dans le dossier `carte` du lot embarqué.
