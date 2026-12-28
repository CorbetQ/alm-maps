# Chaussées et franchissements

La rue du Mail à Angers et la rue du Grand Logis à Beaucouzé utilisent désormais le même matériau d’enrobé que les voies rapides, avec un grain à l’échelle de la carte. La teinte dépend de la classe de la voie. Les modèles précédents de la Maine et de Grand-Maine servent de référence pour les profils de largeur, les lignes de rive et les masques de carrefours.

## Une règle commune pour les bordures

Un raccord courbe doit respecter trois critères dans le modèle.

1. Le milieu de la courbe reste à 20 cm au plus du sommet du polygone d’origine.
2. Chaque extrémité de l’arrondi est tangente à son segment. Les arrondis utilisent au plus 43 % de chaque segment de leur côté. Au moins 14 % de sa longueur restent donc rectilignes entre deux courbes.
3. Une limite de découpe ne génère ni retrait ni trait de bordure. Le remplissage, le relief de chaussée et le masque de peinture utilisent le même contour.

Auparavant, deux branches longues formant un angle aigu pouvaient perdre plus d’un demi-mètre à la pointe. L’arrondi tient maintenant compte de l’angle. Les inflexions légères ont plus de place pour se raccorder. Les reprises de largeur déjà ajustées conservent leurs sommets. Le profil de rive distingue une rigole ombrée, un chanfrein clair et de petits joints espacés de 1,04 m, visibles au-delà de 7 pixels par mètre. Ces détails illustrent le matériau.

| Contrôle sur les 29 communes | Résultat |
| --- | ---: |
| Sommets des contours rattachés à une commune | 1 010 139 |
| Arrondis produits | 939 086 |
| Retraits supérieurs à 20 cm dans la version 2.7.0 | 2 321 |
| Retraits supérieurs à 20 cm après application | 0 |
| Plus grand retrait avant et après | 60,26 cm puis 20 cm |
| Arêtes de découpe préservées | 26 001 |

Le [bilan communal](voirie.csv) rattache chaque sommet à la commune qui le contient dans le contour de l’atlas. Les 4 385 sommets en marge ou hors limites figurent sur une ligne séparée. Les 322 tuiles lues contiennent 10 808 surfaces distinctes, soit 16 483 anneaux avec les évidements. Le test vérifie aussi la conservation des 2 080 reprises de Grand-Maine. Un contrôle complémentaire de validité par GEOS sur les contours discrétisés à 16 mm de flèche au plus a retrouvé 10 808 polygones valides avant et après.

**Le seuil de 20 cm mesure une transformation graphique.** Il ne permet pas de déduire la précision des relevés sur le terrain. Le contrôle porte sur les emprises stockées et les reprises, indépendamment des recouvrements entre chaussées, des masques locaux et des matériaux affichés.

## Continuité du grain et de la peinture

Le motif d’enrobé issu de Blender couvre 12 × 12 m. Il est fixé aux coordonnées du sol et réapparaît au même endroit après une rotation. L’opacité progresse à partir de 1,8 pixel par mètre jusqu’à 46 %. Le matériau se pose après les changements de teinte des voies rapides et avant le terre-plein, les glissières et la peinture. Les revêtements particuliers identifiés dans les données gardent la priorité. La bibliothèque de textures de la rue sert de repli.

En survol, la projection tient compte de la profondeur de chaque point du tablier. En promenade, chaque triangle est découpé au passage d’une limite du motif pour éviter d’étirer la texture sur les tabliers obliques. Une seule case de 200 × 200 pixels, marge comprise, suffit dans la page de textures de la scène. Si elle est pleine, le rendu antérieur reste disponible.

Le test de découpe utilise les profils de 321 tronçons de pont routier et 573 accès. Un pont peut réunir plusieurs tronçons. Il compare l’aire tridimensionnelle de 9 479 faces à celle de leurs 55 482 triangles après découpe. L’écart par face est inférieur à 0,000001 m². Ce total concerne tout le lot de test. L’application charge les faces de la scène locale. Quatre vues en survol vérifient également que le grain ne déplace ni le terrain ni les surfaces projetées et qu’il reste absent des tabliers en modes photo et relevés.

Les géométries dédiées d’AquaVita, de Beaucouzé, de Verrières-en-Anjou et de Mûrs-Erigné sont dessinées dans des repères locaux. Pour les raccorder à l’enrobé courant, la carte transforme les chemins de chaussée dans le repère du sol avant d’appliquer la texture. Les traits et hachures déjà calés sur les vues aériennes restent au premier plan.

![Balade vers la rive gauche sur le pont de la Haute-Chaîne](haute-chaine.png)

En promenade sur le pont de la Haute-Chaîne, le moteur a traité 68 faces de chaussée pour cette scène. La capture a été obtenue sous Chromium, à la position locale `39,-872` et au cap de 123°.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node 24 et les données de l’atlas installées, exécuter les commandes suivantes.

```sh
node tests/qualite-voirie.mjs docs/ardoisieres/voirie.csv
node tests/matieres-ouvrages.mjs
node tests/chaussees.mjs
node tests/corridors.mjs
node tests/reservations.mjs
node tests/maine-voies.mjs
node tests/ouvrages.mjs
node tests/maine-ouvrages.mjs
node tests/rocade-ouvrages.mjs
```

Données de l’atlas © contributeurs OpenStreetMap sous ODbL, IGN et Angers Loire Métropole. Voir aussi les [profils de la Maine](../maine/voies.md) et les [raccords de Grand-Maine](../rocade/chaussees.md).
