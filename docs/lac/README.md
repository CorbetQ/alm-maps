# Lac de Maine · guide des données et limites

[Guide illustré complet](../versions/3.0.0-Lac-de-Maine.pdf) · [Saisons](saisons.md) · [Anjou](../lac-anjou.md) · [Guidage](../lac-mobilite.md) · [Irigo et crues](../lac-mobilites-eau.md)

## Explorer

- **Au fil du temps** utilise les tuiles de la [Géoplateforme IGN](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetCapabilities) © IGN. Centrer la carte principale sur la zone voulue avant d’ouvrir le comparateur. Les cartes d’état-major et les cinq séries photographiques partagent la projection Mercator. La plus récente reste à droite. Les identifiants, styles et matrices sont dans [Epoques.kt](../../app/src/main/java/fr/angersloire/carte/Epoques.kt). Les six séries ont été lues sur Angers au niveau 15, colonne 16333 et rangée 11462. La carte d’état-major s’arrête à ce niveau. L’IGN reçoit les indices des tuiles consultées. Le cache en mémoire limité à 60 images disparaît en quittant la comparaison. L’outil ne reconstitue pas les bâtiments de chaque époque.
- **Agenda et travaux** interroge [Info travaux](https://data.angers.fr/explore/dataset/info-travaux/) de la Ville d’Angers et [OpenAgenda via Opendatasoft](https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/) à l’ouverture, au changement de jour ou à la demande. Les événements affichés correspondent à une première séance à moins de 20 km du centre. Le périmètre peut dépasser les limites d’ALM ou ne pas atteindre certaines communes. La limite est de 100 lignes par source avant filtrage local des dates. Pas de garantie d’exhaustivité, notamment pour les marchés récurrents et les déviations. Les coordonnées de départ de la requête sont fixes. Le bouton Calendrier ouvre une proposition à confirmer dans l’application de l’utilisateur.
- **Fermetures** utilise uniquement les travaux publiés avec la mention « circulation interdite », sans « sauf », avec plage de temps active. L’option, désactivée initialement, exclut les tronçons à moins de 10 m du point indiqué pour les calculs voiture et vélo. Actualiser le jour courant avant de préparer le trajet. Seuls les points chargés dans l’heure sont utilisés. L’emprise réelle peut être différente. Une zone inondable ne constitue pas un arrêté de fermeture.

## Maquettes 3D

Les sept scènes de [maquettes.py](../../outils/lac/maquettes.py) sont originales et schématiques.

- [UCPA Angers IceParc](https://www.angers-iceparc.com/) fournit les dimensions des deux pistes. Les gradins, assises, lignes et dégagements sont indicatifs.
- [Le Domaine national du château d’Angers](https://www.chateau-angers.fr/visiter/visiteurs-en-situation-de-handicap) publie le plan d’orientation dans sa plaquette d’accessibilité. Les pièces ne sont pas levées. La cour et les remparts constituent deux vues pédagogiques.
- [Les Musées d’Angers](https://musees.angers.fr/lieux/musee-des-beaux-arts/index.html) décrivent les collections et le parcours des trois niveaux. Les volumes, objets et toiles servent à évoquer cet itinéraire. Les plans détaillés, les cheminements de sécurité et les autres sites attendent des relevés.

Le pilote de visite utilise une surface Android OpenGL ES 3 et un moteur C++ qui envoie les volumes en une commande instanciée. La géométrie est transférée à chaque changement de maquette. La vue ne se redessine qu’à la demande. Les 1 163 instances de la scène principale ont été contrôlées avec les deux shaders sous Chromium WebGL 2. Depuis la 3.0.1, un second moteur C++ calcule les triangles et la profondeur sur le processeur si OpenGL ES 3 est indisponible ou échoue. Un test de présence de la scène vérifie la dalle centrale après le transfert des volumes. Le mode compatible est aussi sélectionnable manuellement. Sur l’émulateur, le test inspecte les captures de deux scènes en excluant les commandes. La carte générale conserve son moteur, avec optimisation de la présélection des arbres, du cache et des chargements. Aucun gain global en images par seconde n’est déduit de ces essais.

Une migration Vulkan nécessiterait de comparer la gestion de surface, la disponibilité des pilotes, le coût des files de commandes et la mémoire des lots, notamment sur Android 8. Un seul appel de dessin par scène ne suffit pas à justifier un deuxième moteur natif. La suite du travail demande des essais thermiques et des mesures des temps de trame médians et au 95e centile sur plusieurs appareils avant toute migration de la carte.

## Détails communaux

Les deux APK utilisent le même identifiant et le certificat de Ralliement. L’édition légère s’appelle `ALC-Legere-3.0.0.apk`. Les anciennes versions identifient la complète par son préfixe habituel. La mise à jour intégrée à partir de la version 3.0.0 recherche l’édition installée.

La [liste embarquée](../../app/src/main/assets/packs.json) repose sur les 29 contours communaux avec une marge de 230 m, les coordonnées du moteur et le manifeste de l’atlas 1.1.0. Les tuiles hors emprise sont attribuées à la commune la plus proche. 707 fichiers de chaussée, de surface et de photographie disponibles représentent 75 332 314 octets avant conditionnement. Les données de base, itinéraires, POI, bâtiments et PDF restent dans les deux APK. Les fichiers téléchargés depuis la révision fixe de l’atlas sur GitHub sont contrôlés par longueur et SHA-256 avant renommage dans le stockage privé. Les 363 tuiles chevauchant plusieurs packs sont partagées. L’application interrompt le transfert si la page est fermée, puis réutilise les fichiers déjà validés lors de la reprise. La fonction de reprise fonctionne par fichier entier. Un changement de version de l’application nécessite toujours le téléchargement de son APK.

## Reproduire les contrôles

Depuis la racine, installer le lot comme dans le [README](../../README.md). Python 3.11 et Shapely 2 permettent de régénérer le catalogue. Le script de compilation native utilise Linux x86-64 et le NDK Android présent dans ANDROID_HOME/ndk. Les quatre ABI sont arm64-v8a, armeabi-v7a, x86 et x86_64.

```sh
python3 outils/lac/paquets.py
python3 outils/lac/maquettes.py
bash outils/lac/compiler.sh
python3 tests/lac.py
node tests/saisons.mjs
node tests/guidage.mjs
bash tests/Anjou.sh
bash tests/LacMobilite.sh
./gradlew :app:testDebugUnitTest :app:assembleRelease
```

Le contrôle de distribution compare les APK octet par octet pour chaque ressource commune, puis vérifie sur émulateur le passage depuis Le Mail, les principaux écrans et l’export PDF. Le certificat de distribution n’est pas nécessaire aux tests de développement.
