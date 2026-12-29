# Angers Loire Carte

[Installer la version 4.5.0](https://github.com/CorbetQ/alm-maps/releases/download/v4.5.0/Angers-Loire-Carte-4.5.0.apk) · [Édition légère](https://github.com/CorbetQ/alm-maps/releases/download/v4.5.0/ALC-Legere-4.5.0.apk) · [Notes de version](versions/4.5.0.md) · [33 rapports en PDF](docs/README.md) · [Toutes les versions](https://github.com/CorbetQ/alm-maps/releases)

Application Android pour les 29 communes d’Angers Loire Métropole. L’APK complète contient le moteur graphique de l’atlas V13, les visites, les données de navigation et un plan de secours natif. Aucun compte n’est nécessaire. La carte, l’annuaire et les calculs d’itinéraires fonctionnent hors ligne.

## Pont de Verdun 4.5.0 · Les liaisons historiques

[Rapport illustré](docs/versions/4.5.0-Pont-de-Verdun.pdf) · [Dossiers des 29 communes](versions/controles/Epoques/Reprises/) · [Nouvelles archives de 1925](versions/controles/Epoques/Extension1925.md)

Dans le voyage temporel, comparez le chemin de Vrigné avant le remblai de l’A11, les voies du Petit Anjou à Pruniers et le parvis de Saint-Laud en 1925. La couverture par les vols proches de 1925 atteint 31,58 % du territoire. Les dates, les volumes et les voies reconstitués gardent une part d’interprétation.

## Tapisserie de l’Apocalypse 4.0.0 · Au fil du temps

[Guide de visite en PDF](docs/versions/4.0.0-Tapisserie-de-l-Apocalypse.pdf) · [Comparer 60 points de vue hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v4.0.0/Angers-Loire-Carte-4.0.0-Comparateur.html) · [Sources et contrôles](versions/controles/Epoques/)

Ouvrez **Réglages → Au fil du temps**. Partez du [Ralliement en 1925](versions/controles/Epoques/1925.md), puis utilisez **Balade** pour descendre dans la rue ou **Comparer** pour explorer deux dates. **Archives → Les 29 communes** permet de sélectionner directement sept époques pour chaque repère. Dans **Trains et tramways**, filtrez les trajets et les gares. **Plans IGN** donne accès aux documents et à leurs dates réelles.

Les reconstitutions mêlent relevés, photographies et estimations. Les clichés de 1923 et 1926 couvrent 28,2 % du territoire après calage. La rubrique **Rapports de version** résume les limites et donne accès aux 32 PDF hors ligne.

## Monplaisir 3.5.0 · la carte et la promenade

[Rapport PDF](docs/versions/3.5.0-Monplaisir.pdf) · [Essais et mesures](versions/controles/Monplaisir-35/) · [Comparateur interactif à télécharger](https://github.com/CorbetQ/alm-maps/releases/download/v3.5.0/Angers-Loire-Carte-3.5.0-Comparateur.html)

La promenade peut envoyer ses images Vulkan directement à l’écran sur Android. Pour revenir au rendu de référence, ouvrez **Réglages → Affichage de la carte → Accélération Vulkan**. Le choix du moteur est conservé. Les deux éditions partagent le même certificat. Installez une seule des deux, par-dessus la version stable précédente.

Les calculs de navigation, la recherche, la caméra, le terrain, les profils du bâti et le rendu logiciel utilisent C++ via le NDK ou WebAssembly. Kotlin et Jetpack Compose gèrent l’interface et les services Android. La carte détaillée utilise encore la WebView et JavaScript pour assembler les couches et les scènes, avec des solutions de repli quand un module est indisponible.

### Archives des essais de Monplaisir

[Monplaisir 3.1.0-alpha03](versions/controles/Monplaisir-3/) · [Rapport PDF](docs/Monplaisir-alpha03.pdf) · [Compilation et essais](versions/controles/Monplaisir-3/Protocole.md)

Cette édition utilise le C++ pour les itinéraires et le guidage, l’annuaire, les tuiles hors ligne, les données Irigo et les crues. Le rendu associe les bibliothèques Android à des modules C++ WebAssembly, à JavaScript et à Compose. La promenade peut présenter directement les images Vulkan sur Android.

[Essais Android de la deuxième alpha](versions/controles/Monplaisir-2/) · [Rapport illustré en PDF](docs/Monplaisir-alpha02.pdf) · [Refaire les mesures](versions/controles/Monplaisir-2/Protocole.md)

Pour comparer les deux moteurs dans l’application de laboratoire, ouvrir **Réglages → Affichage de la carte → Comparer WebGL et Vulkan**. La carte reste hybride. Le choix du moteur de promenade tient compte des chronos et des écarts de couleur sur deux scènes.


[Comparer les six vues et les 29 centres communaux](versions/controles/Monplaisir/Comparateur.html) · [Mesures, captures et limites](versions/controles/Monplaisir/README.md)

Cette branche permet d’essayer le moteur C++ dans une application Android séparée. Le survol compare le temps et la fidélité des moteurs avant de choisir celui à conserver. Les résultats Linux ne préjugent pas de la fluidité sur téléphone.

## Saint-Serge · le correctif des visites 3D

[Notes de version](versions/3.0.1.md) · [Rapport](docs/versions/3.0.1-Saint-Serge.pdf)

Les maquettes bénéficient d’un second moteur de rendu C++ qui dessine les scènes directement sur le processeur. Il est actif sur émulateur et sur les appareils où l’initialisation ou le contrôle visuel du moteur graphique échoue. Vous pouvez aussi l’activer depuis les visites.

## Lac de Maine · guide de prise en main

[Édition légère](https://github.com/CorbetQ/alm-maps/releases/download/v3.0.1/ALC-Legere-3.0.1.apk) · [Rapport illustré](docs/versions/3.0.0-Lac-de-Maine.pdf) · [Méthode et contrôles](docs/lac/README.md)

Dans **Explorer**, demandez un circuit à Anjou, comparez deux époques ou faites pivoter les maquettes. Les saisons sont dans **Affichage**. Le **Trajet** propose des profils et un assistant Irigo. L’édition légère conserve la carte de base et télécharge les détails depuis **Réglages → Cartes hors ligne**.

## Le Mail · façades et rues en 3D

[Rapport illustré](docs/versions/2.9.0-Le-Mail.pdf) · [Comparateur hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.9.0/Angers-Loire-Carte-2.9.0-Comparateur.html) · [Résultats et sources](docs/mail/README.md)

Survolez l’église de Saint-Léger-de-Linières en inclinant la carte. Les noms cherchent une place sur l’axe visible de leur rue. Passez en promenade rue du Mail pour examiner les menuiseries. Les 50 styles sont enrichis à partir de clichés de rue. Les registres distinguent les mesures individuelles des finitions déduites d’une famille de bâtiments.

## Les Ardoisières · architecture et voirie des 29 communes

[Rapport de 38 pages](docs/versions/2.8.0-Les-Ardoisieres.pdf) · [Comparer hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.8.0/Angers-Loire-Carte-2.8.0-Comparateur.html) · [Maquettes Blender](https://github.com/CorbetQ/alm-maps/releases/download/v2.8.0/Angers-Loire-Carte-2.8.0-Blender.zip)

[Norme du projet](docs/ardoisieres/README.md) · [Résultats par commune](docs/ardoisieres/communes.csv) · [Planche des neuf matériaux](docs/ardoise/Parements.png) · [Chaussées et franchissements](docs/ardoisieres/voirie.md)

[Les 29 communes en promenade, de jour et de nuit](versions/controles/Ardoisieres/Promenades.pdf) · [Clocher de Saint-Léger-des-Bois avant et après](versions/controles/Ardoisieres/Lavoir.md) · [Essais de rotation et de rendu](versions/controles/Ardoisieres/README.md)

Zoomez sur la [rue du Mail](versions/controles/Ardoisieres/Angers.jpg), observez la place de l’Église à Béhuard ou suivez la rue Louis Pasteur à Trélazé. La carte et les six scènes d’enveloppes Blender partagent les motifs des matériaux. Une scène complémentaire regroupe les 4 135 toitures admissibles au calcul des versants. La bibliothèque de styles reste une interprétation pour les sites sans façade relevée.

Le comparateur contient une paire de vues par commune et sept cadrages supplémentaires. Téléchargez le fichier HTML et ouvrez-le dans votre navigateur. L’index du PDF permet aussi de rejoindre chaque commune directement.

## Loire · les rames, les rivières et les crues

[Rapport illustré](docs/versions/2.7.0-Loire.pdf) · [Suivi Irigo](docs/loire/irigo.md) · [Mesures de fluidité](docs/loire/performance.md) · [Données hydrologiques](docs/loire/crues.md)

[Atlas PDF des 23 scénarios de crue](versions/controles/Loire/Atlas-des-crues.pdf) · [Captures du test Android](versions/controles/Loire/Controle-Android.jpg) · [Vérifications](versions/controles/Loire/README.md)

Ouvrez **Irigo** sur la carte pour choisir une rame. Déplacez le plan librement, puis appuyez sur la cible pour reprendre le suivi. L’application consulte les positions toutes les 15 secondes et signale les passages à la simulation.

Dans **Couches et commandes → Rivières et crues**, consultez les relevés des dix stations et explorez les 23 scénarios de la Maine et de la Loire. Les contours indiquent des emprises potentielles. Pour les consignes de sécurité, consultez [Vigicrues](https://www.vigicrues.gouv.fr/) et les autorités locales.

Le fond des cours d’eau illustre les rives et l’occurrence historique de l’eau. Source: EC JRC/Google, Global Surface Water v1.4, 1984–2021. Les couleurs ne donnent aucune profondeur navigable.

## Maine · les voies sur berge et les 29 communes

[Rapport illustré](docs/versions/2.6.0-Maine.pdf) · [Comparer hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.6.0/Angers-Loire-Carte-2.6.0-Comparateur.html) · [Audit du réseau](docs/maine/README.md)

[Les cinq scènes des berges](versions/controles/Maine/Berges.pdf) · [Les 29 communes en images](versions/controles/Maine/Communes.pdf) · [38 secteurs examinés](versions/controles/Maine/Reperes.pdf) · [Captures Android](versions/controles/Maine/06-android.jpg) · [Contrôles](versions/controles/Maine/README.md)

Sur la carte, ouvrez **Réglages** à droite de la recherche. Choisissez **Système**, **Clair** ou **Sombre**. Dans **Couches et commandes**, **Jour** et **Nuit** restent prioritaires sur le réglage automatique de la carte. Pour examiner les raccordements, comparez le giratoire Jean-Moulin, le quai Félix-Faure et le pont de la Basse-Chaîne aux mêmes points de vue dans les deux versions.

## Grand-Maine · des rues aux passages souterrains

[Rapport illustré](docs/versions/2.5.0-Grand-Maine.pdf) · [Comparer hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.5.0/Angers-Loire-Carte-2.5.0-Comparateur.html) · [Inventaires et sources](docs/rocade/README.md)

[Les 29 communes en images](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Grand-Maine/Communes.pdf) · [Registre consultable par rue](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Grand-Maine/Registre.zip) · [Contrôles des carrefours et des marquages](versions/controles/Grand-Maine/README.md)

Survolez l’échangeur de Beaucouzé, puis ouvrez le mode Promenade à l’entrée du tunnel d’Avrillé. La carte partage le dessin des raccords entre les vues. Les [photographies annotées](docs/rocade/photos.md) et les [contrôles des ouvrages](docs/rocade/ouvrages.md) précisent où la signalisation reste estimée.

## AquaVita · des voies rapides aux toitures

[Rapport illustré](docs/versions/2.4.0-AquaVita.pdf) · [Comparer hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.4.0/Angers-Loire-Carte-2.4.0-Comparateur.html) · [Scènes Blender](https://github.com/CorbetQ/alm-maps/releases/download/v2.4.0/Angers-Loire-Carte-2.4.0-Blender.zip)

[Les 67 maquettes face aux vues aériennes](versions/controles/AquaVita/) · [Cahier de 68 pages](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/AquaVita/Angers-Loire-Carte-2.4.0-67-variantes.pdf)

Cherchez **AquaVita**, puis remontez vers le dépôt de tramway pour voir les raccords de l’A11. Le [réseau rapide](docs/aquavita/voirie.md) et les [ouvrages](docs/aquavita/ouvrages.md) partagent leurs sections aux jonctions. Le [terrain IGN](docs/aquavita/terrain.md) utilise des pas de 5, 2 et 1 m.

Les [67 variantes](docs/aquavita/variantes.md) incluent 41 bâtiments de la BD TOPO et 26 formes supplémentaires. Les [7 714 autres enveloppes](docs/aquavita/volumes.md) restent en majorité des estimations. Les documents distinguent les mesures des hypothèses et précisent les limites des photographies.

## Saint-Aubin · architecture et navigation

[Rapport illustré](docs/versions/2.3.0-Saint-Aubin.pdf) · [Dix interfaces à comparer hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.3.0/Angers-Loire-Carte-2.3.0-Interfaces.html) · [Sources et relevés](docs/saint-aubin/) · [Fichiers Blender](https://github.com/CorbetQ/alm-maps/releases/download/v2.3.0/Angers-Loire-Carte-2.3.0-Blender.zip)

Dans **Explorer → Architecture en 3D**, choisissez l’IceParc, Arborescence, Métamorphose ou les Kalouguine. Touchez **Voir le bâtiment en 3D** pour cadrer le modèle. Les quatre sites figurent aussi dans la recherche et les favoris.

La nouvelle interface **Rives** place la recherche et les réglages au bas de la carte en portrait. La rotation et le nord restent en haut à droite. Les neuf autres pistes de la galerie sont des propositions graphiques.

[Registre interactif et vues avant/après, ZIP de 14 Mo](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-registre.zip) · [Les dix interfaces sur une seule image](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-galerie.jpg)

## Se repérer

Faites glisser la carte avec un doigt. Pincez et tournez avec deux doigts, ou utilisez les boutons autour de la boussole. La boussole remet le nord en haut. Choisissez la commune, le plan 2D ou la vue 3D, puis ouvrez **Promenade** pour descendre dans la rue. **Atlas complet** donne accès aux outils du jumeau numérique. Dans les couches, activez le relief, les toits, la vue aérienne locale ou la coupe des tunnels. Les éléments fins apparaissent en se rapprochant.

Android 8 minimum. La vue détaillée utilise Android System WebView 105 ou plus récent et des fichiers locaux. En cas d’indisponibilité ou de démarrage incomplet, un plan vectoriel natif permet de continuer à naviguer. Utilisez **Carte détaillée** pour relancer le moteur. Le mode allégé peut aussi être choisi dans les réglages.

## Lumière, météo et tramways

- **Couches et commandes → Lumière et météo** permet de choisir Auto, Jour ou Nuit. Le soleil est calculé localement. Les lampadaires, les fenêtres et les phares des tramways s’allument progressivement. Le plan de secours ne reproduit pas ces effets.
- Quand la météo locale est activée, l’application interroge [Open-Meteo](https://open-meteo.com/) pour le centre de la commune du GPS ou, à défaut, de la carte. La position GPS précise reste sur l’appareil. Les conditions sont des estimations actualisées toutes les quinze minutes au premier plan. La dernière estimation reste utilisable pendant au plus 90 minutes. Données météo sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Dans **Irigo → Suivre une rame**, sélectionnez une ligne puis une fiche. Les relevés Irigo de moins de 90 secondes proviennent du flux GTFS-RT. En l’absence de relevés ou si vous les désactivez, la carte signale le passage à la simulation GTFS. Le suivi s’interrompt lors d’un changement de source. Les plafonds simulés dépendent des courbes et des indications disponibles sur 16 tracés OSM. Les consignes internes d’Irigo restent inconnues. Voir la [méthode et ses limites](app/src/main/assets/atlas/tram/confluences.md) et les [relevés du mobilier](docs/mobilier.md).

## Belle-Beille · bâtiments et terrains de sport

[Rapport illustré](docs/versions/2.2.0-Belle-Beille.pdf) · [Comparateur hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.2.0/Angers-Loire-Carte-2.2.0-Comparateur.html) · [Scènes Blender](https://github.com/CorbetQ/alm-maps/releases/download/v2.2.0/Angers-Loire-Carte-2.2.0-Blender.zip)

Le [carnet de Belle-Beille](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Belle-Beille-2.2.0-carnet.pdf) rassemble les 26 vues avant et après, les orthophotographies IGN et les liens vers les photographies. Cette annexe de 30 pages se télécharge en ligne. Les [mesures sur sept sites remodelés](https://github.com/CorbetQ/alm-maps/tree/main/versions/controles/mesures-2.2.0) comparent les deux versions complètes.

Cherchez **Bauné** et tournez autour de la mairie pour voir son horloge. Au **stade Raymond-Kopa**, inclinez la carte au-dessus des gradins. Au **lac de Maine**, rapprochez-vous de la piste. Les [mesures de toiture et les façades](docs/bellebeille/README.md), les [références des 26 lieux](docs/observations/README.md), l’[inventaire sportif](docs/sports/README.md) et les [essais de performance](docs/performances/README.md) détaillent le travail et ses limites.

## Maison d’Adam · architecture et tramway

Les [50 styles](docs/architecture/styles.md) sont inspirés de photos de rue d’Angers Loire Métropole. Le type d’un bâtiment ordinaire est estimé par analogie. Ouvrez **Atlas complet** et touchez un bâtiment pour le consulter. Consultez la [méthode Blender](docs/architecture/README.md), les [relevés des trois lignes](docs/troncons) et les [sites détaillés](docs/reperes). Le [carnet en PDF](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Maison-d-Adam-2.2.0-reperes.pdf) rassemble les 243 fiches illustrées et leurs sources.

## Couverture et limites

L’atlas comprend 157 628 maillages de toiture sur 165 383 objets bâtis, 260 visites et 169 panoramas. Les formes sont mesurées ou reconstruites à partir des sources locales. Le dessin des matériaux et les détails de façade sont illustratifs. L’annuaire recense 16 071 fiches, 93 432 repères numérotés et 2 620 fiches avec horaires. Vérifiez les conditions d’accès auprès de l’établissement. Le calendrier Irigo couvre le 10 décembre 2026 au 21 février 2027. Les itinéraires utilisent des horaires théoriques. Les positions récentes sont réservées au suivi des rames. Les itinéraires et le GPS nécessitent de tenir compte des conditions réelles.

La localisation est facultative et s’arrête en arrière-plan. Les favoris et préférences restent sur l’appareil. Les liens externes et la recherche explicite d’une mise à jour utilisent le réseau. Les services Android de localisation et de synthèse vocale dépendent du fournisseur configuré.

## Rapports de version

Ouvrez **Réglages → Rapports de version** pour retrouver les [dix-huit rapports Android et les treize archives de l’atlas](docs/README.md). Utilisez **Télécharger** pour enregistrer le PDF dans un dossier choisi ou **Ouvrir** pour le lire avec un lecteur PDF. Les fichiers sont inclus dans l’application. Le [rapport de Maison d’Adam](docs/versions/2.2.0-Maison-d-Adam.pdf), le [rapport de Confluences](docs/versions/2.0.0-Confluences.pdf), le [guide de Saint-Serge](docs/versions/1.2.0-Saint-Serge.pdf) et l’[audit de La Doutre](docs/Audit-La-Doutre.pdf) sont également consultables sur GitHub.

## Compiler Monplaisir

JDK 17, Android SDK 35, outils 35.0.0, Gradle 8.10.2 et Python 3.11 ou plus récent. Sur un clone Git propre, depuis la racine du projet, exécutez les commandes suivantes.

```sh
bash outils/installer_atlas.sh
# Linux avec NDK installé dans $ANDROID_HOME/ndk pour le pilote des visites 3D
bash outils/lac/compiler.sh
bash outils/vulkan/compiler.sh
bash outils/vulkan/services.sh --host "$PWD/verification/host"
python3 tests/lac.py
python3 tests/PlacesCheck.py
python3 tests/rapports.py
python3 tests/releves.py
./gradlew -PservicesHost="$PWD/verification/host" :app:testDebugUnitTest :app:assembleDebug
```

Le script installe et vérifie le [lot de données versionné](https://github.com/CorbetQ/alm-maps/tree/atlas-1.1.0) à partir de son commit et du [manifeste](versions/atlas-1.1.0.sha256). Avec les sources extraites du ZIP, téléchargez aussi [les données](https://github.com/CorbetQ/alm-maps/releases/download/v1.1.0/Angers-Loire-Carte-1.1.0-donnees.zip), vérifiez leur SHA-256 puis passez le chemin du ZIP en argument au script. Les commandes de génération des données de Ralliement sont historiques et ne sont pas nécessaires à cette compilation.

Les vérifications visuelles utilisent Node.js 24, Pillow et Playwright avec Chromium dans `/usr/bin/chromium`, puis les captures Compose sous Robolectric. Le paramètre de capture limite les données du paquet de test. Utilisez une compilation standard pour l’installation.

```sh
python3 tests/carte.py
python3 tests/confluences.py --promenade
python3 tests/confluences.py --memoire-2go
node tests/rails_confluences.mjs
node tests/mobilier.mjs
node tests/architecture.mjs
node tests/reperes.mjs
node tests/tours.mjs
node tests/glace.mjs
node tests/controle-bati.mjs
node tests/bellebeille.mjs
node tests/performances_rails.mjs
node tests/sports.mjs
node tests/tram_confluences.mjs
bash outils/vulkan/services.sh --host "$PWD/verification/host"
./gradlew -PservicesHost="$PWD/verification/host" -Pcaptures :app:testDebugUnitTest --tests '*Captures*'
python3 tests/accessibilite.py
```

La distribution utilise `fr.angersloire.carte`, code 19. Le workflow Android vérifie le certificat de Ralliement et teste le remplacement de la version 3.0.1 sur émulateur. Il compare le PDF exporté par le sélecteur Android au fichier du dépôt avant de préparer la publication. La clé de signature privée et les mots de passe ne font pas partie des sources.

## Sources et licences

© contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL 1.0, IGN LiDAR HD, BD TOPO et BD ORTHO, Angers Loire Métropole, Irigo, BAN, Acceslibre, Panoramax et auteurs des images. Les données, photographies et bibliothèques conservent leurs licences respectives. Voir [voirie](ROUTES.md), [transports](IRIGO.md), [lieux et licences](SOURCES_LIEUX.md), [photos](https://github.com/CorbetQ/alm-maps/blob/atlas-1.1.0/app/src/main/assets/atlas/data/credits.json), [sources des panoramas](https://github.com/CorbetQ/alm-maps/blob/atlas-1.1.0/app/src/main/assets/atlas/data/regards/sources.html) et les mentions de l’atlas. Les icônes Lucide sont accompagnées de leur [licence](app/src/main/assets/licence-lucide.txt).
