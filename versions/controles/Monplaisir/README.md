# Monplaisir · Essais de rendu C++ et Vulkan

Cette version expérimentale d’Angers Loire Carte utilise le même atlas que Saint-Serge. Les essais montrent un gain en promenade sur le banc à quatre processeurs logiques et une régression en survol sur le même banc. La version stable reste inchangée.

**[Télécharger le comparateur](Comparateur.html)** avec le bouton de téléchargement de GitHub puis ouvrir le fichier HTML dans un navigateur. Les douze rendus sont intégrés et consultables hors ligne. Choisir le lieu, faire glisser la séparation ou utiliser le clavier. « Repérer les différences » calcule sur place les écarts entre les deux PNG. Un point jaune indique une variation de 1 à 12 niveaux sur le canal le plus touché, un point rose une variation supérieure. Les cercles signalent les écarts isolés.

## Ce qui change dans l’atlas

| Vue | Traitement natif disponible dans les 29 communes | Ce qui reste dans la page locale |
|---|---|---|
| Plan 2D et gestes en 3D | Reprojection par calcul Vulkan du dernier fond, réutilisé avec une matrice de caméra. Une réponse arrivée après un autre cadrage est ignorée. | Production des fonds Canvas, données géographiques, affichage immédiat, noms, commandes, marqueurs. Le plan en cache est réutilisé quand il couvre encore tout l’écran. |
| Survol 3D | Projection des triangles des bâtiments détaillés, textures, profondeur, sélection et masque d’occultation. Les tuiles vides sont écartées. | Relief, dessin des chaussées, végétation, contours et textes. Une comparaison automatique avec le moteur historique décide du mode de projection. |
| Promenade | Rendu en perspective, textures, lumière, vitres et éléments mobiles. La scène est réutilisée entre les poses. Le moteur écarte les groupes de triangles hors du champ et fusionne les demandes de caméra en retard. | Construction de la scène, logique de déplacement, interface et dernier affichage à l’écran. WebGL reste disponible en secours. |

La simulation des transports, les itinéraires et les visites intérieures indépendantes ne changent pas. Il reste des copies de pixels entre le moteur hors écran, Android et la WebView. Il ne s’agit donc pas d’une conversion intégrale de l’application en C++.

Le canal AndroidX accepte uniquement les messages binaires du document principal de l’origine locale de l’atlas. Un seul fragment de 1 Mio circule à la fois. Un thread dédié possède les ressources Vulkan. Une WebView incompatible conserve le rendu historique.

En survol, les deux premiers calculs comparables gardent l’affichage classique. Le contrôle porte sur une grille d’environ 4 096 pixels, les identifiants de sélection, la profondeur et le masque d’occultation. Une différence au-delà des tolérances interrompt l’essai. Après préchauffage, le temps natif, transfert inclus, doit être inférieur à 90 % du temps de référence. L’application revient aussi au mode classique si le moteur retenu ralentit trop. En promenade, quatre rendus consécutifs de plus de 160 ms déclenchent le secours. Ce seuil est une protection contre les blocages et ne garantit pas 60 images par seconde.

## Promenade · WebGL et Vulkan

[Mesures principales sous Linux](https://github.com/CorbetQ/alm-maps/actions/runs/52346455514) sur la même machine Ubuntu et le même pilote logiciel SwiftShader. Chrome exécute WebGL via ANGLE. La version C++ appelle Vulkan directement. Les deux utilisent ici un pilote logiciel. La comparaison porte donc sur deux chemins de rendu sur processeur.

| Lieu | Moyenne WebGL | Moyenne Vulkan | Temps économisé | 95ᵉ centile WebGL → Vulkan |
|---|---:|---:|---:|---:|
| [IceParc de jour](promenade/iceparc/comparaison.json) | 149,4 ms | 109,8 ms | 26,5 % | 160,4 → 134,1 ms |
| [Grand Théâtre du Ralliement de nuit](promenade/ralliement/comparaison.json) | 244,0 ms | 216,9 ms | 11,1 % | 252,2 → 230,4 ms |

Le 95ᵉ centile indique le temps sous lequel se situent environ 95 % des images. Les deux séries restent au-dessus de 16,7 ms, le budget d’une image à 60 Hz. Il serait injustifié d’annoncer une disparition des saccades sur téléphone.

Chaque scène emploie le même maillage, les mêmes textures et 48 poses de caméra à 720 × 450 pixels, avec anticrénelage ×4. Une image à froid et huit poses de préchauffage sont exclues de la moyenne. Les mesures couvrent le dessin et la lecture du tampon. Elles excluent la construction initiale de la scène, son transfert initial, le pont de la WebView et la présentation finale par Android. Les conditions de lumière sont fixes. Les chronos individuels se trouvent dans les fichiers webgl.json et vulkan.json de chaque scène.

| Contrôle de la première pose | Avant | Après | Pixels RVB identiques | Écart absolu moyen par canal | Pixels avec écart > 12 |
|---|---|---|---:|---:|---:|
| IceParc | [WebGL](promenade/iceparc/webgl.png) | [Vulkan](promenade/iceparc/vulkan.png) | 95,965 % | 0,431 / 255 | 1,460 % |
| Ralliement | [WebGL](promenade/ralliement/webgl.png) | [Vulkan](promenade/ralliement/vulkan.png) | 98,151 % | 0,050 / 255 | 0,062 % |

La comparaison utilise les images composées sur le même ciel. Les plus grands écarts sur un canal atteignent 67 et 53 sur 255. Les poses suivantes servent au chronométrage. Une fidélité parfaite sur tout le parcours reste à vérifier.

**Sensibilité à la machine.** Sur un [premier passage](https://github.com/CorbetQ/alm-maps/actions/runs/52345028074), le temps moyen a diminué de 19,5 % à l’IceParc et de 12,9 % au Ralliement. Sur un [hôte partagé limité à deux processeurs logiques](autres-essais/), le temps a augmenté de 20,3 % à l’IceParc et diminué de 24,8 % au Ralliement. Ces séries restent séparées.

## Survol · projection des bâtiments

La référence de cette étape est le moteur JavaScript existant. Les chiffres ci-dessous mesurent uniquement la projection des détails sur la vue déjà préparée, avant les contours, les arbres supplémentaires et les noms de rues. La médiane porte sur neuf calculs après préchauffage. [Mesures et statistiques de profondeur](survol/survol.json)

| Vue | Avant | Après | JavaScript | Vulkan logiciel | Pixels différents |
|---|---|---|---:|---:|---:|
| Château | [PNG](survol/chateau.js.png) | [PNG](survol/chateau.vk.png) | 5,47 ms | 67,71 ms | 0 |
| Ronceray | [PNG](survol/quai.js.png) | [PNG](survol/quai.vk.png) | 5,81 ms | 42,46 ms | 1 |
| IceParc | [PNG](survol/ice.js.png) | [PNG](survol/ice.vk.png) | 30,71 ms | 95,19 ms | 50 |
| Centre de nuit | [PNG](survol/nuit.js.png) | [PNG](survol/nuit.vk.png) | 13,66 ms | 113,90 ms | 10 |

Sur 2 630 856 pixels, 61 ont une couleur différente. Pour 60 d’entre eux, l’écart maximal est de 1 sur 255. Un pixel au Ronceray atteint 19. Les sélections et masques sont identiques. La profondeur diffère de plus de 0,01 dans 67 cas. Ces quatre mesures justifient le maintien du choix automatique.

## Parcours vérifié

Le [journal de l’atlas](atlas/atlas.json) décrit 34 commandes abouties. Chromium sous Linux ouvre le véritable atlas mobile et transmet les mêmes paquets à la bibliothèque C++ via un serveur local de test et Vulkan Lavapipe. Ce transport remplace la passerelle Android pour cet essai.

* Un [geste sur le plan](atlas/geste2d.png) au centre de chacune des 29 communes.
* Un [survol détaillé du Ronceray](atlas/survol.png) et une [rotation avec changement de zoom](atlas/geste3d.png).
* Le chargement de la [promenade à l’IceParc](atlas/rue.png), une pose de caméra et la libération de la scène. La première commande emploie 79 845 428 octets, puis la caméra en demande 184.

Ce parcours vérifie l’accès au moteur et les réponses aux commandes. Il ne valide pas visuellement chaque rue ni les performances de chaque commune. Les 59 tests unitaires Android ont réussi. Les tests de paquets, de transparence, de sélection de moteur et de repli complètent les contrôles d’images.

**Façades.** Le test injecte une modification synthétique des coordonnées de texture de 102 pans du Ralliement. La mise à jour passe de 41 806 920 à 16 792 368 octets, soit 59,8 % de moins pour cette révision. La page de texture modifiée de 2 048 × 2 048 pixels reste incluse. Sur [Lavapipe](autres-essais/facades-lvp_icd.json) et [SwiftShader](autres-essais/facades-vk_swiftshader_icd.json), les deux stratégies produisent la même image sur chacun des 324 000 pixels. Ce pourcentage désigne le volume envoyé lors de la modification, sans présumer du gain de temps ni de la consommation mémoire globale.

## Reproduire les essais

Les [commandes de comparaison](../../../.github/workflows/mesure-vulkan.yml) et la [compilation Android](../../../.github/workflows/vulkan.yml) indiquent les outils nécessaires. Les commandes ci-dessous partent de la racine du dépôt. Le banc Linux utilise Chrome, SwiftShader, Node.js 24, Python avec Playwright, Pillow et NumPy, un compilateur C++17 et les en-têtes Vulkan.

```bash
bash outils/installer_atlas.sh
node tests/vk_carte.mjs
node tests/vk_webgl_paquets.mjs
node tests/fluidite.mjs
bash tests/vk_webgl_bench.sh benchmark-promenade
python3 tests/vk_survol_capture.py survol --chromium /opt/google/chrome/google-chrome
VK_ICD_FILENAMES=/opt/google/chrome/vk_swiftshader_icd.json python3 tests/vk_survol.py survol --runs 9
g++ -std=c++17 -O3 -fPIC -shared tests/vk_carte.cpp app/src/main/cpp/{carte,promenade,survol}.cpp -lvulkan -o carte.so
python3 tests/vk_atlas.py ./carte.so verification --communes
```

Le dernier contrôle utilise Chromium et le pilote Vulkan de la machine. Le [générateur du comparateur](../../../outils/comparateur_vulkan.py) lit les PNG et les JSON publiés dans ce dossier.

Pour compiler l’application de test séparée, avec le SDK Android 35, le NDK, Java 17 et Gradle 8.10.2, installer l’atlas puis exécuter les commandes suivantes.

```bash
bash outils/vulkan/compiler.sh
bash outils/lac/compiler.sh
gradle -PvulkanLab -PversionCarte=3.1.0-alpha01 -Pnumero=16 -PnomVersion=Monplaisir :app:testDebugUnitTest :app:assembleDebug
```

Le paquet de test se nomme **ALC · Vulkan** et utilise l’identifiant `fr.angersloire.carte.vulkan`. Son réglage initial active l’essai. Pour comparer une même zone sur un téléphone, basculer **Réglages → Affichage de la carte → Vulkan expérimental**. Cette bascule recharge la carte. Conserver le même zoom et les mêmes calques, refaire le parcours après le premier chargement et distinguer le temps du premier calcul des temps en régime établi.

L’étape suivante est la mesure sur des téléphones physiques avec différents GPU. Il faut relever les temps d’image réellement présentés, les pointes lors des changements de quartier, l’utilisation de mémoire et l’échauffement. Une surface Vulkan directement compositée par Android permettrait de réduire les copies de retour qui subsistent dans ce prototype.
