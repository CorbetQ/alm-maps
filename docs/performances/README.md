# Fluidité de la carte et fidélité du rendu

L’essai le plus exigeant combine un plan très détaillé et un itinéraire GPS de 2 000 points. **Sur sept vues, le temps médian de calcul d’un geste en 3D passe de 12,6 à 4,5 ms.** Le recalcul complet du relief après déplacement reste le principal temps d’attente. Au centre, la première projection détaillée après le déplacement prend encore près de 15 secondes sur la machine de test.

Ces résultats décrivent une session de Chromium sur une machine Linux partagée. Les deux séries utilisent les mêmes données et les mêmes réglages. Elles ne mesurent ni la fréquence d’affichage d’un téléphone ni le délai entre le toucher et l’image sur une dalle Android. Les nouveaux contenus de la carte ont été isolés pour comparer les moteurs sur les mêmes objets.

Le [carnet de Belle-Beille](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Belle-Beille-2.2.0-carnet.pdf) rassemble les 26 vues avant et après, les orthophotographies IGN et les liens vers les photographies. Cette annexe de 30 pages se télécharge en ligne. Les [mesures sur sept sites remodelés](https://github.com/CorbetQ/alm-maps/tree/main/versions/controles/mesures-2.2.0) comparent les deux versions complètes.

## Mesures

| Opération | Échantillons par version | Médiane avant | Médiane après | 95e centile avant | 95e centile après |
|---|---:|---:|---:|---:|---:|
| Mise à jour GPS, caméra fixe | 210 | 240,2 ms | < 0,1 ms | 908,4 ms | 0,6 ms |
| Redessin du plan fixe | 56 | 113,9 ms | 3,85 ms | 413,3 ms | 15,4 ms |
| Glissement et rotation 2D | 105 | 34,6 ms | 17,6 ms | 148,9 ms | 45,0 ms |
| Redessin 3D, relief déjà calculé | 70 | 295,3 ms | 13,5 ms | 1 107,1 ms | 65,1 ms |
| Glissement et rotation 3D | 105 | 12,6 ms | 4,5 ms | 29,8 ms | 13,1 ms |
| Calcul du relief dans le worker | 7 | 3,26 s | 2,58 s | 13,87 s | 10,41 s |
| Stabilisation de la vue après déplacement | 7 | 7,02 s | 4,33 s | 29,11 s | 14,86 s |

La médiane GPS après optimisation tombe sous le pas de l’horloge. Les temps synchrones comprennent la soumission des commandes de tracé au canevas. Le GPU peut terminer plus tard. Le geste 3D réutilise la dernière projection pendant le déplacement, comme dans la version de référence. La stabilisation inclut le chargement des tuiles et la nouvelle projection. Les deux opérations ne s’additionnent pas. Sur sept vues, le 95e centile est simplement le maximum.

| Vue | Calcul du relief avant → après | Stabilisation avant → après |
|---|---:|---:|
| Centre | 13,87 → 10,41 s | 29,11 → 14,86 s |
| Pont | 3,26 → 2,58 s | 6,29 → 6,82 s |
| Ronceray | 4,56 → 3,16 s | 7,02 → 4,33 s |
| Station | 2,38 → 2,47 s | 5,20 → 4,31 s |
| Arnauld | 2,12 → 1,42 s | 3,83 → 3,20 s |
| Saint-Jacques | 3,17 → 2,65 s | 8,37 → 4,95 s |
| Château | 3,62 → 1,37 s | 10,08 → 3,18 s |

Le premier relief au lancement prend 21,43 s puis 20,75 s. Une seule ouverture par version ne permet pas de conclure sur ce délai. La stabilisation au pont augmente de 0,53 s et le calcul du relief à la station de 0,09 s. Les autres travaux de la machine font varier ces mesures. Il reste à répéter des séries alternées sur plusieurs appareils, à froid et à chaud, avec et sans itinéraire, puis à mesurer les images manquées et la mémoire maximale dans Android.

## Modifications et vérifications

- **Voies et GPS.** Une grille de 64 m répertorie les segments qui pourraient être à moins de 4 m de la position. La sélection respecte l’ordre du fichier, les courbes et les rampes. Les 24 346 recherches du test exhaustif donnent exactement les mêmes hauteurs ou absences de résultat. L’index ramène les segments candidats de 67 513 628 à 2 004 107 dans cet échantillon de points situés aux extrémités, sur les axes, aux limites de grille et près du seuil de distance.
- **Itinéraire.** Un seul tracé projeté sert à dessiner le filet blanc et le trait bleu. Le segment déjà parcouru s’allonge au fil des relevés GPS. Un recul reconstruit ce segment. La caméra, la disponibilité des ouvrages, les grilles d’altitude et la révision du relief invalident la projection. Les sept images du tracé mobile ont des empreintes SHA-256 identiques.
- **Tuiles et plan.** Les limites sont calculées pendant la projection des sommets. Une présélection locale par tuile conserve l’ordre et repasse le filtre géométrique exact à chaque image. La carte garde au plus un fond opaque de 2,4 millions de pixels, soit environ 9,6 Mo en RGBA hors copies du pilote. Le mode léger et les fonds photographiques ne l’utilisent pas. Les étiquettes, les épingles et les rames sont redessinées séparément.
- **Relief.** Le worker charge 19 modules statiques au lieu de 36, soit 2 623 638 octets de sources au lieu de 4 034 862 sur le jeu de référence. Les constructeurs de modèles restent côté page. Le balayage traite d’abord les surfaces proches afin de ne pas recalculer les couleurs masquées. La résolution, les ombres, les textures et les seuils de détail sont conservés. Les sept images RGBA du relief, les sept tampons de profondeur et les sept tampons d’identification des bâtiments ont les mêmes empreintes avant et après.
- **Promenade.** WebGL réutilise les emplacements des paramètres et maintient les huit lampes les plus proches sans trier toute la scène. Le moteur de secours réutilise ses tampons de couleur et de profondeur à dimensions constantes. Une scène synthétique de jour et de nuit, avec transparence, objets mobiles, changement de cadrage et de taille, donne 8 images WebGL et 8 images Canvas 2D identiques à leur référence respective.

## Contrôle du plan

Sur deux chargements indépendants, 5 des 7 empreintes du plan 2D concordent. Les vues Centre et Château diffèrent. À 415 pixels CSS et une densité de 1,5, le plan couvre 622,5 pixels physiques dans un canevas de 623 pixels. Le dernier demi-pixel peut garder une partie de l’image précédente. Les arrivées asynchrones des tuiles peuvent aussi différer. Le contrôle complémentaire charge les mêmes objets une seule fois, réinitialise le canevas avant chaque moteur, puis compare le dessin de référence, le dessin direct et la relecture depuis le cache. [Les sept contrôles complémentaires](plans.json) concordent, avec **zéro pixel différent** sur les trois dessins de chaque lieu. Ce contrôle compare les fonctions de dessin 2D et de sélection de tuiles dans une même page. Il ne prouve pas l’identité de toutes les étapes de chargement entre deux exécutions.

## Reproduire les essais

Les [mesures de référence](avant.json) et les [mesures après optimisation](apres.json) viennent de Chromium 156.0.8078.79, Playwright Python, 415 × 650 pixels CSS, densité 1,5, locale française et heure de Paris. Les coordonnées et les angles figurent dans [le scénario](../../tests/performances.py). L’horloge civile est fixée au 10 juin 2026 à 14 h, avec un ciel de jour. Le trajet synthétique sert à solliciter la projection. Les services de positionnement et d’horaires en temps réel ne sont pas évalués.

Depuis la racine du dépôt, avec Node 24, Python, Playwright et Chromium installé dans `/usr/bin/chromium`, le bilan déjà enregistré se lit ainsi.

```bash
python3 tests/bilan_performances.py --plans docs/performances/plans.json
```

La commande suivante prépare une copie temporaire de la révision précédente et une seconde où seuls les fichiers du moteur sont remplacés. Les deux suppressions ciblées portent uniquement sur les appels aux nouveaux contenus sportifs dans la copie de test. Elles assurent un périmètre de comparaison identique.

```bash
set -eu
bash outils/installer_atlas.sh
tmp=$(mktemp -d)
atlas=app/src/main/assets/atlas
base=ac4f254524ddbbbf40b383a86e64c48142df0c7a
git archive "$base" "$atlas" | tar -x -C "$tmp"
ancien="$tmp/$atlas"
cp -a "$atlas"/{data,apercus,images} "$ancien/"
cp -a "$ancien" "$tmp/apres"
cp "$atlas"/{atlas,infrastructures,mobile,paysage,projection,reseau,survol,survol-raster}.js "$tmp/apres/"
sed -i '/sports\.js/d;/terrains(c,this)/d' "$tmp/apres/atlas.js"
sed -i '/sports\.js/d;/sports3D(z)/d' "$tmp/apres/survol.js"
node tests/performances_rails.mjs
python3 tests/performances_projection.py "$ancien/projection.js"
python3 tests/performances.py --repetitions 1 --atlas "$ancien" --sortie "$tmp/avant.json"
python3 tests/performances.py --repetitions 1 --atlas "$tmp/apres" --sortie "$tmp/apres.json"
python3 tests/performances.py --repetitions 1 --atlas "$tmp/apres" --avant "$ancien" --sortie "$tmp/plans.json"
python3 tests/bilan_performances.py --avant "$tmp/avant.json" --apres "$tmp/apres.json" --plans "$tmp/plans.json"
```

Pour tester la version complète avec ses nouveaux contenus, exécuter `python3 tests/performances.py --sortie mesures.json`. Les empreintes des lieux modifiés doivent alors être examinées séparément.
