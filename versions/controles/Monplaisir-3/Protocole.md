# Construire et contrôler Monplaisir 03

La branche de développement utilise Android SDK 35, JDK 17, Gradle 8.10.2, le NDK avec LLVM et Python 3 sous Linux. Pour repartir du même état de code, utiliser le commit [5438117](https://github.com/CorbetQ/alm-maps/commit/5438117). Le [workflow](../../../.github/workflows/vulkan.yml) installe les données et teste l’APK sur des appareils virtuels Android CLI sans compte.

## Application de laboratoire

Les sources précompilées de l’atlas incluent six modules WebAssembly et le worker autonome. Les commandes suivantes partent de la racine du dépôt. Définir les chemins du JDK et du SDK dans JAVA_HOME et ANDROID_HOME.

```bash
bash outils/installer_atlas.sh
bash outils/vulkan/compiler.sh
bash outils/lac/compiler.sh
bash outils/vulkan/services.sh --host "$PWD/verification/host"
gradle --no-daemon -PvulkanLab -PservicesHost="$PWD/verification/host" \
  -PversionCarte=3.1.0-alpha03 -Pnumero=18 -PnomVersion=Monplaisir \
  :app:testDebugUnitTest :app:assembleDebug
```

compileServices construit libservices.so pour les quatre ABI lors de preBuild. L’option servicesHost active les tests JVM avec la bibliothèque de l’hôte. Le test de l’application vérifie les 19 écrans avec 128 combinaisons d’états, les seuils GPS et la priorité entre annonce, arrivée et nouveau calcul.

Pour régénérer les modules après modification, utiliser Clang avec la cible wasm32, wasm-ld, glslangValidator et esbuild. Les scripts compilent sans télécharger de code à l’exécution.

```bash
for module in geometrie survol finition libelles tram voirie
do
  bash "outils/vulkan/$module.sh"
done
bash outils/vulkan/worker.sh
python3 outils/vulkan/promenade_shaders.py
```

## Parité sur ordinateur

Les bancs Kotlin appellent le compilateur de la distribution Gradle. Renseigner GRADLE_HOME pour choisir son emplacement. CruesNatives recherche org.json dans le cache Gradle ou accepte JSON_JAR. Les tests de la carte utilisent les données décompressées. Les comparaisons de moteurs d’un même banc partagent le même jeu de données.

```bash
for t in RoutageNatif PlacesNativeRun TuileNativeRun IrigoNatif CruesNatives
do
  bash "tests/$t.sh"
done
for t in vk_libelles libelles-voirie vk_carte vk_labo vk_webgl_paquets \
         vk_toitures vk_bati vk_emprises vk_toits_worker vk_voirie vk_eclairage tram_wasm
do
  node "tests/$t.mjs"
done
```

Pour tester les modules dans la vraie page locale, installer Playwright Python avec Chromium et les en-têtes Vulkan. Utiliser un pilote disponible localement, par exemple Mesa Lavapipe. Les temps de ce parcours ne sont pas inclus dans les statistiques Android.

```bash
python3 tests/vk_voirie.py
python3 tests/tram_wasm_carte.py
mkdir -p verification
g++ -std=c++17 -O3 -fPIC -shared tests/vk_carte.cpp \
  app/src/main/cpp/{carte,survol,promenade,terrain}.cpp -lvulkan -o verification/carte.so
python3 tests/vk_atlas.py verification/carte.so verification/atlas --worker-autonome --communes
```

## Android

En laboratoire, ouvrir **Réglages → Affichage de la carte → Comparer WebGL et Vulkan**. Garder la fenêtre au premier plan. Le banc exporte ses résultats au format JSON. Le choix du moteur de promenade est enregistré uniquement pour la version locale de WebView. Il est réévalué en relançant la mesure. L’option Vulkan concerne le rendu. Le calcul d’itinéraires, le décodage des tuiles et les autres traitements natifs restent disponibles quand elle est désactivée.

Les tests du workflow démarrent quatre AVD jetables. Deux reproduisent les mêmes gestes sous Android 15, deux mesurent les scènes sur Android 15 et 16. Les scripts qui modifient la ligne de commande de WebView sont réservés aux émulateurs jetables. Les temps de lecture, les notifications de texture et les compteurs gfxinfo ont des périmètres différents.

Le client Android est une édition de débogage isolée. Sa signature est propre au travail GitHub Actions et ne remplace pas celle de la version stable. Le certificat change entre les compilations sur hôtes temporaires. Une désinstallation de l’ancienne édition de laboratoire efface ses données.

Pour reprendre les vues aériennes des 29 points de centrage, la commande suivante enregistre les PNG numérotés et leurs coordonnées dans `verification/visites/communes`. Le test fige l’heure, l’orientation et le zoom. Les données proviennent du même répertoire d’assets que l’application.

```bash
python3 tests/vk_atlas.py verification/carte.so verification/visites --worker-autonome --survol-communes
```

## Comparateur autonome

Depuis la racine du dépôt, exécuter `python3 outils/comparateur_monplaisir.py` puis ouvrir `verification/Comparateur-Monplaisir.html`. Le script regroupe les captures prises dans les deux modes, valide les centiles sur les séries triées et contrôle les quatre empreintes des vues Linux. Une fois généré, le fichier fonctionne hors ligne.

Sur les émulateurs jetables, le script de parcours vérifie l’entrée en promenade et la sortie par le bouton « Carte ». Le marqueur de chargement graphique ne suffit pas à valider la promenade native. Le test exige une première présentation de la texture ou une lecture Vulkan de l’image, et signale tout passage au rendu de secours. La touche Retour physique n’est pas comprise dans ce parcours.

## Vérifier le paquet de référence

Le script suivant relit les mesures enregistrées, signale les parcours incomplets et vérifie l’empreinte SHA-256 de l’APK téléchargée. Il contrôle aussi les symboles JNI attendus, les six modules WebAssembly et le worker autonome. Une nouvelle compilation peut produire une empreinte et un certificat différents.

```bash
python3 outils/verifier_monplaisir.py ALC-Vulkan-test.apk
apksigner verify --verbose --print-certs ALC-Vulkan-test.apk
zipalign -c -P 16 4 ALC-Vulkan-test.apk
```

Sans chemin d’APK, la commande Python se limite aux journaux, séries de temps et captures du dépôt.
