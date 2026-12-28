# Norme de modélisation et de texture des 29 communes

**Angers Loire Carte · Les Ardoisières 2.8.0**
[Résultats détaillés par commune](communes.csv) · [Voirie](voirie.md) · [Matériaux](../ardoise/README.md) · [Comparaison rue du Mail](../../versions/controles/Ardoisieres/Angers.jpg)

La norme définit les règles du projet. Elle distingue les mesures des restitutions illustrées. L’unité de contrôle est l’objet de la BD TOPO pour les bâtiments et le contour de la surface asphaltée pour les raccords. Un ensemble immobilier peut comprendre plusieurs objets, une avenue plusieurs axes et un axe plusieurs surfaces.

## 1. Reconnaître le lieu avant d’ajouter du détail

| Référence existante | Élément qui doit rester lisible | Règle d’application |
|---|---|---|
| [Métamorphose](../saint-aubin/tours.md) | Galerie traversante, deux patios, volumes en gradins, serre | Conserver les vides. Les contours à cour ou les volumes à paliers sont exclus du remplacement automatique par des versants simples. |
| [Arborescence](../saint-aubin/tours.md) | Balcons qui ondulent, ailes en retrait et socle | Les saillies viennent de la géométrie. Bloquer les saillies ordinaires sur les pans mitoyens et adapter les détails à la distance. |
| [IceParc](../saint-aubin/glace.md) | Deux rubans blancs, hall vitré, treillis et champs de panneaux | Conserver les matériaux propres aux lieux. La bibliothèque générique sert aux surfaces restantes. |
| [Giratoire Jean-Moulin, berges et A11](../maine/README.md) | Continuité des chaussées, des ponts et des bretelles | Conserver les points de raccordement, limiter le retrait des courbes et appliquer le grain avant les marques au sol. |

Pour un nouveau site singulier, enregistrer son identifiant, l’emprise, les vues ou plans utilisés et leurs droits, les altitudes disponibles et les points restant hypothétiques. Examiner en survol et en promenade avant de substituer la maquette à l’enveloppe. Les [tests du complexe sportif](../../tests/glace.mjs) et [des tours](../../tests/tours.mjs) protègent les trois références. Les couleurs, les végétaux et certaines profondeurs restent stylisés.

## 2. Appliquer le bon niveau de détail

- **Géométrie.** Conserver l’identifiant BD TOPO sur chaque face. Préférer la maquette dédiée, puis le maillage corrigé et, en son absence, l’enveloppe documentée. Ne jamais modifier les relevés sources pour lisser une silhouette. Les 157 628 maillages comprennent 6 724 toits fins et 150 904 toits issus du modèle de surface. Sur les 7 755 autres, 7 714 volumes restent [déduits](../aquavita/volumes.md) et 41 ont une variante dédiée. Les 26 formes OSM supplémentaires restent distinctes.
- **Toitures.** Exiger un contour unique convexe et compact, une élévation de 85 cm ou plus, une pente d’au moins 16 % et un écart moyen absolu pondéré plafonné de 24 cm au plus par rapport au maillage. Conserver les géométries que le modèle à deux ou quatre pans ne sait pas expliquer. La somme des surfaces horizontales des triangles doit retrouver celle du contour à moins de 0,001 m². Couvrir les arêtes communes à partir de 34 cm, jamais les diagonales internes des triangles. [Contrôle complet](../../tests/versants.mjs).
- **Façades.** Déterminer le nombre de travées et les niveaux en mètres. Utiliser les 50 styles déjà documentés sur 182 références. Garder les 220 555 pans signalés mitoyens sans saillies ordinaires. Pour une gouttière, tester à 9 %, 50 % et 91 % de la longueur du mur la compatibilité avec l’égout à 22 cm près, puis la montée du versant vers l’intérieur. Éviter les descentes devant les vitrines. Les 88 431 affectations de style et les habillages techniques sont des analogies quand la façade n’est pas relevée.
- **Revêtements.** Huit plaques de 3,20 m de côté pour les bâtiments et une plaque de 12 m pour l’enrobé. Protéger les parements et les revêtements spécifiques. Conserver la phase des motifs au déplacement de la caméra. Filtrer les détails à petite échelle. Les [neuf plaques](../ardoise/Parements.png) et leurs 196 608 faces se contrôlent par réouverture dans Blender. Les neuf fichiers PNG et les tableaux embarqués doivent restituer exactement les mêmes valeurs. Le test vérifie la répétition sur deux axes et quatre résolutions.
- **Voirie.** Les contacts de tuiles et les reprises manuelles priment sur le lissage. Sur les courbes quadratiques, limiter à 20 cm la distance du sommet initial au milieu du raccord. Conserver au moins 14 % de la longueur droite entre deux arrondis. Protéger les pavés, les rails et les marquages. Le test des tabliers et accès limite l’écart d’aire de chaque face découpée à 0,000001 m². Voir [méthode et limites](voirie.md).

## 3. Contrôler et livrer

Le [tableau des communes](communes.csv) joint les identifiants de l’inventaire au matériau que sélectionne le moteur, aux versants et aux [contrôles des courbes](voirie.csv). Les 33 383 axes et 3 906,262 km reprennent le registre Maine attribué par milieu d’axe. Les sommets de voirie sont affectés selon leurs coordonnées, avec une ligne distincte pour les 4 385 sommets hors limites ou non attribués. Le nombre de styles est distinct par commune et ne s’additionne pas.

Pour la distribution, GitHub Actions reconstruit les scènes, vérifie les tableaux, les déclinaisons de matières et les géométries, puis rouvre les fichiers. Une perte d’identifiants, une texture non intégrée à la scène, une coordonnée non finie, une rupture de seuil ou une divergence des tableaux empêche la mise en ligne du lot. Les tests de données portent sur cette édition de l’atlas. Une mise à jour des données doit expliquer les écarts avant de renouveler les valeurs de référence.

Les six fichiers Angers-bati contiennent 165 383 enveloppes de base dans 290 tuiles, 6 337 604 sommets et 8 169 903 faces. Après réouverture locale, les 26 596 787 coins de faces ont des coordonnées de texture. La vérification compare les longueurs dans le motif et dans le modèle sur les murs et en projection horizontale sur les toits. L’écart d’échelle maximal de 0,033 mm après arrondi supérieur reste sous le seuil de 2 mm. Ce contrôle numérique ne mesure pas l’exactitude du bâtiment sur le terrain.

**Dans Blender**, passer en aperçu des matériaux pour lire les textures intégrées. Les huit matériaux des scènes de base contiennent leur image et un nœud de relief. Les enveloppes restent ouvertes sous le terrain. Le fichier complémentaire `Ardoisieres/Versants.blend` regroupe par commune 4 135 couvertures de remplacement et 5 798 coiffes. Sélectionner les faces via l’attribut entier `bdtopo` et les coiffes via `coiffe`. Pour comparer une couverture à l’original, masquer son ancienne toiture avant de la superposer. La scène de détail ne remplace pas les enveloppes. Les maquettes spécifiques sont dans les dossiers des versions précédentes. Les routes et la pose fine des détails sont calculées dans le moteur, indépendamment de ces fichiers d’édition.

**Dans Android**, choisir la carte détaillée avec les textures, le relief et les toits, puis zoomer. Les modèles légers, les géométries et les motifs intégrés évitent de charger les fichiers Blender sur le téléphone. Les détails dépendent du zoom, de la distance et de la capacité graphique. Le plan de secours conserve sa représentation simplifiée.

## Raccords sous les clochers

Un contrôle à hauteur de piéton a montré un vide entre le toit et le mur à Saint-Léger-de-Linières. Le [comparatif rue du Lavoir](../../versions/controles/Ardoisieres/Lavoir.md) montre la correction et les références utilisées.

Le [test des édifices religieux](../../tests/nefs.mjs) parcourt 169 objets classés « Eglise » ou « Chapelle ». Pour les maillages sans terrasse, il repère les rives dont le point le plus bas descend sous 45 % de la hauteur BD TOPO tandis que le 70ᵉ percentile dépasse 55 %. Le seuil de hauteur est de 3 m. Ce diagnostic repère un risque graphique. Les retours au sol peuvent aussi correspondre à un corps de bâtiment réellement plus bas.

Sur 89 candidats, trois possèdent déjà une façade photographique prioritaire. Pour les 86 autres, dans 27 communes, la corniche est limitée à la plus petite des deux valeurs suivantes, 66 % de la hauteur BD TOPO et 70 % du 70ᵉ percentile. Le moteur relève les points inférieurs à cette corniche dans la copie d’affichage, puis il comble les espaces entre la corniche et le toit. Sur les 7 856 arêtes de contour, le test contrôle la surface de fermeture sans reprendre les diagonales du toit. Les fenêtres en arc et le tuffeau sont des choix de représentation. Les vues rapprochées partagent cette géométrie à partir de 1,2 pixel par mètre en survol 3D et dans le rayon de détail en promenade.

Pour le clocher de Saint-Léger-des-Bois, le modèle conserve le sommet de la flèche à 84,70 m IGN et le plan de la première travée. Le moteur remplace 45 altitudes de la toiture de cette travée en s’appuyant sur le profil voisin et construit la tour séparément. La géométrie supplémentaire représente 60, 92 ou 392 triangles selon le zoom. Le [test du clocher](../../tests/clochers.mjs) contrôle la pointe, l’intégrité du maillage source et les niveaux de détail. Les dimensions intermédiaires sont estimées. Cette restitution est éditable dans la scène séparée `Ardoisieres/Clocher.blend`.

## Reproduire les mesures

Avec l’atlas installé, Node 24, Python 3.11 ou ultérieur et Blender 4.3 avec NumPy, à la racine du dépôt.

```sh
set -eo pipefail
mkdir -p modeles
node tests/architecture.mjs
node tests/nefs.mjs
node tests/clochers.mjs
node tests/parements.mjs
node tests/matieres-ouvrages.mjs
node tests/qualite-voirie.mjs modeles/voirie.csv
node tests/versants.mjs --export | gzip -1 > modeles/versants.gz
node outils/architecture/emprises.mjs | gzip -1 > modeles/tuiles.gz
python3 outils/ardoisieres/controle.py modeles --verifier
for script in tests/plaques_blender.py outils/ardoisieres/versants.py outils/architecture/metropole.py outils/architecture/verifier.py
do
  blender -b -t 2 -noaudio --factory-startup --python-exit-code 1 -P "$script" -- modeles
done
```

Les [36 cadrages](../../outils/ardoisieres/cadrages.json) sont enregistrés pour comparer le plan et le survol dans Chromium avec Playwright. Exécuter `python3 tests/ardoisieres.py apres`. Pour le témoin, passer `avant --scripts dossier` où le dossier contient les modules JavaScript de l’atlas 2.7.0. Les vues des communes utilisent une rue ou place par commune. Elles permettent d’examiner l’apparence, sans établir la conformité photographique de toutes les rues. Les seuils de la norme contrôlent le modèle, sans garantie de précision cadastrale.

Cartographie Angers Loire Métropole, © contributeurs OpenStreetMap (ODbL), IGN BD TOPO, LiDAR HD et BD ORTHO (Licence Ouverte). Sources des eaux EC JRC/Google. Voir les [attributions des façades](../architecture/styles.md) et les documents des modèles de référence.

## Comparateur autonome

[Télécharger le comparateur](https://github.com/CorbetQ/alm-maps/releases/download/v2.8.0/Angers-Loire-Carte-2.8.0-Comparateur.html) et l’ouvrir dans un navigateur. Les 36 paires de vues sont intégrées dans le document. Sur téléphone, choisir une commune et déplacer la séparation. Au clavier, utiliser les flèches sur le curseur. Le zoom agrandit les deux versions ensemble. Les raccourcis Avant et Après permettent de comparer sans geste de glissement.

Pour le reconstruire, placer les dossiers de captures `avant` et `apres` dans le même répertoire. Avec ImageMagick 7 et WebP, exécuter `python3 outils/ardoisieres/comparer.py chemin_du_repertoire`. Le script `outils/ardoisieres/verifier_comparateur.py` accepte le chemin du fichier HTML obtenu et contrôle son fonctionnement hors connexion dans Chromium avec Playwright.
