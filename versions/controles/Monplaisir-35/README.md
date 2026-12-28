# Monplaisir 3.5.0 · mesures et contrôles

[Notes](../../3.5.0.md) · [Rapport PDF](../../../docs/versions/3.5.0-Monplaisir.pdf) · [Essais sous Android CLI](https://github.com/CorbetQ/alm-maps/actions/runs/52374433536) · [Télécharger le comparateur](https://github.com/CorbetQ/alm-maps/releases/download/v3.5.0/Angers-Loire-Carte-3.5.0-Comparateur.html)

Les essais Android utilisent la compilation de laboratoire du [code edc41ef](https://github.com/CorbetQ/alm-maps/commit/edc41efa5d3bced421afb366d4bf6073b785739f). Les contrôles d’installation utilisent les deux éditions signées. Les mesures de temps de la version de laboratoire dépendent du débogage, de la WebView et du pilote logiciel.

## Promenade sur Android 15 et 16

Les deux émulateurs x86-64 utilisent un profil Pixel 5 et le pilote logiciel SwiftShader. Le banc projette la même scène de 720 × 450 pixels depuis 48 positions, après la première image et huit positions d’échauffement. Le tableau donne les médianes et les 95ᵉ centiles, en millisecondes. Une valeur plus basse indique un délai plus court.

| Système et lieu | WebGL avec lecture | Vulkan avec lecture | Vulkan direct |
| --- | ---: | ---: | ---: |
| 15 · IceParc | 111,3 / 157,9 | 193,5 / 264,0 | 66,2 / 208,4 |
| 15 · Ralliement | 206,3 / 248,2 | 276,6 / 338,6 | 114,0 / 295,0 |
| 16 · IceParc | 121,8 / 178,3 | 196,8 / 256,5 | 70,3 / 214,3 |
| 16 · Ralliement | 206,3 / 247,9 | 288,6 / 330,4 | 151,4 / 295,1 |

[Android 15](android/15.json) · [Android 16](android/16.json) · [Capture du banc Android 15](android/15.png)

À sortie comparable avec lecture des pixels, WebGL est plus rapide sur les quatre séries. La présentation directe Vulkan donne la médiane la plus basse dans chaque série. Son 95ᵉ centile reste supérieur à celui de WebGL dans les quatre cas. Les lenteurs ponctuelles restent à travailler.

Sur les 20 contrôles du mode direct, la texture a correspondu au rendu Vulkan avec lecture. Entre WebGL et Vulkan, l’écart moyen absolu des composantes RVB varie de 0,481 à 0,508 sur 255. Les sorties WebGL et Vulkan ne sont donc pas strictement identiques.

Les deux premières colonnes incluent le retour de 1 296 000 octets en mémoire JavaScript. Le mode direct conserve les pixels sur la surface Android. Son délai inclut la notification de la texture, avec un accusé de réception de quatre octets. Il exclut le chargement du quartier et la composition finale de l’écran. Ces trois chronos ne sont donc pas des fréquences d’affichage de l’application.

## Parcours de la carte sur Android 15

[Journal Vulkan](android/carte/journal.txt) · [Compteurs Android](android/carte/trames.txt) · [Mémoire](android/carte/memoire.jsonl) · [Promenade](android/carte/promenade.png) · [Plan](android/carte/plan.png) · [Survol](android/carte/survol.png) · [Retour](android/carte/retour.png)

Avec Vulkan, les deux sorties de la rue ont réussi, par le bouton Carte puis par la touche système Retour. Les commandes de passage en 2D et 3D ont été confirmées en 8 et 3 ms par la caméra. Ces accusés de réception précèdent le dessin de la vue. La première demande de promenade à 20 h 08 min 03,915 s a abouti à une présentation directe à 20 h 08 min 21,749 s, soit 17,8 s y compris la préparation et le transfert.

La fenêtre entière reste lente sur cet émulateur logiciel. Android classe 163 images sur 164 en retard, avec une médiane de 133 ms et un 95ᵉ centile de 3 000 ms. Les six mesures de mémoire PSS du processus de l’application vont de 160 à 225 Mio, hors processus séparés de la WebView. Le plus grand relevé n’est pas nécessairement le pic réel.

Lors du premier [parcours WebGL](android/reference/journal.txt), la commande de bascule 2D après la promenade n’a pas été confirmée en 25 secondes. La capture montre [la dernière vue affichée](android/reference/interruption.png). Les compteurs de ce trajet interrompu ne permettent pas de comparaison globale.

## Calculs sur ordinateur

| Opération mesurée | JavaScript | C++ compilé en Wasm | Baisse de la médiane |
| --- | ---: | ---: | ---: |
| [IceParc](calculs/iceparc-final.txt) · projection logicielle | 97,611 ms | 56,900 ms | 42 % |
| [Ralliement](calculs/ralliement-final.txt) · projection logicielle | 134,015 ms | 84,278 ms | 37 % |
| [Interpolation des altitudes](calculs/surfaces.txt) · 751 × 768 | 51,113 ms | 36,122 ms | 29 % |
| [Calcul des profils](calculs/toitures.txt) · 800 toitures | 37,315 ms | 26,996 ms | 28 % |

Les essais de projection logicielle sous Node utilisent deux scènes enregistrées, sept positions de 720 × 450 par lieu et un premier rendu exclu des médianes. La première image du Ralliement prend 463 ms en JavaScript et 431 ms en C++. Le test des profils inclut les copies hors cache. Ces essais locaux sont sensibles à la charge de l’hôte partagé. [Certaines petites opérations](calculs/finition.txt) coûtent plus cher après transfert au module.

### Fidélité des calculs et des vues

- [Galerie des 29 communes en PDF](Communes.pdf). Les [29 images de survol](linux/survols.json) ont les mêmes [empreintes de fichiers](calculs/communes.json) que les [vues de contrôle de l’alpha03](../Monplaisir-3/calculs/communes.json). Le parcours a été relancé seul après un dépassement du délai de chargement du worker sous forte charge. Le journal signale aussi un passage par le rendu classique.
- Les 67 tests JVM de la compilation Android locale ont réussi, sans test ignoré.

- [Dans Chromium](calculs/chromium.txt), aucune différence sur 3 240 000 pixels entre les projections logicielles de cinq positions de jour à l’IceParc et de cinq positions de nuit au Ralliement. Les scènes sont ici recréées à partir de la carte.
- [29 centres en plan](linux/atlas.json) avec le module de survol autonome. Les quatre vues de [survol](linux/survol.png), [geste en 3D](linux/geste3d.png), [geste en 2D](linux/geste2d.png) et [promenade](linux/rue.png) sont [identiques sur 2 194 920 pixels](calculs/linux.json) aux images de la dernière alpha sous Linux. Il s’agit de quatre points de contrôle.
- [290 tuiles](calculs/toitures.txt), 157 628 maillages et 6 052 383 triangles. Les 125 979 profils évalués n’ont nécessité aucun repli. [Le rendu du bâti](calculs/bati.txt) a passé 164 457 comparaisons de toiture. [Les surfaces](calculs/surfaces.txt) couvrent 61 dalles et 7 054 430 cellules. La concordance avec le calcul précédent ne valide pas les dimensions sur le terrain.
- [Caméra](calculs/camera.txt), 10 000 gestes et 10 000 interpolations de contrôle, avec un écart absolu maximal de 3,64 × 10⁻¹². [Liste des contrôles complémentaires](calculs/controles.txt).
- Le lancement du worker de secours a dépassé le délai imparti lors d’un premier essai sous charge. [La reprise du test](calculs/worker-retry.txt) vérifie aussi la perte volontaire de modules et de ressources. Les codes 404 de cette série sont provoqués par le test.

## Reproduire les essais

Suivre les [instructions de compilation](../../../README.md#compiler-monplaisir). L’application utilise les bibliothèques NDK et sept modules WebAssembly. Le [workflow des émulateurs](../../../.github/workflows/vulkan.yml) précise le profil, le pilote et les commandes ADB de la version de laboratoire. [Le workflow de distribution](../../../.github/workflows/android.yml) contrôle les deux APK signées.

Sur Linux avec Node 24, Python, Chromium, Playwright, Pillow, un compilateur C++17 et un pilote Vulkan, exécuter depuis la racine du dépôt après installation des données et compilation des bibliothèques.

```bash
python3 tests/monplaisir.py
for t in camera35 vk_surfaces vk_toitures vk_bati vk_emprises vk_finition vk_perspective vk_toits_worker
do
  node "tests/$t.mjs"
done
python3 tests/vk_perspective.py
mkdir -p verification
g++ -std=c++17 -O3 -fPIC -shared tests/vk_carte.cpp \
  app/src/main/cpp/{carte,survol,promenade,terrain}.cpp -lvulkan -o verification/carte.so
python3 tests/vk_atlas.py verification/carte.so verification/atlas --worker-autonome --communes
python3 tests/vk_atlas.py verification/carte.so verification/vols --worker-autonome --survol-communes
python3 outils/comparateur35.py verification/Comparateur.html --statistiques verification/linux.json
```

Le test Node de perspective accepte aussi un répertoire de captures contenant la scène et les trames extraites par `tests/vk_webgl.py`. Le comparateur HTML fonctionne hors ligne avec les fichiers de ce répertoire de contrôle.
