# Comparer la promenade dans l’APK de laboratoire Monplaisir

Cette fonction est réservée à l’APK de débogage `fr.angersloire.carte.vulkan`. La comparaison utilise les ressources de la promenade de l’application et deux points de vue prédéfinis. Elle ne demande ni autorisation de localisation ni compte utilisateur.

## Dans l’application

1. Ouvrir les réglages et choisir **Comparer WebGL et Vulkan**.
2. Laisser le test au premier plan. La progression, les premières vues et leurs médianes s’affichent au fil du test. Le bouton **Arrêter** permet d’interrompre la mesure.
3. Choisir **Exporter les mesures** à la fin afin d’enregistrer le rapport JSON à l’emplacement souhaité.

Une erreur de canal, un moteur indisponible, une trame uniforme ou une interruption de la page produisent un rapport d’échec ou d’annulation. Le banc ne substitue pas un autre moteur si une étape échoue.

## Contrôle automatisé

Avec l’APK de laboratoire installée sur un émulateur Android 15 et un ADB autorisé, lancer depuis la racine du dépôt

```bash
python3 -u tests/vk_android_promenade.py --emulateur --sortie verification/bench --delai 1200
```

La commande relance uniquement l’édition de laboratoire. Elle utilise un identifiant aléatoire par essai et vérifie que le rapport correspond à cette demande. Le JSON est récupéré par `run-as`. Une capture est enregistrée sur l’émulateur lorsque la fenêtre de laboratoire est au premier plan.

Pour un appareil matériel autorisé, omettre `--emulateur`. Avec plusieurs appareils, répéter `--appareil SERIE` ou choisir `--tous` explicitement. Les dossiers de sortie sont alors numérotés et n’incluent pas les numéros de série.

## Protocole et interprétation

Le test utilise l’IceParc de jour puis le Grand Théâtre de la place du Ralliement de nuit. Les deux moteurs reçoivent le même maillage, les mêmes textures et les mêmes poses dans une scène. Le vent et les rames mobiles sont désactivés pour conserver la même géométrie. La première scène commence par WebGL, la seconde par Vulkan. Les deux moteurs sont libérés successivement pour limiter la pression mémoire.

Chaque passe traite une première image de contrôle, huit poses d’échauffement et quarante-huit poses chronométrées en 720 × 450 pixels. Les poses décrivent un mouvement de ±0,08 radian autour de la direction d’origine. La médiane et le 95e centile correspondent aux valeurs de rangs 24 et 46 dans la série croissante. Les durées détaillées sont conservées dans `temps_ms`.

Le temps WebGL inclut la lecture synchronisée de l’image, alors que le chemin C++ Vulkan inclut la préparation de la caméra, le pont de la WebView, l’appel natif et la remise des pixels à JavaScript. Le préchargement initial, le découpage des bandes de textures et l’attente de rafraîchissement de l’écran sont hors série. Les valeurs mesurent l’accès à une trame RGBA complète. Une carte WebGL affichée directement peut éviter cette lecture. La cadence effectivement perçue, la consommation de batterie et la chauffe demandent des mesures distinctes.

La qualité est calculée sur cinq paires aux indices 0, 6, 12, 30 et 36. Les images sont réorientées dans le même sens puis compositées sur un ciel de contrôle commun. Le champ `mae_rgb` donne l’écart absolu moyen des composantes rouge, verte et bleue sur 255. `identiques_pct` décrit les pixels identiques sur les trois composantes et `ecart_sup_12_pct` ceux dont au moins une composante varie de plus de 12 unités. Le champ `comparable` signale la concordance du nombre d’échantillons d’anticrénelage. Il ne garantit pas la fidélité des autres rues ni la stabilité de la cadence.

Le contexte WebGL, la chaîne de rendu déclarée et le niveau d’anticrénelage figurent dans le rapport. La voie Vulkan exige un chargement confirmé en MSAA ×4 et 57 réponses de la bonne taille par scène. Les mesures d’un émulateur utilisant le rendu logiciel SwiftShader décrivent strictement cette configuration.

## Choix automatique pour la promenade

Dans cette version de laboratoire, après deux scènes comparables avec anticrénelage ×4, le moteur dont la médiane est inférieure de plus de 10 % sur chaque scène est retenu si son 95ᵉ centile ne se dégrade sur aucune des deux. WebGL est retenu par précaution si l’écart moyen dépasse 1 sur 255 ou si plus de 2 % des pixels ont une composante dont la différence dépasse 12. Il s’agit de seuils de l’application. La différence perceptible dépend du contenu et de l’écran.

Ce choix est enregistré dans le stockage local de la WebView pour sa version de navigateur. Une nouvelle mesure valide remplace le choix. En l’absence d’avantage net, l’application conserve le fonctionnement par défaut de la version expérimentale. Le réglage Vulkan de la carte et les essais d’adaptation du survol restent indépendants. Les chronos du rapport sont issus du test dédié qui force successivement les deux moteurs.

Sur les émulateurs jetables, le script `tests/vk_emulateur.sh` autorise WebGL pour le navigateur système. Les options utilisées sont consignées avec le résultat. Cette configuration de test est extérieure à l’APK et ne modifie aucun téléphone.
