# Toitures des 7 714 emprises restantes

Le [registre des volumes](volumes.csv.gz) couvre les 29 communes. Il distingue le contour de la BD TOPO, les points de surface disponibles et les paramètres adoptés pour la représentation. **Les 7 714 géométries restent des hypothèses.** La hauteur du dessin peut différer de la hauteur de référence de l’IGN, en particulier lorsque plusieurs ailes de hauteurs différentes partagent une emprise.

## Périmètre

| Groupe de bâtiments | Nombre | Traitement |
|---|---:|---|
| Maillages LiDAR existants | 157 628 | Prioritaires et inchangés dans ce lot |
| Grands sites IGN traités à part | 41 | Variantes Blender dédiées |
| Autres objets BD TOPO sans maillage LiDAR | 7 714 | Profils et décrochements détaillés ci-dessous |
| Total des objets IGN | 165 383 | Les compléments OpenStreetMap sont comptés séparément |

Les emprises sont souvent minuscules. 4 011 ont une surface publiée inférieure à 4 m². Un retour du sol, une branche ou la rive d’un bâtiment voisin peuvent suffire à fausser le diagnostic. Sur les 7 714 emprises, 209 ne contiennent aucun centre de pixel MNS valide. Pour 87 sols sans altitude de référence, une interpolation bilinéaire emploie la grille de terrain la plus fine disponible. Pour 789 objets, la hauteur de référence était déjà une estimation de la carte.

## Lecture des formes

| Formes retenues | Emprises |
|---|---:|
| Appentis, dont un en sens inverse selon la pente | 5 479 |
| Deux pans | 1 676 |
| Croupes | 305 |
| Terrasse à acrotère | 131 |
| Halles avec un ou plusieurs faîtages | 83 |
| Serres à chapelles et tunnels cintrés | 31 |
| Pavillons sur silos ou tours | 4 |
| Terrasses étagées et ailes à croupes | 4 |
| Auvent de tribune | 1 |

Le contour orienté fixe l’axe principal. Les coupes des pans, noues et croupes sont limitées aux polygones d’origine. La triangulation contrainte conserve les cours et les parties disjointes. Un contrôle de surface refuse à la génération un écart dépassant à la fois 0,012 m² et 0,2 % de l’emprise. L’arrondi des coordonnées au millimètre et des hauteurs au centimètre sert au stockage. Il ne donne pas la précision du relevé.

Sur 273 019 pixels du MNS à 1 m, le programme cherche des plateaux et des pentes cohérents. Il écarte notamment les rives lors de l’ajustement des pans. Pour les 36 volumes avec calage, on compte 27 plateaux, trois pentes, deux cotes d’altitude et quatre ensembles à plusieurs niveaux. Les 7 678 autres profils découlent du gabarit, de la nature et de l’usage du bâti. La répétition des travées, l’arrondi des tunnels, l’épaisseur des acrotères et le sens des pentes sans mesure exploitable restent interprétés.

## Contrôle local

Les quatre grands ensembles ont été découpés dans leur propre repère d’après les groupes de hauteurs de la grille de surface. Les orthophotographies permettent de distinguer les terrasses de l’ensemble d’Angers et les faîtages en retour d’Avrillé. Les cages, limites de palier et jonctions restent approximatives. Le chiffre de la fiche du bâtiment correspond à la hauteur de référence. Le point haut estimé correspond à la géométrie proposée au-dessus du sol de référence.

### Écart absolu moyen au modèle numérique de surface

La colonne « Référence » décrit l’ancienne enveloppe extrudée à la hauteur BD TOPO dans Blender. La carte antérieure appliquait parfois une surface locale ou une pente, selon la couche et le zoom. Les valeurs sont calculées au centre de chaque pixel, en mètres, par interpolation des triangles. Les pixels ont servi à l’élaboration et au contrôle. Il s’agit d’un diagnostic interne.

| Lot | Pixels | Référence | Proposition |
|---|---:|---:|---:|
| Saint-Léger-de-Linières, 21066309 | 10 105 | 2,499 | 0,528 |
| Avrillé, 44962128 | 2 149 | 9,392 | 0,541 |
| Avrillé, 44961999 | 1 899 | 8,628 | 1,224 |
| Angers, 44280386 | 3 124 | 10,883 | 0,723 |
| Ensemble des 36 profils calés | 24 215 | 5,717 | 0,648 |
| Autres profils, par typologie | 248 804 | 4,627 | 4,621 |
| Idem avec filtre de Saint-Aubin | 42 435 | 2,482 | 2,431 |
| Total brut | 273 019 | 4,724 | 4,268 |
| Total avec le filtre de Saint-Aubin | 55 687 | 2,410 | 2,009 |

L’essai initial ajoutait toute la hauteur du faîtage au-dessus de l’égout. Sur les 7 678 formes par typologie, l’écart brut atteignait alors 5,338 m et l’écart filtré 2,624 m. Le recalage évite de relever systématiquement un profil incertain. La colonne `ancrage` du registre documente sa décision pour chaque emprise.

- Sur 3 497 profils, la hauteur moyenne dessinée aux centres des cellules couvertes est ramenée à la hauteur de référence de l’ancienne extrusion, sous réserve d’une hauteur minimale. Cette opération conserve le relief des pans. Elle utilise la position des échantillons, indépendamment de la hauteur d’une branche ou d’un retour du sol. Les bas de pente ainsi dessinés sont des cotes indicatives et peuvent descendre sous la référence de la BD TOPO.
- Pour 45 petits gabarits, le centrage limite aussi la hauteur relative des pans afin de maintenir des pieds de toit positifs. Les formes cintrées gardent un seuil propre.
- Sept profils acceptent une translation unique par la médiane des écarts. Il faut au moins 14 points, 68 % de retours compatibles avec une toiture, une dispersion médiane inférieure à 70 cm et un décalage borné. Aucun sommet n’est déplacé isolément.
- 4 129 profils gardent leur ancrage initial, en particulier les emprises de moins de quatre échantillons et les pavillons sur silos ou tours. Les 36 profils précédemment calés sur le MNS restent inchangés.

Le filtre historique conserve les points avec sol connu, au-dessus du seuil 31 % de la hauteur de référence borné entre 1 et 3 m, et sous la hauteur de référence majorée de 8 m. Ce filtre écarte aussi certains étages élevés. Sur les 7 678 typologies, le gain brut de 6 mm en moyenne est trop faible pour établir un gain de précision sur le terrain. L’essentiel du progrès d’ensemble provient des 36 profils calés. Un contrôle photographique ou un relevé plus récent reste nécessaire avant d’utiliser un toit déduit pour des mesures.

## Dans la carte et dans Blender

La vue aérienne et la promenade lisent le même tableau de sommets. La mémoire des maillages décodés est liée aux objets des tuiles visibles. Le rendu conserve les cassures des pans, ferme les parois entre deux niveaux et ajuste l’assise au sol de la scène. Les toits déduits ne sont pas lissés comme des mesures LiDAR. La fiche signale « Géométrie estimée · BD TOPO ». Les couleurs et les motifs de façade restent stylisés.

Dans les scènes métropolitaines, filtrer les faces sur l’attribut booléen `toit_estime`, puis sur l’entier `bdtopo` pour retrouver une emprise. Les 41 grands modèles séparés conservent une enveloppe de référence dans ces scènes. Dans l’enveloppe de référence 20718243 de la tuile 8169/5729, les sommets 10, 1 et 9 à la même ordonnée formaient une face de surface nulle. Une nouvelle triangulation contrainte conserve les 12 sommets et produit dix triangles valides. Le modèle détaillé reste indépendant de cette correction. Les objets n’ont pas de plancher intérieur. L'export est destiné à la visualisation et à la retouche.

Le contrôle JavaScript relit **43 988 sommets de toit, 30 287 triangles, 42 095 segments de façade et 67 décrochements**. Il vérifie la séparation des lots avec le registre précédent et les variantes, les indices des triangles et leur orientation, les altitudes, les bords et les totaux.

## Reproduire

Depuis la racine du dépôt, utiliser Node 22 ou plus récent et Blender 4.3. Les commandes de génération nécessitent aussi NumPy et Shapely 2.2. Préparer `$travail` jusqu’à l’étape `mesures.py` du [protocole de Saint-Aubin](../../outils/saint-aubin/controle/README.md). Utiliser exclusivement les caches locaux créés par ce script. Les trois premières commandes génèrent les profils, les recentrent puis les confrontent aux cellules d’origine. Pour vérifier le lot déjà publié, la commande Node seule suffit.

```bash
python outils/aquavita/volumes/generer.py "$travail"
python outils/aquavita/volumes/recalage.py "$travail"
python outils/aquavita/volumes/controle.py "$travail"
node tests/volumes.mjs
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/metropole.py -- "$travail"
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/verifier.py -- "$travail"
```

Données © IGN, BD TOPO, MNS LiDAR HD et BD ORTHO, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les références de l’inventaire et les contrôles historiques restent disponibles dans le [dossier Saint-Aubin](../saint-aubin/controle/README.md).
