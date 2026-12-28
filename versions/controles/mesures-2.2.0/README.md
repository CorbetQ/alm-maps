# Les performances sur sept sites remodelés

[Retour au protocole du moteur](../../../docs/performances/README.md) · [Carnet de contrôle](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Belle-Beille-2.2.0-carnet.pdf)

Les mesures de cette série comparent la carte complète de Maison d’Adam et celle de Belle-Beille. Elles incluent donc la charge des nouveaux modèles. La série principale du rapport Android conserve les mêmes données entre les deux moteurs pour isoler l’effet des optimisations. La page 29 du carnet traite une troisième question, les délais de la version complète sur les cadrages habituels du centre.

## Gestes, tracés et stabilisation

Durées en millisecondes. Chaque colonne de droite donne le 95e centile. Les mesures de chronométrage incluent la soumission des commandes de dessin. Elles ne couvrent pas toute la chaîne de présentation de l’image sur une dalle Android.

| Opération | Observations par version | Médiane 2.1 | Médiane 2.2 | P95 2.1 | P95 2.2 |
|---|---:|---:|---:|---:|---:|
| Geste 3D | 105 | 4,5 | 3,9 | 12,0 | 15,9 |
| Geste 2D | 105 | 9,8 | 6,7 | 26,8 | 18,4 |
| Redessin 3D | 70 | 180,6 | 9,7 | 366,7 | 27,7 |
| Redessin 2D | 56 | 47,0 | 1,7 | 89,5 | 5,3 |
| Position GPS | 210 | 161,1 | < 0,1 | 308,6 | 0,3 |
| Calcul du relief | 7 | 1284,7 | 1276,4 | 4178,1 | 2410,9 |
| Stabilisation de la vue | 7 | 5771,6 | 2909,8 | 8133,8 | 5290,2 |

## Comparaison par cadrage

La flèche va de la version 2.1 vers la 2.2. Les deux premières colonnes de temps indiquent les médianes de 15 gestes dans chaque mode. Le relief et la stabilisation n’ont été chronométrés qu’une fois par vue. Des variations de charge peuvent changer ces résultats. Les mesures de stabilisation incluent les chargements, les calculs et la détection de fin du traitement.

| Secteur | Geste 3D en ms | Geste 2D en ms | Calcul du relief en s | Stabilisation en s |
|---|---:|---:|---:|---:|
| Stade Raymond-Kopa | 7,7 → 5,6 | 14,7 → 16,4 | 3,06 → 2,41 | 8,13 → 5,29 |
| Lac de Maine | 3,9 → 2,6 | 19,5 → 10,1 | 1,28 → 1,19 | 3,26 → 2,91 |
| Piscine Tournesol | 4,5 → 1,9 | 7,5 → 4,3 | 1,51 → 1,08 | 3,14 → 2,09 |
| Clinique Saint-Léonard | 4,6 → 2,4 | 8,9 → 6,0 | 1,09 → 1,79 | 6,64 → 3,85 |
| Saint-Serge | 6,9 → 5,3 | 20,3 → 11,2 | 4,18 → 1,96 | 6,56 → 3,34 |
| Bauné | 1,4 → 4,0 | 1,8 → 1,6 | 1,23 → 1,28 | 5,77 → 2,29 |
| Parc André-Délibes | 1,6 → 2,7 | 3,4 → 3,9 | 0,98 → 0,74 | 2,52 → 1,97 |

Les empreintes de couleur, de profondeur et de sélection peuvent changer ici, puisque les géométries changent. La comparaison d’identité des pixels utilise les essais distincts à données constantes.

## Données et exécution

- [Carte 2.1.0](avant.json) et [carte 2.2.0](apres.json) sur les sept nouveaux cadrages.
- [Carte complète 2.2.0](final.json) sur les sept cadrages du centre. Les valeurs sont celles de la page 29 du carnet.
- Chromium en mode mobile simulé sous Linux, 415 × 650 pixels CSS à densité 1,5. Les deux versions réutilisent le même lot de données installé en local. L’itinéraire synthétique compte 2 000 positions. Aucun trajet d’utilisateur n’a été collecté.

Reproduire les deux séries de sept sites depuis la racine du dépôt. Les deux révisions ont été exécutées successivement sur une machine partagée. Conserver les limites d’un échantillon de cette taille.

```bash
set -eu
bash outils/installer_atlas.sh
tmp=$(mktemp -d)
atlas=app/src/main/assets/atlas
git archive ac4f254524ddbbbf40b383a86e64c48142df0c7a "$atlas" | tar -x -C "$tmp"
cp -a "$atlas"/{data,apercus,images} "$tmp/$atlas/"
python3 versions/controles/mesures-2.2.0/sites.py --atlas "$tmp/$atlas" --sortie "$tmp/avant.json" --repetitions 1
python3 versions/controles/mesures-2.2.0/sites.py --atlas "$atlas" --sortie "$tmp/apres.json" --repetitions 1
```


## Lecture des résultats

La stabilisation de la vue est plus courte sur chacun des sept sites. Le délai médian passe de 5,77 à 2,91 secondes. Il reste perceptible, notamment sur le stade Raymond-Kopa. Le gain sur le redessin à caméra fixe s’explique par la réutilisation des tracés. La médiane du calcul du relief seul change peu. Sur le complexe de Saint-Léonard, cette étape passe même de 1,09 à 1,79 seconde.

Les gestes 3D demandent 3,9 ms en médiane contre 4,5 ms auparavant. Les gestes les plus lents augmentent dans cette série, avec 15,9 ms au 95e centile contre 12,0 ms. Des ralentissements locaux concernent Bauné et le parc André-Délibes. Les gestes 2D ralentissent légèrement à Kopa et à Délibes. Il faut donc distinguer la réactivité globale des secteurs où les détails modélisés augmentent le travail à fournir.

## Échantillonnage du processeur

Une [capture du profil JavaScript](processeur.json) sous Chromium identifie les fonctions actives sur le fil principal. Chaque séquence combine 60 gestes puis un redessin à l’arrêt. L’intervalle cible entre échantillons est de 750 microsecondes. Le tableau compte les échantillons directement attribués aux opérations de remplissage, de contour et de copie d’image du canevas, rapportés au total incluant les temps d’attente. Il n’inclut pas le calcul du relief effectué en parallèle.

| Vue | Mode | Échantillons | Remplissage | Contour | Image |
|---|---|---:|---:|---:|---:|
| Centre | 2D | 3803 | 1947 | 945 | 118 |
| Centre | 3D | 1198 | 17 | 17 | 0 |
| Ronceray | 2D | 1946 | 20 | 25 | 1602 |
| Ronceray | 3D | 963 | 4 | 6 | 0 |

À Ronceray, la copie d’images domine en 2D. Examiner les découpes et copies répétées des textures de voirie avant de les regrouper. Dans le centre, la priorité est d’étudier le regroupement des tracés opaques contigus de même style. Les transitions de couleur, transparences et superpositions imposent des limites de regroupement. Avant tout déploiement, vérifier les intersections, les contours des trottoirs et les petits marquages à plusieurs angles et densités d’écran. Le profil de la 3D comporte de l’attente. Il ne permet pas de déduire le temps de rendu du processeur graphique.


## Deuxième série de rotations

Pour vérifier l’effet de l’ordre des essais, la carte 2.2 est passée en premier, suivie de la 2.1. Seule la rotation avec glissement est répétée, sur 60 gestes par vue et 420 par version. Les cadrages restent identiques. Ce test complémentaire n’inclut pas les séries de redessins statiques et de mises à jour GPS intercalées dans le premier banc d’essai.

| Version | Temps médian | P95 |
|---|---:|---:|
| [2.1.0](rotation-avant.json) | 5,5 ms | 18,1 ms |
| [2.2.0](rotation-apres.json) | 1,9 ms | 11,1 ms |

Le [profil du fil principal](profil.py) prend les arguments `--atlas app/src/main/assets/atlas` et `--sortie profil.json`.

La variation entre les séries invite à répéter les mesures sur des téléphones physiques avant d’attribuer une différence de quelques millisecondes à une seule cause. Le [script des rotations](rotations.py) prend les mêmes arguments que celui des sept sites.

## Pistes classées par priorité

1. **Temps avant le premier relief.** Mesurer la lecture depuis l’APK, la décompression, le chargement des scripts et la première triangulation. Tester un index spatial du paquet de corrections afin de ne décoder que les bâtiments visibles. Comparer les temps à froid et à chaud, avec cache invalidé à chaque version des données.
2. **Caméra mobile.** Annuler au changement de secteur les opérations de rendu devenues inutiles. Précharger les tuiles le long du trajet si la mémoire le permet. Conserver les emprises pertinentes à la périphérie afin de ne jamais couper l’ombre d’une tribune ou la portée d’un pont.
3. **Façades et équipements sportifs.** Mettre en mémoire les composants réutilisables, puis comparer le coût d’une seule instance par travée à celui des triangles indépendants. Maintenir les coordonnées de sélection et les décors propres à chaque lieu. Étudier une mise à jour des seules régions modifiées des textures.
4. **Caches et mémoire.** Tester la répétition de deux parcours de vingt minutes, une rotation d’écran, la mise en arrière-plan et la reprise. Observer les allocations et la mémoire du WebView, du processeur graphique et de l’application. Réduire les caches inutilisés en premier en situation de pression mémoire.
5. **Énergie et fluidité perçue.** Enregistrer Android FrameTimeline, Perfetto, batterie et température sur téléphone d’entrée de gamme et à fréquence élevée. Comparer le premier démarrage, les arrêts, la marche, le suivi GPS, la pluie et les phares de nuit.

Pour chaque essai à géométrie constante, conserver la résolution et vérifier les pixels, le tampon de profondeur, les identifiants sélectionnés et le trajet. Une baisse du coût qui supprime des objets ou dégrade la lecture n’est pas un gain retenu.

## Contrôle de l’APK sur Android 13

Le [journal de la compilation et de la mise à jour](https://github.com/CorbetQ/alm-maps/actions/runs/52259055616) confirme l’installation de la version 2.2.0 sur la 2.1.0, les signatures Android v2 et v3, les 4 226 ressources conformes et le retour à la carte après export du rapport. Le PDF sauvegardé sur l’émulateur mesure 3 420 685 octets et possède la même empreinte SHA-256 que le rapport publié.

![La carte au démarrage, après rotation et de nuit, puis le rapport Belle-Beille enregistré sur Android](emulateur.jpg)

Le test utilise un profil Pixel 5 émulé. Les captures ne permettent pas de mesurer la fréquence réelle des images sur un téléphone.
